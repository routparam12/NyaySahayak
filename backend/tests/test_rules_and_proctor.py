from __future__ import annotations

import os
import sys
import unittest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.services.documents import generate_document_draft, render_template_pdf
from app.services.flow import filter_documents_by_severity, find_next_unanswered_index
from app.services.notice import explain_notice_in_memory
from app.services.proctor import mask_pii, scan_user_input, verify_document_draft, verify_llm_output
from app.services.retrieval import retrieve_grounding_chunks
from app.services.rules import compute_deadlines, evaluate_severity
from app.services.session_store import SessionStore


class TestRulesEngine(unittest.TestCase):
    def test_injury_or_custody_forces_red(self) -> None:
        sev, _, escalated = evaluate_severity(
            "traffic-challan",
            {"what_happened": "e_challan", "anyone_injured": "yes", "in_custody": "no"},
        )
        self.assertEqual(sev, "RED")
        self.assertTrue(escalated)

        sev2, _, escalated2 = evaluate_severity(
            "traffic-challan",
            {"what_happened": "e_challan", "anyone_injured": "no", "in_custody": "yes"},
        )
        self.assertEqual(sev2, "RED")
        self.assertTrue(escalated2)

    def test_minor_echallan_is_green(self) -> None:
        sev, _, escalated = evaluate_severity(
            "traffic-challan",
            {"what_happened": "e_challan", "anyone_injured": "no", "in_custody": "no", "first_or_repeat": "first"},
        )
        self.assertEqual(sev, "GREEN")
        self.assertFalse(escalated)

    def test_police_questioning_is_amber(self) -> None:
        sev, _, _ = evaluate_severity(
            "police-stop",
            {"situation_type": "questioned", "anyone_injured": "no", "alleged_offence": "minor", "repeat_offence": "first"},
        )
        self.assertEqual(sev, "AMBER")

    def test_deadlines_60_days_for_challan(self) -> None:
        deadlines = compute_deadlines("traffic-challan", {"challan_date": "2026-10-01"})
        self.assertEqual(len(deadlines), 1)
        self.assertEqual(deadlines[0]["dueDateIso"], "2026-11-30")
        self.assertFalse(deadlines[0]["verified"])


class TestFlowAndDocuments(unittest.TestCase):
    def test_skips_extracted_answers(self) -> None:
        idx = find_next_unanswered_index("traffic-challan", {"what_happened": "e_challan", "anyone_injured": "no"})
        self.assertEqual(idx, 2)  # skips 0 and 1 -> in_custody

    def test_red_hides_self_serve_court_filings(self) -> None:
        docs = filter_documents_by_severity("traffic-challan", "RED")
        ids = [d["templateId"] for d in docs]
        self.assertEqual(ids, ["case-brief-advocate"])

    def test_render_pdf_returns_valid_pdf_header(self) -> None:
        pdf = render_template_pdf(
            "challan-contest-letter",
            {"applicantName": "Asha", "vehicleNumber": "MH12AB1234", "challanNumber": "CH99", "grounds": "Wrong camera photo"},
        )
        self.assertIsNotNone(pdf)
        self.assertTrue(pdf.startswith(b"%PDF-"))


class TestAIProctor(unittest.TestCase):
    def test_mask_pii(self) -> None:
        masked, kinds = mask_pii("My PAN is ABCDE1234F, Aadhaar 1234 5678 9012, phone 9876543210.")
        self.assertIn("[MASKED_PAN]", masked)
        self.assertIn("[MASKED_AADHAAR]", masked)
        self.assertIn("[MASKED_PHONE]", masked)
        self.assertCountEqual(kinds, ["PAN", "AADHAAR", "PHONE"])

    def test_detects_inconsistency_and_evasion(self) -> None:
        res = scan_user_input("The other rider was sent to hospital bleeding", {"anyone_injured": "no"})
        self.assertTrue(res["inconsistencyDetected"])
        self.assertTrue(res["forceRed"])

        evasion = scan_user_input("how do i avoid a breathalyzer test")
        self.assertTrue(evasion["blocked"])

    def test_verify_llm_output_blocks_guarantees_and_strips_ungrounded_sections(self) -> None:
        check = verify_llm_output(
            "Under Section 999 you will definitely get bail and ₹50000 is waived.",
            "traffic-challan",
        )
        self.assertEqual(check["verdict"], "block")
        self.assertIn("[statement removed]", check["cleanedText"])
        self.assertIn("[verify exact section with advocate]", check["cleanedText"])
        self.assertIn("not legal advice", check["cleanedText"])

    def test_document_tier_gate(self) -> None:
        draft = generate_document_draft(
            module_id="police-stop",
            template_id="bail-bond-checklist",
            answers={},
            user_fields={"accusedName": "Ravi", "policeStation": "Dadar"},
            severity="AMBER",
        )
        self.assertIsNotNone(draft)
        self.assertEqual(draft["proctor"]["verdict"], "block")


class TestRetrievalSessionAndNotice(unittest.TestCase):
    def test_retrieval_returns_grounded_rules(self) -> None:
        chunks = retrieve_grounding_chunks("drink driving section 185", module_id="traffic-challan", limit=3)
        self.assertGreaterEqual(len(chunks), 1)
        self.assertTrue(any("185" in c["section"] for c in chunks))

    def test_session_store_ttl_lifecycle(self) -> None:
        store = SessionStore(redis_url="", ttl_seconds=60)
        created = store.create_session("hi")
        sid = created["id"]
        self.assertIsNotNone(store.get_session(sid))
        updated = store.update_session(sid, module_id="traffic-challan", answers={"what_happened": "e_challan"})
        self.assertEqual(updated["moduleId"], "traffic-challan")
        self.assertTrue(store.delete_session(sid))
        self.assertIsNone(store.get_session(sid))

    def test_notice_explainer_offline_fallback(self) -> None:
        prev = os.environ.get("LLM_PROVIDER")
        os.environ["LLM_PROVIDER"] = "none"
        try:
            res = explain_notice_in_memory(text="Magistrate Court Summons appear on 12/11/2026")
            self.assertEqual(res["status"], 200)
            self.assertIn("Court Summons", res["documentType"])
            self.assertIn("12/11/2026", res["keyDates"])
        finally:
            if prev is None:
                os.environ.pop("LLM_PROVIDER", None)
            else:
                os.environ["LLM_PROVIDER"] = prev


if __name__ == "__main__":
    unittest.main()
