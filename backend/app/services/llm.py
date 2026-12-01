from __future__ import annotations

import json
import os
import re
from typing import Any, Dict, Iterator, List, Optional

from app.services.proctor import verify_llm_output
from app.services.retrieval import retrieve_grounding_chunks
from app.services.rules import get_rules_for_module

DISCLAIMER = {
    "en": "This is plain-language legal information, not legal advice. Consult a qualified advocate for your situation.",
    "hi": "यह केवल सामान्य भाषा में कानूनी जानकारी है, कानूनी सलाह नहीं। अपनी स्थिति के लिए किसी योग्य वकील से परामर्श अवश्य करें।",
}


def is_llm_enabled() -> bool:
    provider = os.getenv("LLM_PROVIDER", "gemini").strip().lower()
    if provider in ("none", "off", "disabled"):
        return False
    key = os.getenv("GEMINI_API_KEY", "").strip()
    return bool(key and key != "MY_GEMINI_API_KEY")


def _get_genai_client():
    if not is_llm_enabled():
        return None
    try:
        from google import genai  # type: ignore

        return genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
    except Exception:
        return None


def deterministic_understand(text: str) -> Dict[str, Any]:
    lower = (text or "").lower()
    extracted: Dict[str, Any] = {}

    if any(k in lower for k in ("hospital", "injur", "accident", "चोट", "अस्पताल")):
        extracted["anyone_injured"] = "yes"
    if any(k in lower for k in ("custody", "arrest", "lockup", "thana", "थाने", "गिरफ्तार", "हिरासत")):
        extracted["in_custody"] = "yes"

    if re.search(r"notice|summon|warrant|legal letter|court sms|समन|नोटिस", lower) and not re.search(
        r"challan|चालान|traffic", lower
    ):
        return {"moduleId": "notice-explainer", "confidence": 0.85, "extractedAnswers": extracted}

    if re.search(
        r"police|arrest|detain|station|fir|thana|questioning|पुलिस|गिरफ्तार|थाना|हिरासत", lower
    ) and not re.search(
        r"challan|vehicle|scooter|bike|car|breathaly|drink|driving|चालान|वाहन|स्कूटर", lower
    ):
        if extracted.get("in_custody") == "yes":
            extracted["situation_type"] = "detained_or_arrested"
        return {"moduleId": "police-stop", "confidence": 0.85, "extractedAnswers": extracted}

    if re.search(
        r"challan|traffic|breathaly|drink|drunk|seize|impound|licence|license|puc|helmet|overspeed|parivahan|चालान|ट्रैफिक|वाहन|स्कूटर|बाइक|लाइसेंस|शराब",
        lower,
    ):
        if re.search(r"drink|drunk|alcohol|breathaly|शराब", lower):
            extracted["what_happened"] = "drink_driving"
        elif re.search(r"seize|impound|ज़ब्त", lower):
            extracted["what_happened"] = "vehicle_seized"
        elif re.search(r"court|लोक अदालत|वर्चुअल", lower):
            extracted["what_happened"] = "court_notice"
        elif re.search(r"e-?challan|echallan|sms|camera|ई-चालान", lower):
            extracted["what_happened"] = "e_challan"
        elif re.search(r"stopped|पुलिस ने रोका", lower):
            extracted["what_happened"] = "stopped_police"
        return {"moduleId": "traffic-challan", "confidence": 0.85, "extractedAnswers": extracted}

    return {"moduleId": "something-else", "confidence": 0.35, "extractedAnswers": extracted}


def understand_intake(masked_text: str, language: str = "en", force_red: bool = False) -> Dict[str, Any]:
    fallback = deterministic_understand(masked_text)
    client = _get_genai_client()
    if client is None:
        return {**fallback, "forceRed": force_red, "usedLlm": False}

    try:
        from google.genai import types  # type: ignore

        prompt = (
            "Classify this Indian legal-help request (English, Hindi, or Hinglish) into one module "
            "and extract any explicitly stated structured facts.\n"
            "Modules: traffic-challan, police-stop, notice-explainer, something-else.\n"
            f'User text (PII masked): "{masked_text}"'
        )
        response = client.models.generate_content(
            model="gemini-4-hydrogen",
            contents=prompt,
            config=types.GenerateContentConfig(
                thinking_config=types.ThinkingConfig(thinking_level=types.ThinkingLevel.LOW),
                system_instruction="You are a legal intake router for India. Never invent facts.",
                response_mime_type="application/json",
                response_schema={
                    "type": "OBJECT",
                    "properties": {
                        "moduleId": {"type": "STRING"},
                        "confidence": {"type": "NUMBER"},
                        "what_happened": {"type": "STRING"},
                        "anyone_injured": {"type": "STRING"},
                        "in_custody": {"type": "STRING"},
                        "vehicle_type": {"type": "STRING"},
                        "first_or_repeat": {"type": "STRING"},
                        "situation_type": {"type": "STRING"},
                    },
                    "required": ["moduleId", "confidence"],
                },
            ),
        )
        parsed = json.loads((response.text or "{}").strip())
        valid_modules = {"traffic-challan", "police-stop", "notice-explainer", "something-else"}
        module_id = parsed.get("moduleId") if parsed.get("moduleId") in valid_modules else fallback["moduleId"]
        extracted = dict(fallback["extractedAnswers"])

        if parsed.get("what_happened") in {"e_challan", "stopped_police", "drink_driving", "vehicle_seized", "court_notice"}:
            extracted["what_happened"] = parsed["what_happened"]
        if parsed.get("anyone_injured") in {"yes", "no"}:
            extracted["anyone_injured"] = parsed["anyone_injured"]
        if parsed.get("in_custody") in {"yes", "no"}:
            extracted["in_custody"] = parsed["in_custody"]
        if parsed.get("vehicle_type") in {"two_wheeler", "car_lmv", "commercial"}:
            extracted["vehicle_type"] = parsed["vehicle_type"]
        if parsed.get("first_or_repeat") in {"first", "repeat"}:
            extracted["first_or_repeat"] = parsed["first_or_repeat"]
        if parsed.get("situation_type") in {"questioned", "detained_or_arrested"}:
            extracted["situation_type"] = parsed["situation_type"]

        if force_red and module_id == "traffic-challan":
            extracted.setdefault("anyone_injured", "yes")

        return {
            "moduleId": module_id,
            "confidence": float(parsed.get("confidence", 0.8)),
            "extractedAnswers": extracted,
            "forceRed": force_red,
            "language": language,
            "usedLlm": True,
        }
    except Exception:
        return {**fallback, "forceRed": force_red, "usedLlm": False}


def stream_plain_explanation(
    *,
    module_id: str,
    answers: Dict[str, Any],
    severity: str,
    severity_reason: Dict[str, str],
    language: str = "en",
) -> Iterator[str]:
    """
    Yields SSE `data: {...}\\n\\n` frames with plain-language explanation grounded in RULES_TABLE,
    followed by Proctor Checkpoint B verification.
    """
    lang = "hi" if language == "hi" else "en"
    rules = get_rules_for_module(module_id)
    chunks = retrieve_grounding_chunks(json.dumps(answers), module_id=module_id, state_code=answers.get("state"))
    client = _get_genai_client()

    if client is None:
        summary_lines = [severity_reason[lang]]
        for r in rules[:4]:
            title = r["title"].get(lang, r["title"]["en"])
            fine = f" ({r['fineRangeInr']})" if r.get("fineRangeInr") else ""
            badge = "" if r.get("verified") else " [Not yet verified — pending advocate review]"
            summary_lines.append(f"• {r['act']} {r['section']}: {title}{fine}{badge}")
        summary_lines.append(DISCLAIMER[lang])
        payload = {"chunk": "\n\n".join(summary_lines), "done": True, "usedLlm": False}
        yield f"data: {json.dumps(payload)}\n\n"
        return

    try:
        from google.genai import types  # type: ignore

        rules_context = "\n".join(f"- {c['content']} [Verified: {c.get('verified', False)}]" for c in chunks)
        prompt = (
            f"Explain this Indian legal situation in plain, calm Class-8 reading-level "
            f"{'Hindi (Devanagari)' if lang == 'hi' else 'English'}.\n"
            f"STRICT RULES:\n"
            f"1. Severity is {severity}: {severity_reason['en']}. Never contradict this.\n"
            f"2. ONLY cite section numbers, fines, and deadlines present in ALLOWED RULES below.\n"
            f"3. Never promise bail or acquittal.\n"
            f"4. End with: {DISCLAIMER[lang]}\n\n"
            f"Structured answers: {json.dumps(answers)}\n\n"
            f"ALLOWED RULES:\n{rules_context}"
        )

        full_text = ""
        for part in client.models.generate_content_stream(
            model="gemini-4-hydrogen",
            contents=prompt,
            config=types.GenerateContentConfig(
                thinking_config=types.ThinkingConfig(thinking_level=types.ThinkingLevel.HIGH),
                system_instruction="You are a careful plain-language legal educator for India. Not a law firm.",
            ),
        ):
            piece = part.text or ""
            if piece:
                full_text += piece
                yield f"data: {json.dumps({'chunk': piece, 'done': False})}\n\n"

        check_b = verify_llm_output(full_text, module_id)
        yield f"data: {json.dumps({'done': True, 'usedLlm': True, 'verifiedText': check_b['cleanedText'], 'proctorVerdict': check_b['verdict'], 'proctorFlags': check_b['flags']})}\n\n"
    except Exception:
        fallback = f"{severity_reason[lang]}\n\n{DISCLAIMER[lang]}"
        yield f"data: {json.dumps({'chunk': fallback, 'done': True, 'usedLlm': False})}\n\n"
