"""User fraud report schemas."""

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.utils.validators import (
    sanitize_text,
    validate_application_url,
    validate_email_format,
)

ALLOWED_REPORT_REASONS = {
    "asked_for_money",
    "fake_company",
    "phishing_link",
    "misleading_salary",
    "identity_theft",
    "unsolicited_messaging",
    "other",
}

ALLOWED_REPORT_STATUSES = {
    "submitted",
    "Pending",
    "Under Review",
    "Resolved",
}


class ReportCreateRequest(BaseModel):
    """Payload for submitting a suspicious job or internship report."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    analysis_id: Optional[str] = Field(
        default=None,
        max_length=64,
        description="Optional analysis_id linked to this report.",
    )
    job_title: str = Field(
        ...,
        min_length=2,
        max_length=200,
        description="Title of the reported job or internship.",
        examples=["Remote Data Entry Specialist"],
    )
    company_name: Optional[str] = Field(
        default=None,
        max_length=200,
        description="Reported company name if stated in the posting.",
    )
    recruiter_email: Optional[str] = Field(
        default=None,
        max_length=254,
        description="Recruiter email involved in the suspicious posting.",
    )
    application_url: Optional[str] = Field(
        default=None,
        max_length=2048,
        description="Application link associated with the posting.",
    )
    report_reason: str = Field(
        ...,
        min_length=2,
        max_length=100,
        description=(
            "Primary category of concern (e.g., asked_for_money, fake_company, "
            "phishing_link, misleading_salary, identity_theft, unsolicited_messaging, other)."
        ),
        examples=["asked_for_money"],
    )
    details: str = Field(
        ...,
        min_length=10,
        max_length=3000,
        description="Description of what made the posting suspicious.",
        examples=["The recruiter asked for a $40 training deposit before issuing an offer letter."],
    )
    reporter_role: Optional[str] = Field(
        default=None,
        max_length=100,
        description="Optional reporter context (e.g., job_seeker, career_advisor).",
        examples=["job_seeker"],
    )

    @field_validator("job_title", mode="before")
    @classmethod
    def _clean_job_title(cls, value: object) -> str:
        if not isinstance(value, str):
            raise ValueError("job_title must be a string.")
        cleaned = sanitize_text(value, preserve_newlines=False, max_length=200)
        if not cleaned or len(cleaned) < 2:
            raise ValueError("job_title must contain at least 2 characters.")
        return cleaned

    @field_validator("details", mode="before")
    @classmethod
    def _clean_details(cls, value: object) -> str:
        if not isinstance(value, str):
            raise ValueError("details must be a string.")
        cleaned = sanitize_text(value, preserve_newlines=True, max_length=3000)
        if not cleaned or len(cleaned) < 10:
            raise ValueError("details must contain at least 10 characters.")
        return cleaned

    @field_validator("report_reason", mode="before")
    @classmethod
    def _clean_reason(cls, value: object) -> str:
        if not isinstance(value, str):
            raise ValueError("report_reason must be a string.")
        cleaned = sanitize_text(value, preserve_newlines=False, max_length=100)
        if not cleaned:
            raise ValueError("report_reason cannot be empty.")
        normalized = cleaned.lower().replace(" ", "_")
        if normalized not in ALLOWED_REPORT_REASONS:
            allowed = ", ".join(sorted(ALLOWED_REPORT_REASONS))
            raise ValueError(f"report_reason must be one of: {allowed}.")
        return normalized

    @field_validator("analysis_id", "company_name", "reporter_role", mode="before")
    @classmethod
    def _clean_optional_fields(cls, value: object) -> Optional[str]:
        if value is None:
            return None
        if not isinstance(value, str):
            raise ValueError("Field value must be a string.")
        return sanitize_text(value, preserve_newlines=False)

    @field_validator("recruiter_email", mode="before")
    @classmethod
    def _clean_email(cls, value: object) -> Optional[str]:
        if value is None:
            return None
        if not isinstance(value, str):
            raise ValueError("recruiter_email must be a string.")
        return validate_email_format(value)

    @field_validator("application_url", mode="before")
    @classmethod
    def _clean_url(cls, value: object) -> Optional[str]:
        if value is None:
            return None
        if not isinstance(value, str):
            raise ValueError("application_url must be a string.")
        return validate_application_url(value)


class ReportResponse(BaseModel):
    """Stored user report representation."""

    model_config = ConfigDict(extra="forbid")

    report_id: str
    analysis_id: Optional[str] = None
    job_title: str
    company_name: Optional[str] = None
    recruiter_email: Optional[str] = None
    application_url: Optional[str] = None
    report_reason: str
    details: str
    reporter_role: Optional[str] = None
    status: str = "submitted"
    created_at: datetime
    storage_mode: str


class ReportListResponse(BaseModel):
    """Paginated list of user-submitted fraud reports."""

    model_config = ConfigDict(extra="forbid")

    total: int = Field(..., ge=0)
    limit: int = Field(..., ge=1)
    offset: int = Field(..., ge=0)
    storage_mode: str
    reports: List[ReportResponse] = Field(default_factory=list)


# FIXED: Request schema for moderating scam report status cleanly.
class ReportStatusUpdateRequest(BaseModel):
    """Payload to update moderation status on a submitted scam report."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    status: str = Field(..., min_length=2, max_length=40)

    @field_validator("status", mode="before")
    @classmethod
    def _validate_status(cls, value: object) -> str:
        if not isinstance(value, str):
            raise ValueError("status must be a string.")
        cleaned = value.strip()
        if cleaned not in ALLOWED_REPORT_STATUSES:
            allowed = ", ".join(sorted(ALLOWED_REPORT_STATUSES))
            raise ValueError(f"status must be one of: {allowed}.")
        return cleaned
