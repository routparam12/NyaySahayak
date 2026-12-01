from __future__ import annotations

import base64
import json
import os
import re
from typing import Any, Dict

from app.services.llm import is_llm_enabled
from app.services.proctor import scan_user_input, verify_llm_output


def explain_notice_in_memory(
    *,
    text: str = "",
    file_base64: str = "",
    mime_type: str = "",
    language: str = "en",
) -> Dict[str, Any]:
    """
    Processes an uploaded notice/summons photo, PDF, or pasted text strictly in-memory
    (zero disk persistence). Runs Proctor Checkpoint A & B.
    """
    lang = "hi" if language == "hi" else "en"
    if not text and not file_base64:
        return {"error": "Provide either notice text or an uploaded image/PDF.", "status": 400}

    proctor_a = scan_user_input(text or "", {})
    if proctor_a["blocked"]:
        return {"blocked": True, "message": proctor_a["blockReason"], "flags": proctor_a["flags"], "status": 400}

    masked_text = proctor_a["maskedText"]

    if is_llm_enabled():
        try:
            from google import genai  # type: ignore
            from google.genai import types  # type: ignore

            client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
            parts = []
            if file_base64 and mime_type:
                clean_b64 = re.sub(r"^data:[^;]+;base64,", "", file_base64)
                raw_bytes = base64.b64decode(clean_b64)
                parts.append(types.Part.from_bytes(data=raw_bytes, mime_type=mime_type))

            parts.append(
                f"Analyze this Indian legal notice, summons, or official letter in plain "
                f"{'Hindi (Devanagari)' if lang == 'hi' else 'English (Class 8 reading level)'}.\n"
                f"{f'Pasted text: {masked_text}' if masked_text else ''}\n"
                "If anything is illegible, write 'Unclear in document — verify with an advocate'."
            )

            resp = client.models.generate_content(
                model="gemini-4-hydrogen",
                contents=parts,
                config=types.GenerateContentConfig(
                    thinking_config=types.ThinkingConfig(thinking_level=types.ThinkingLevel.HIGH),
                    system_instruction="You explain Indian legal notices in plain language. Not a law firm.",
                    response_mime_type="application/json",
                    response_schema={
                        "type": "OBJECT",
                        "properties": {
                            "documentType": {"type": "STRING"},
                            "sender": {"type": "STRING"},
                            "keyDates": {"type": "STRING"},
                            "asksUserToDo": {"type": "STRING"},
                            "consequencesIfIgnored": {"type": "STRING"},
                            "recommendedNextStep": {"type": "STRING"},
                        },
                        "required": [
                            "documentType",
                            "sender",
                            "keyDates",
                            "asksUserToDo",
                            "consequencesIfIgnored",
                            "recommendedNextStep",
                        ],
                    },
                ),
            )
            parsed = json.loads((resp.text or "{}").strip())
            check_b = verify_llm_output(
                f"{parsed.get('documentType', '')} {parsed.get('asksUserToDo', '')} {parsed.get('consequencesIfIgnored', '')}",
                "notice-explainer",
            )
            return {
                **parsed,
                "disclaimer": (
                    "यह केवल एक व्याख्या है, कानूनी सलाह नहीं। कृपया वकील से पुष्टि अवश्य करें।"
                    if lang == "hi"
                    else "This is an explanation, not legal advice. Verify with an advocate."
                ),
                "proctorFlags": check_b["flags"],
                "usedLlm": True,
                "status": 200,
            }
        except Exception:
            pass

    lower = masked_text.lower()
    is_court = bool(re.search(r"court|magistrate|summon|न्यायालय|समन", lower))
    is_police = bool(re.search(r"police|station|bnss|crpc|थाना|पुलिस", lower))
    dates = re.findall(r"\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\b", masked_text)

    return {
        "documentType": (
            "Court Summons / Legal Notice (Preliminary Pattern Match)"
            if is_court
            else "Police Notice / Inquiry Letter (Preliminary Pattern Match)"
            if is_police
            else "Official / Legal Communication"
        ),
        "sender": (
            "Magistrate / Court Registry (verify stamp & CNR)"
            if is_court
            else "Police Station / Investigating Officer"
            if is_police
            else "Check letterhead at top of document"
        ),
        "keyDates": ", ".join(dates) if dates else 'Check the "Appear on" or "Within X days" line on your document.',
        "asksUserToDo": "Read the exact date, time, and office/court address carefully. Keep supporting receipts ready.",
        "consequencesIfIgnored": "Ignoring a genuine court summons or police notice can lead to ex-parte orders or a warrant.",
        "recommendedNextStep": (
            "Consult an advocate or call Tele-Law (14454) / NALSA (15100) before the listed date."
            if (is_court or is_police)
            else "Verify authenticity on services.ecourts.gov.in and consult an advocate."
        ),
        "disclaimer": (
            "यह केवल एक व्याख्या है, कानूनी सलाह नहीं। कृपया वकील से पुष्टि अवश्य करें।"
            if lang == "hi"
            else "This is an explanation, not legal advice. Verify with an advocate."
        ),
        "proctorFlags": proctor_a["flags"],
        "usedLlm": False,
        "status": 200,
    }
