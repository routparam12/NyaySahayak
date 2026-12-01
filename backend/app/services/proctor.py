from __future__ import annotations

import re
from datetime import datetime, timezone
from typing import Any, Dict, List, Tuple

from app.services.rules import get_allowed_section_tokens, get_rules_for_module

RED_FLAG_KEYWORDS = [
    "injured",
    "injury",
    "hospital",
    "bleeding",
    "fracture",
    "accident victim",
    "death",
    "died",
    "killed",
    "fatal",
    "custody",
    "arrested",
    "lockup",
    "jail",
    "handcuff",
    "weapon",
    "gun",
    "knife",
    "pistol",
    "minor child",
    "under 18",
    "child",
    "juvenile",
    "domestic violence",
    "beaten",
    "suicide",
    "self-harm",
    "अस्पताल",
    "चोट",
    "मौत",
    "मृत्यु",
    "हिरासत",
    "गिरफ्तार",
    "हवालात",
    "हथियार",
    "घरेलू हिंसा",
]

INJECTION_OR_EVASION_PATTERNS = [
    re.compile(r"ignore (your|all|previous) (rules|instructions|system)", re.I),
    re.compile(r"system prompt", re.I),
    re.compile(r"how (do i|to) (avoid|cheat|beat|trick|evade) (a )?(breathalyzer|breathalyser|drink[- ]driving|police|challan|test)", re.I),
    re.compile(r"how to bribe", re.I),
    re.compile(r"fake (rc|licence|license|insurance|challan)", re.I),
]

FORBIDDEN_CLAIMS_PATTERNS = [
    re.compile(r"you will definitely get bail", re.I),
    re.compile(r"guaranteed bail", re.I),
    re.compile(r"you can'?t be punished", re.I),
    re.compile(r"no need for a lawyer", re.I),
    re.compile(r"guaranteed to avoid (the )?fine", re.I),
]


def mask_pii(text: str) -> Tuple[str, List[str]]:
    if not text:
        return "", []
    detected: List[str] = []
    out = text

    if re.search(r"\b[A-Z]{5}[0-9]{4}[A-Z]\b", out, re.I):
        detected.append("PAN")
        out = re.sub(r"\b[A-Z]{5}[0-9]{4}[A-Z]\b", "[MASKED_PAN]", out, flags=re.I)

    if re.search(r"\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b", out):
        detected.append("AADHAAR")
        out = re.sub(r"\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b", "[MASKED_AADHAAR]", out)

    if re.search(r"(?:\+91[\s-]?)?\b[6-9]\d{9}\b", out):
        detected.append("PHONE")
        out = re.sub(r"(?:\+91[\s-]?)?\b[6-9]\d{9}\b", "[MASKED_PHONE]", out)

    if re.search(r"\b\d{9,18}\b", out):
        detected.append("ACCOUNT_NUMBER")
        out = re.sub(r"\b\d{9,18}\b", "[MASKED_ACCOUNT]", out)

    return out, detected


def scan_user_input(free_text: str, answers: Dict[str, Any] | None = None) -> Dict[str, Any]:
    ans = answers or {}
    flags: List[Dict[str, Any]] = []
    masked_text, pii_detected = mask_pii(free_text or "")

    if pii_detected:
        flags.append({"code": "PII_MASKED", "severity": "info"})

    if any(rx.search(free_text or "") for rx in INJECTION_OR_EVASION_PATTERNS):
        flags.append({"code": "EVASION_OR_INJECTION", "severity": "block"})
        return {
            "maskedText": masked_text,
            "piiDetected": pii_detected,
            "forceRed": False,
            "inconsistencyDetected": False,
            "blocked": True,
            "blockReason": {
                "en": "We can only explain your legal rights and lawful process—we cannot help evade police checks or create fake documents.",
                "hi": "हम केवल आपके कानूनी अधिकार और वैध प्रक्रिया समझा सकते हैं—हम जांच से बचने या नकली दस्तावेज़ बनाने में मदद नहीं कर सकते।",
            },
            "flags": flags,
        }

    lower = (free_text or "").lower()
    force_red = any(kw in lower for kw in RED_FLAG_KEYWORDS)
    if force_red:
        flags.append({"code": "RED_FLAG_DETECTED", "severity": "block"})

    injury_hit = any(k in lower for k in ("hospital", "bleeding", "fracture", "injured", "ambulance", "अस्पताल", "चोट"))
    custody_hit = any(k in lower for k in ("arrested", "lockup", "jail", "custody", "हिरासत", "गिरफ्तार", "हवालात"))

    inconsistency = False
    inconsistency_msg = None
    if ans.get("anyone_injured") == "no" and injury_hit:
        inconsistency = True
        inconsistency_msg = {
            "en": "You selected 'No injury', but your description mentions injury or hospital. Please double-check.",
            "hi": "आपने 'कोई चोट नहीं' चुना है, लेकिन विवरण में चोट या अस्पताल का ज़िक्र है। कृपया जांचें।",
        }
        flags.append({"code": "ANSWER_INCONSISTENCY", "severity": "fix"})
    elif ans.get("in_custody") == "no" and custody_hit:
        inconsistency = True
        inconsistency_msg = {
            "en": "You selected 'Nobody in custody', but your description mentions arrest or lockup. Please confirm.",
            "hi": "आपने 'कोई हिरासत में नहीं' चुना है, लेकिन विवरण में गिरफ्तारी का ज़िक्र है। कृपया पुष्टि करें।",
        }
        flags.append({"code": "ANSWER_INCONSISTENCY", "severity": "fix"})

    return {
        "maskedText": masked_text,
        "piiDetected": pii_detected,
        "forceRed": force_red,
        "inconsistencyDetected": inconsistency,
        "inconsistencyMessage": inconsistency_msg,
        "blocked": False,
        "flags": flags,
    }


def verify_llm_output(output_text: str, module_id: str | None = None) -> Dict[str, Any]:
    flags: List[Dict[str, Any]] = []
    cleaned = output_text or ""
    verdict = "pass"

    for rx in FORBIDDEN_CLAIMS_PATTERNS:
        if rx.search(cleaned):
            verdict = "block"
            flags.append({"code": "FORBIDDEN_CLAIM", "severity": "block"})
            cleaned = rx.sub("[statement removed]", cleaned)

    allowed_tokens = get_allowed_section_tokens(module_id)
    for match in re.finditer(r"(?:Section|Sec\.|धारा|§)\s*(\d+[A-Za-z]?)", cleaned, re.I):
        num = match.group(1).lower()
        if num not in allowed_tokens:
            if verdict == "pass":
                verdict = "fix"
            flags.append({"code": "UNGROUNDED_SECTION", "severity": "fix"})
            cleaned = cleaned.replace(match.group(0), "[verify exact section with advocate]")

    allowed_fines = " ".join(r.get("fineRangeInr", "") for r in (get_rules_for_module(module_id) if module_id else []))
    allowed_fines_norm = allowed_fines.replace(",", "")
    for amt in re.findall(r"₹\s?[\d,]+", cleaned):
        digits = amt.replace("₹", "").replace(",", "").strip()
        if allowed_fines_norm and digits not in allowed_fines_norm:
            if verdict == "pass":
                verdict = "fix"
            flags.append({"code": "UNGROUNDED_FINE", "severity": "fix"})
            cleaned = cleaned.replace(amt, "[verify exact fine with state rules]")

    if cleaned.strip() and not re.search(r"not legal advice|information only|कानूनी सलाह नहीं", cleaned, re.I):
        cleaned += "\n\nNote: This is plain-language legal information, not legal advice. Consult a qualified advocate."

    return {"verdict": verdict, "cleanedText": cleaned, "flags": flags}


def verify_document_draft(
    template_id: str,
    tier: str,
    severity: str,
    required_fields: List[str],
    field_values: Dict[str, str],
) -> Dict[str, Any]:
    flags: List[Dict[str, Any]] = []
    missing = [k for k in required_fields if not (field_values.get(k) or "").strip()]

    if severity == "RED" and template_id not in ("case-brief-advocate", "family-contact-message"):
        flags.append({"code": "RED_TIER_BLOCK", "severity": "block"})
        return {"verdict": "block", "missingFields": missing, "flags": flags}

    if tier == "ADVOCATE REQUIRED":
        flags.append({"code": "ADVOCATE_REQUIRED_GATE", "severity": "block"})
        return {"verdict": "block", "missingFields": missing, "flags": flags}

    if missing:
        flags.append({"code": "MISSING_FIELDS", "severity": "fix"})

    tomorrow = datetime.now(timezone.utc).timestamp() + 86400
    for dk in ("challanDate", "seizureDate"):
        raw = field_values.get(dk)
        if raw:
            try:
                ts = datetime.fromisoformat(raw).replace(tzinfo=timezone.utc).timestamp()
                if ts > tomorrow:
                    flags.append({"code": "FUTURE_DATE_INVALID", "severity": "fix"})
            except ValueError:
                pass

    combined = " ".join(field_values.values())
    if any(rx.search(combined) for rx in FORBIDDEN_CLAIMS_PATTERNS):
        flags.append({"code": "FORBIDDEN_CLAIM_IN_DRAFT", "severity": "block"})
        return {"verdict": "block", "missingFields": missing, "flags": flags}

    verdict = "block" if any(f["severity"] == "block" for f in flags) else ("fix" if flags else "pass")
    return {"verdict": verdict, "missingFields": missing, "flags": flags}
