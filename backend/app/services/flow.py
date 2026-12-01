from __future__ import annotations

from typing import Any, Dict, List, Optional

MODULES_CATALOG: Dict[str, Dict[str, Any]] = {
    "traffic-challan": {
        "id": "traffic-challan",
        "title": {
            "en": "Traffic Challan, Drink-Driving or Vehicle Seized",
            "hi": "ट्रैफिक चालान, ड्रिंक-ड्राइविंग या वाहन ज़ब्ती",
        },
        "questions": [
            {"id": "what_happened", "type": "single", "required": True},
            {"id": "anyone_injured", "type": "single", "required": True},
            {"id": "in_custody", "type": "single", "required": True},
            {"id": "state", "type": "state", "required": True},
            {"id": "city", "type": "text", "required": False},
            {"id": "vehicle_type", "type": "single", "required": True},
            {"id": "first_or_repeat", "type": "single", "required": True},
            {"id": "challan_date", "type": "date", "required": False},
        ],
        "documents": [
            {"templateId": "challan-contest-letter", "tier": "SELF-SERVE", "minSeverityAllowed": ["GREEN", "AMBER"]},
            {"templateId": "echallan-grievance-text", "tier": "SELF-SERVE", "minSeverityAllowed": ["GREEN", "AMBER"]},
            {"templateId": "authority-letter-vehicle", "tier": "SELF-SERVE", "minSeverityAllowed": ["GREEN", "AMBER"]},
            {"templateId": "vehicle-release-request", "tier": "ADVOCATE REVIEW RECOMMENDED", "minSeverityAllowed": ["AMBER"]},
            {"templateId": "undertaking-traffic", "tier": "ADVOCATE REVIEW RECOMMENDED", "minSeverityAllowed": ["AMBER"]},
            {"templateId": "case-brief-advocate", "tier": "SELF-SERVE", "minSeverityAllowed": ["GREEN", "AMBER", "RED"]},
        ],
        "reviewedBy": "Adv. [Pending Panel Advocate Review]",
        "lastReviewedDate": "2026-10-15",
        "version": "1.0.0",
    },
    "police-stop": {
        "id": "police-stop",
        "title": {
            "en": "Police Stopped or Arrested Me (or Someone I Know)",
            "hi": "पुलिस ने मुझे (या किसी परिचित को) रोका या गिरफ्तार किया है",
        },
        "questions": [
            {"id": "happening_now", "type": "single", "required": True},
            {"id": "situation_type", "type": "single", "required": True},
            {"id": "anyone_injured", "type": "single", "required": True},
            {"id": "family_informed", "type": "single", "required": True},
            {"id": "has_lawyer", "type": "single", "required": True},
            {"id": "alleged_offence", "type": "single", "required": True},
            {"id": "repeat_offence", "type": "single", "required": True},
            {"id": "state", "type": "state", "required": True},
        ],
        "documents": [
            {"templateId": "family-contact-message", "tier": "SELF-SERVE", "minSeverityAllowed": ["GREEN", "AMBER", "RED"]},
            {"templateId": "authority-letter-police", "tier": "ADVOCATE REVIEW RECOMMENDED", "minSeverityAllowed": ["AMBER"]},
            {"templateId": "bail-bond-checklist", "tier": "ADVOCATE REQUIRED", "minSeverityAllowed": ["AMBER"]},
            {"templateId": "case-brief-advocate", "tier": "SELF-SERVE", "minSeverityAllowed": ["GREEN", "AMBER", "RED"]},
        ],
        "reviewedBy": "Adv. [Pending Panel Advocate Review]",
        "lastReviewedDate": "2026-10-15",
        "version": "1.0.0",
    },
    "notice-explainer": {
        "id": "notice-explainer",
        "title": {
            "en": "I Received a Notice or Summons",
            "hi": "मुझे कोई कानूनी नोटिस या समन मिला है",
        },
        "questions": [],
        "documents": [
            {"templateId": "case-brief-advocate", "tier": "SELF-SERVE", "minSeverityAllowed": ["GREEN", "AMBER", "RED"]},
        ],
        "reviewedBy": "Adv. [Pending Panel Advocate Review]",
        "lastReviewedDate": "2026-10-15",
        "version": "1.0.0",
    },
}


def get_module(module_id: str) -> Optional[Dict[str, Any]]:
    return MODULES_CATALOG.get(module_id)


def find_next_unanswered_index(
    module_id: str,
    answers: Dict[str, Any],
    start_index: int = 0,
) -> int:
    mod = get_module(module_id)
    if not mod:
        return -1
    questions: List[Dict[str, Any]] = mod["questions"]
    for idx in range(start_index, len(questions)):
        qid = questions[idx]["id"]
        val = answers.get(qid)
        if val is None or val == "" or val == []:
            return idx
    return -1


def filter_documents_by_severity(module_id: str, severity: str) -> List[Dict[str, Any]]:
    mod = get_module(module_id)
    if not mod:
        return []
    docs = mod["documents"]
    if severity == "RED":
        return [d for d in docs if d["templateId"] in ("case-brief-advocate", "family-contact-message")]
    return [d for d in docs if severity in d.get("minSeverityAllowed", ["GREEN", "AMBER"])]
