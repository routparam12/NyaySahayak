from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field

Language = Literal["en", "hi"]
Severity = Literal["GREEN", "AMBER", "RED"]
DocumentTier = Literal["SELF-SERVE", "ADVOCATE REVIEW RECOMMENDED", "ADVOCATE REQUIRED"]


class SessionCreateRequest(BaseModel):
    language: Language = "en"


class SessionCreateResponse(BaseModel):
    sessionId: str
    expiresAt: str


class UnderstandRequest(BaseModel):
    text: str
    language: Language = "en"


class FlowAnswerRequest(BaseModel):
    sessionId: Optional[str] = None
    moduleId: str
    questionId: str
    value: Any
    answers: Dict[str, Any] = Field(default_factory=dict)
    freeTextNote: str = ""


class ResultRequest(BaseModel):
    moduleId: str
    answers: Dict[str, Any] = Field(default_factory=dict)
    proctorRedOverride: bool = False


class ExplainRequest(BaseModel):
    moduleId: str
    answers: Dict[str, Any] = Field(default_factory=dict)
    language: Language = "en"
    proctorRedOverride: bool = False


class DocumentGenerateRequest(BaseModel):
    moduleId: str
    templateId: str
    answers: Dict[str, Any] = Field(default_factory=dict)
    userFields: Dict[str, str] = Field(default_factory=dict)
    severity: Severity = "GREEN"


class DocumentRenderRequest(BaseModel):
    templateId: str
    fields: Dict[str, str] = Field(default_factory=dict)
    language: Language = "en"


class NoticeExplainRequest(BaseModel):
    text: str = ""
    fileBase64: str = ""
    mimeType: str = ""
    language: Language = "en"


class HandoffRequest(BaseModel):
    name: str
    phone: str
    city: str
    brief: str = ""
    consent: bool = False


class FeedbackRequest(BaseModel):
    moduleId: str = "unknown"
    step: Optional[int] = None
    reason: str = "flagged"
