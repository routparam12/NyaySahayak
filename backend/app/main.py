from __future__ import annotations

import os
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List

import httpx
from fastapi import Body, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response, StreamingResponse

from app.models.schemas import (
    DocumentGenerateRequest,
    DocumentRenderRequest,
    ExplainRequest,
    FeedbackRequest,
    FlowAnswerRequest,
    HandoffRequest,
    NoticeExplainRequest,
    ResultRequest,
    SessionCreateRequest,
    SessionCreateResponse,
    UnderstandRequest,
)
from app.services.documents import generate_document_draft, render_template_pdf
from app.services.flow import (
    MODULES_CATALOG,
    filter_documents_by_severity,
    find_next_unanswered_index,
    get_module,
)
from app.services.llm import is_llm_enabled, stream_plain_explanation, understand_intake
from app.services.notice import explain_notice_in_memory
from app.services.proctor import mask_pii, scan_user_input
from app.services.rules import compute_deadlines, evaluate_severity, get_rules_for_module
from app.services.session_store import session_store

app = FastAPI(
    title="NyaySahayak FastAPI Backend",
    version="1.0.0",
    description="Deterministic legal rules engine, AI Proctor, Gemini 4 Hydrogen intake/explainer, and PDF service.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory anonymous audit buffers (flushed to PostgreSQL when DATABASE_URL is configured)
PROCTOR_LOGS: List[Dict[str, Any]] = []
FEEDBACK_LOGS: List[Dict[str, Any]] = []
ANALYTICS_EVENTS: List[Dict[str, Any]] = []
SOMETHING_ELSE_LOGS: List[Dict[str, Any]] = []
HANDOFF_REQUESTS: List[Dict[str, Any]] = []


def _record_proctor_flags(flags: List[Dict[str, Any]], module_id: str | None = None) -> None:
    now_iso = datetime.now(timezone.utc).isoformat()
    for f in flags:
        if f.get("severity") in ("block", "fix"):
            PROCTOR_LOGS.append(
                {"ts": now_iso, "eventType": f["severity"], "ruleId": f["code"], "moduleId": module_id}
            )


@app.get("/health")
def health() -> Dict[str, Any]:
    return {
        "status": "ok",
        "service": "nyaysahayak-fastapi",
        "llmEnabled": is_llm_enabled(),
        "redisConnected": session_store._redis is not None,
    }


@app.post("/session", response_model=SessionCreateResponse)
def create_session(payload: SessionCreateRequest | None = None) -> SessionCreateResponse:
    lang = payload.language if payload else "en"
    rec = session_store.create_session(lang)
    return SessionCreateResponse(sessionId=rec["id"], expiresAt=rec["expiresAt"])


@app.delete("/session/{session_id}")
def delete_session(session_id: str) -> Dict[str, bool]:
    session_store.delete_session(session_id)
    return {"deleted": True}


@app.post("/understand")
def understand(payload: UnderstandRequest) -> Any:
    raw = payload.text.strip()
    if not raw:
        raise HTTPException(status_code=400, detail="Text is required")

    proctor = scan_user_input(raw, {})
    _record_proctor_flags(proctor["flags"])

    if proctor["blocked"]:
        return JSONResponse(
            status_code=400,
            content={"blocked": True, "message": proctor["blockReason"], "flags": proctor["flags"]},
        )

    result = understand_intake(proctor["maskedText"], payload.language, force_red=proctor["forceRed"])
    result["proctorFlags"] = proctor["flags"]
    return result


@app.get("/modules")
def list_modules() -> List[Dict[str, Any]]:
    return list(MODULES_CATALOG.values())


@app.get("/module/{module_id}")
def read_module(module_id: str) -> Dict[str, Any]:
    mod = get_module(module_id)
    if not mod:
        raise HTTPException(status_code=404, detail="Module not found")
    return mod


@app.post("/flow/answer")
def submit_flow_answer(payload: FlowAnswerRequest) -> Dict[str, Any]:
    mod = get_module(payload.moduleId)
    if not mod:
        raise HTTPException(status_code=404, detail="Module not found")

    updated_answers = dict(payload.answers)
    if payload.questionId and payload.value is not None:
        updated_answers[payload.questionId] = payload.value

    q_def = next((q for q in mod["questions"] if q["id"] == payload.questionId), None)
    value_text = payload.value if (q_def and q_def.get("type") == "text" and isinstance(payload.value, str)) else ""
    text_to_scan = f"{payload.freeTextNote} {value_text}".strip()

    proctor = scan_user_input(text_to_scan, updated_answers)
    _record_proctor_flags(proctor["flags"], payload.moduleId)

    if payload.sessionId:
        session_store.update_session(
            payload.sessionId,
            module_id=payload.moduleId,
            answers=updated_answers,
            proctor_red_override=proctor["forceRed"],
        )

    q_ids = [q["id"] for q in mod["questions"]]
    current_idx = q_ids.index(payload.questionId) if payload.questionId in q_ids else -1
    next_idx = find_next_unanswered_index(
        payload.moduleId,
        updated_answers,
        current_idx + 1 if current_idx >= 0 else 0,
    )

    return {
        "answers": updated_answers,
        "nextQuestionIndex": next_idx,
        "isComplete": next_idx == -1,
        "proctor": proctor,
    }


@app.post("/result")
def compute_result(payload: ResultRequest) -> Dict[str, Any]:
    mod = get_module(payload.moduleId)
    if not mod:
        raise HTTPException(status_code=404, detail="Module not found")

    severity, severity_reason, proctor_escalated = evaluate_severity(
        payload.moduleId, payload.answers, payload.proctorRedOverride
    )
    return {
        "moduleId": payload.moduleId,
        "severity": severity,
        "severityReason": severity_reason,
        "proctorEscalated": proctor_escalated,
        "deadlines": compute_deadlines(payload.moduleId, payload.answers),
        "citedRules": get_rules_for_module(payload.moduleId),
        "documents": filter_documents_by_severity(payload.moduleId, severity),
        "reviewedBy": mod["reviewedBy"],
        "lastReviewedDate": mod["lastReviewedDate"],
    }


@app.post("/explain")
def explain(payload: ExplainRequest) -> StreamingResponse:
    mod = get_module(payload.moduleId)
    if not mod:
        raise HTTPException(status_code=404, detail="Module not found")

    severity, severity_reason, _ = evaluate_severity(
        payload.moduleId, payload.answers, payload.proctorRedOverride
    )
    generator = stream_plain_explanation(
        module_id=payload.moduleId,
        answers=payload.answers,
        severity=severity,
        severity_reason=severity_reason,
        language=payload.language,
    )
    return StreamingResponse(generator, media_type="text/event-stream")


@app.post("/document/generate")
def generate_document(payload: DocumentGenerateRequest) -> Dict[str, Any]:
    draft = generate_document_draft(
        module_id=payload.moduleId,
        template_id=payload.templateId,
        answers=payload.answers,
        user_fields=payload.userFields,
        severity=payload.severity,
    )
    if not draft:
        raise HTTPException(status_code=404, detail="Template not found")
    _record_proctor_flags(draft["proctor"]["flags"], payload.moduleId)
    return draft


@app.post("/document/render")
def render_document(payload: DocumentRenderRequest) -> Response:
    pdf_bytes = render_template_pdf(payload.templateId, payload.fields, payload.language)
    if pdf_bytes is None:
        raise HTTPException(status_code=404, detail="Template not found")
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{payload.templateId}.pdf"'},
    )


@app.post("/notice/explain")
def explain_notice(payload: NoticeExplainRequest) -> Any:
    res = explain_notice_in_memory(
        text=payload.text,
        file_base64=payload.fileBase64,
        mime_type=payload.mimeType,
        language=payload.language,
    )
    status = res.pop("status", 200)
    if status != 200:
        return JSONResponse(status_code=status, content=res)
    return res


@app.post("/handoff")
async def request_handoff(payload: HandoffRequest) -> Dict[str, Any]:
    if not payload.consent or not payload.name.strip() or not payload.phone.strip() or not payload.city.strip():
        raise HTTPException(status_code=400, detail="Name, phone, city, and consent are required.")

    masked_brief, _ = mask_pii(payload.brief)
    auto_delete_at = (datetime.now(timezone.utc) + timedelta(days=7)).isoformat()
    entry = {
        "ts": datetime.now(timezone.utc).isoformat(),
        "name": payload.name.strip(),
        "phone": payload.phone.strip(),
        "city": payload.city.strip(),
        "briefMasked": masked_brief[:500],
        "autoDeleteAt": auto_delete_at,
    }
    HANDOFF_REQUESTS.append(entry)

    webhook = os.getenv("ADVOCATE_HANDOFF_WEBHOOK", "").strip()
    if webhook:
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                await client.post(webhook, json=entry)
        except Exception:
            pass

    return {"submitted": True, "autoDeleteAt": auto_delete_at}


@app.post("/feedback")
def record_feedback(payload: FeedbackRequest) -> Dict[str, bool]:
    masked_reason, _ = mask_pii(payload.reason)
    FEEDBACK_LOGS.append(
        {
            "ts": datetime.now(timezone.utc).isoformat(),
            "moduleId": payload.moduleId,
            "step": payload.step,
            "reason": masked_reason[:300],
        }
    )
    return {"recorded": True}


@app.post("/something-else")
def log_something_else(payload: Dict[str, Any] = Body(...)) -> Dict[str, Any]:
    category = str(payload.get("category", "other"))
    description = str(payload.get("description", ""))
    masked, _ = mask_pii(description)
    SOMETHING_ELSE_LOGS.append(
        {"ts": datetime.now(timezone.utc).isoformat(), "category": category, "cleanedSummary": masked[:300]}
    )
    return {"logged": True, "maskedSummary": masked}


@app.post("/analytics")
def record_analytics(payload: Dict[str, Any] = Body(...)) -> Dict[str, bool]:
    ANALYTICS_EVENTS.append(
        {
            "ts": datetime.now(timezone.utc).isoformat(),
            "moduleId": str(payload.get("moduleId", "entry")),
            "stepReached": payload.get("stepReached"),
            "severity": payload.get("severity"),
            "docTypeDownloaded": payload.get("docTypeDownloaded"),
            "language": "hi" if payload.get("language") == "hi" else "en",
            "state": payload.get("state"),
        }
    )
    return {"ok": True}
