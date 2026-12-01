from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

# Versioned statutory rules table (source of truth for facts, sections, fines, deadlines)
RULES_TABLE: List[Dict[str, Any]] = [
    {
        "id": "mv-177-general",
        "moduleId": "traffic-challan",
        "act": "Motor Vehicles Act, 1988 (Amended 2019)",
        "section": "Section 177",
        "title": {"en": "General Traffic Rule Offence", "hi": "सामान्य यातायात नियम उल्लंघन"},
        "fineRangeInr": "₹500 (first) / ₹1,500 (subsequent) — state compounding notification may differ",
        "verified": False,
        "sourceUrl": "https://morth.nic.in/motor-vehicles-amendment-act-2019",
        "lastChecked": "2026-10-15",
    },
    {
        "id": "mv-183-speeding",
        "moduleId": "traffic-challan",
        "act": "Motor Vehicles Act, 1988 (Amended 2019)",
        "section": "Section 183",
        "title": {"en": "Driving at Excessive Speed", "hi": "निर्धारित गति से तेज़ वाहन चलाना"},
        "fineRangeInr": "₹1,000 – ₹2,000 (LMV) / ₹2,000 – ₹4,000 (medium/heavy) — verify state slab",
        "verified": False,
        "sourceUrl": "https://morth.nic.in/motor-vehicles-amendment-act-2019",
        "lastChecked": "2026-10-15",
    },
    {
        "id": "mv-185-drink-driving",
        "moduleId": "traffic-challan",
        "act": "Motor Vehicles Act, 1988 (Amended 2019)",
        "section": "Section 185",
        "title": {"en": "Driving by a Drunken Person or Under Influence", "hi": "शराब या नशे के प्रभाव में वाहन चलाना"},
        "fineRangeInr": "Up to ₹10,000 and/or imprisonment up to 6 months (first offence) — verify with advocate",
        "verified": False,
        "sourceUrl": "https://morth.nic.in/motor-vehicles-amendment-act-2019",
        "lastChecked": "2026-10-15",
    },
    {
        "id": "mv-207-seizure",
        "moduleId": "traffic-challan",
        "act": "Motor Vehicles Act, 1988",
        "section": "Section 207 & Section 206",
        "title": {"en": "Power to Detain Vehicle or Impound Driving Licence", "hi": "वाहन या ड्राइविंग लाइसेंस ज़ब्त करने का अधिकार"},
        "verified": True,
        "sourceUrl": "https://parivahan.gov.in/",
        "lastChecked": "2026-10-15",
    },
    {
        "id": "cmvr-167-challan-window",
        "moduleId": "traffic-challan",
        "act": "Central Motor Vehicles Rules (Rule 167)",
        "section": "Rule 167 (e-Challan Disposal Window)",
        "title": {"en": "60-Day e-Challan Payment / Virtual Court Transfer Window", "hi": "ई-चालान भुगतान या वर्चुअल कोर्ट स्थानांतरण की 60-दिन की अवधि"},
        "deadlineDays": 60,
        "verified": False,
        "sourceUrl": "https://echallan.parivahan.gov.in/",
        "lastChecked": "2026-10-15",
    },
    {
        "id": "bns-281-rash-driving",
        "moduleId": "traffic-challan",
        "act": "Bharatiya Nyaya Sanhita, 2023 (BNS)",
        "section": "Section 281",
        "legacySection": "Formerly IPC Section 279",
        "title": {"en": "Rash Driving or Riding on a Public Way", "hi": "सार्वजनिक मार्ग पर लापरवाही से वाहन चलाना"},
        "verified": True,
        "sourceUrl": "https://www.indiacode.nic.in/",
        "lastChecked": "2026-10-15",
    },
    {
        "id": "bns-125-endangering-life",
        "moduleId": "traffic-challan",
        "act": "Bharatiya Nyaya Sanhita, 2023 (BNS)",
        "section": "Section 125",
        "legacySection": "Formerly IPC Sections 336 / 337 / 338",
        "title": {"en": "Act Endangering Life or Personal Safety (Injury Cases)", "hi": "जीवन या व्यक्तिगत सुरक्षा को खतरे में डालना"},
        "verified": True,
        "sourceUrl": "https://www.indiacode.nic.in/",
        "lastChecked": "2026-10-15",
    },
    {
        "id": "const-art-22-1",
        "moduleId": "police-stop",
        "act": "Constitution of India",
        "section": "Article 22(1) & BNSS Section 47",
        "legacySection": "Formerly CrPC Section 50",
        "title": {"en": "Right to Know Grounds of Arrest & Consult an Advocate", "hi": "गिरफ्तारी का कारण जानने और वकील से सलाह लेने का अधिकार"},
        "verified": True,
        "sourceUrl": "https://legislative.gov.in/constitution-of-india/",
        "lastChecked": "2026-10-15",
    },
    {
        "id": "const-art-22-2",
        "moduleId": "police-stop",
        "act": "Constitution of India",
        "section": "Article 22(2) & BNSS Section 58",
        "legacySection": "Formerly CrPC Section 57",
        "title": {"en": "Production Before Magistrate Within 24 Hours", "hi": "24 घंटे के भीतर मजिस्ट्रेट के सामने पेशी"},
        "deadlineDays": 1,
        "verified": True,
        "sourceUrl": "https://legislative.gov.in/constitution-of-india/",
        "lastChecked": "2026-10-15",
    },
    {
        "id": "bnss-36-memo",
        "moduleId": "police-stop",
        "act": "Bharatiya Nagarik Suraksha Sanhita, 2023 (BNSS)",
        "section": "Section 36 & Section 48",
        "legacySection": "Formerly CrPC Sections 41B & 50A",
        "title": {"en": "Arrest Memo & Right to Inform Family", "hi": "अरेस्ट मेमो और परिवार को सूचित करने का अधिकार"},
        "verified": True,
        "sourceUrl": "https://www.indiacode.nic.in/",
        "lastChecked": "2026-10-15",
    },
    {
        "id": "bnss-35-notice",
        "moduleId": "police-stop",
        "act": "Bharatiya Nagarik Suraksha Sanhita, 2023 (BNSS)",
        "section": "Section 35(3)",
        "legacySection": "Formerly CrPC Section 41A",
        "title": {"en": "Notice of Appearance (Up to 7 Years)", "hi": "उपस्थिति नोटिस (7 वर्ष तक की सज़ा)"},
        "verified": False,
        "sourceUrl": "https://www.indiacode.nic.in/",
        "lastChecked": "2026-10-15",
    },
    {
        "id": "bnss-63-summons",
        "moduleId": "notice-explainer",
        "act": "Bharatiya Nagarik Suraksha Sanhita, 2023 (BNSS)",
        "section": "Sections 63 – 66",
        "legacySection": "Formerly CrPC Sections 61 – 64",
        "title": {"en": "Form & Service of Court Summons", "hi": "अदालती समन का प्रारूप और तामील"},
        "verified": True,
        "sourceUrl": "https://www.indiacode.nic.in/",
        "lastChecked": "2026-10-15",
    },
]

# Structured IPC -> BNS and CrPC -> BNSS mapping (never rely on embeddings alone)
LEGACY_SECTION_MAP: Dict[str, str] = {
    "IPC 279": "BNS Section 281 (Rash driving)",
    "IPC 337": "BNS Section 125(a) (Causing hurt by act endangering life)",
    "IPC 338": "BNS Section 125(b) (Causing grievous hurt by act endangering life)",
    "CrPC 41A": "BNSS Section 35(3) (Notice of appearance before police officer)",
    "CrPC 41B": "BNSS Section 36 (Procedure of arrest & arrest memo)",
    "CrPC 50": "BNSS Section 47 (Grounds of arrest & right to bail)",
    "CrPC 50A": "BNSS Section 48 (Obligation to inform relative/friend)",
    "CrPC 57": "BNSS Section 58 (Person arrested not to be detained more than 24 hours)",
    "CrPC 160": "BNSS Section 179 (Police power to require attendance of witnesses)",
}


def get_rules_for_module(module_id: str) -> List[Dict[str, Any]]:
    return [r for r in RULES_TABLE if r["moduleId"] == module_id]


def get_allowed_section_tokens(module_id: Optional[str] = None) -> set[str]:
    import re

    pool = get_rules_for_module(module_id) if module_id else RULES_TABLE
    tokens: set[str] = set()
    for r in pool:
        combined = f"{r.get('section', '')} {r.get('legacySection', '')}"
        for match in re.findall(r"\b\d+[A-Za-z]?\b", combined):
            tokens.add(match.lower())
    return tokens


def evaluate_severity(
    module_id: str,
    answers: Dict[str, Any],
    proctor_red_override: bool = False,
) -> Tuple[str, Dict[str, str], bool]:
    """
    Deterministic Severity Gate.
    Injury, custody, serious/non-bailable offences, or Proctor red flags ALWAYS force RED.
    """
    universal_red = (
        proctor_red_override
        or answers.get("anyone_injured") == "yes"
        or answers.get("in_custody") == "yes"
        or answers.get("situation_type") == "detained_or_arrested"
        or answers.get("alleged_offence") == "serious"
    )
    if universal_red:
        return (
            "RED",
            {
                "en": "Injury, police custody, or a serious/non-bailable situation was detected. Self-serve flow is stopped — speak with a qualified advocate or free legal aid immediately.",
                "hi": "चोट, पुलिस हिरासत या गंभीर/गैर-जमानती स्थिति पाई गई है। स्वयं-सहायता प्रक्रिया रोक दी गई है — कृपया तुरंत वकील या निःशुल्क कानूनी सहायता से संपर्क करें।",
            },
            True,
        )

    if module_id == "traffic-challan":
        what = answers.get("what_happened")
        repeat = answers.get("first_or_repeat") == "repeat"
        if repeat and what in ("drink_driving", "court_notice"):
            return (
                "RED",
                {
                    "en": "A repeat drink-driving or repeat court-notice matter carries serious statutory penalties. Speak to an advocate immediately.",
                    "hi": "दोबारा ड्रिंक-ड्राइविंग या बार-बार कोर्ट नोटिस के मामले में गंभीर कानूनी सज़ा हो सकती है। तुरंत वकील से संपर्क करें।",
                },
                True,
            )
        if what in ("drink_driving", "vehicle_seized", "court_notice") or repeat:
            return (
                "AMBER",
                {
                    "en": "Drink-driving, seized vehicles/licences, repeat offences, or court notices usually require appearance or advocate review before filing.",
                    "hi": "ड्रिंक-ड्राइविंग, वाहन/लाइसेंस ज़ब्ती, दोबारा उल्लंघन या कोर्ट नोटिस में पेशी या वकील की समीक्षा की सलाह दी जाती है।",
                },
                False,
            )
        return (
            "GREEN",
            {
                "en": "Minor situation with no injury or custody — self-serve steps are available.",
                "hi": "बिना चोट या हिरासत वाला सामान्य मामला — आप स्वयं कार्रवाई कर सकते हैं।",
            },
            False,
        )

    if module_id == "police-stop":
        if answers.get("repeat_offence") == "repeat":
            return (
                "RED",
                {
                    "en": "Repeat allegation requires immediate advice from an advocate or free legal aid.",
                    "hi": "पुराने/दोबारा मामले में तुरंत वकील या निःशुल्क कानूनी सहायता आवश्यक है।",
                },
                True,
            )
        return (
            "AMBER",
            {
                "en": "Police questioning or station visits carry legal risks. Know your rights before speaking or signing anything, and consult an advocate.",
                "hi": "पुलिस पूछताछ या थाने जाने में कानूनी जोखिम होता है। कुछ भी बोलने या हस्ताक्षर करने से पहले अपने अधिकार जानें और वकील से सलाह लें।",
            },
            False,
        )

    return (
        "AMBER",
        {
            "en": "Review carefully and verify with an advocate.",
            "hi": "सावधानीपूर्वक जांच करें और वकील से पुष्टि करें।",
        },
        False,
    )


def compute_deadlines(
    module_id: str,
    answers: Dict[str, Any],
    reference_date: Optional[datetime] = None,
) -> List[Dict[str, Any]]:
    now = reference_date or datetime.now(timezone.utc)
    if module_id == "traffic-challan":
        base = now
        raw_date = answers.get("challan_date")
        if isinstance(raw_date, str) and raw_date:
            try:
                base = datetime.fromisoformat(raw_date).replace(tzinfo=timezone.utc)
            except ValueError:
                base = now
        due = base + timedelta(days=60)
        return [
            {
                "id": "challan-payment-window",
                "label": {
                    "en": "e-Challan Disposal / Virtual Court Transfer Window",
                    "hi": "ई-चालान भुगतान / वर्चुअल कोर्ट स्थानांतरण अवधि",
                },
                "dueDateIso": due.date().isoformat(),
                "daysRemaining": (due - now).days,
                "verified": False,
            }
        ]
    if module_id == "police-stop":
        due = now + timedelta(days=1)
        return [
            {
                "id": "magistrate-24h",
                "label": {
                    "en": "Production Before Magistrate (Constitutional Limit)",
                    "hi": "मजिस्ट्रेट के सामने पेशी (संवैधानिक सीमा)",
                },
                "dueDateIso": due.date().isoformat(),
                "daysRemaining": 1,
                "verified": True,
            }
        ]
    return []
