"""Job posting input schemas with Pydantic v2 validation and sanitization."""

from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.utils.validators import (
    sanitize_text,
    validate_application_url,
    validate_email_format,
)


class JobAnalysisRequest(BaseModel):
    """Structured job or internship posting payload for fraud risk analysis."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    job_title: str = Field(
        ...,
        min_length=2,
        max_length=200,
        description="Title of the job or internship position.",
        examples=["Software Engineering Intern"],
    )
    company_name: Optional[str] = Field(
        default=None,
        max_length=200,
        description="Name of the hiring organization (optional if omitted in posting).",
        examples=["Acme Cloud Systems"],
    )
    job_description: str = Field(
        ...,
        min_length=10,
        max_length=30000,
        description="Full text description of responsibilities, perks, and hiring process.",
        examples=[
            "Work with our backend engineering team to build REST APIs using Python and FastAPI."
        ],
    )
    recruiter_email: Optional[str] = Field(
        default=None,
        max_length=254,
        description="Contact email address provided by the recruiter.",
        examples=["careers@acmecloud.com"],
    )
    recruiter_name: Optional[str] = Field(
        default=None,
        max_length=150,
        description="Contact recruiter or hiring manager name if stated.",
    )
    recruiter_phone: Optional[str] = Field(
        default=None,
        max_length=40,
        description="Recruiter phone or messaging number if listed.",
    )
    salary: Optional[str] = Field(
        default=None,
        max_length=150,
        description="Stated compensation or stipend range.",
        examples=["$25/hour"],
    )
    location: Optional[str] = Field(
        default=None,
        max_length=200,
        description="Job location or remote work designation.",
        examples=["Bengaluru, India (Hybrid)"],
    )
    employment_type: Optional[str] = Field(
        default=None,
        max_length=100,
        description="Employment category (e.g., Full-time, Internship, Part-time, Contract).",
        examples=["Internship"],
    )
    experience_required: Optional[str] = Field(
        default=None,
        max_length=150,
        description="Required experience level or years.",
        examples=["0-1 years"],
    )
    application_url: Optional[str] = Field(
        default=None,
        max_length=2048,
        description="External URL where applicants are directed to apply.",
        examples=["https://acmecloud.com/careers/swe-intern"],
    )
    company_website: Optional[str] = Field(
        default=None,
        max_length=2048,
        description="Official company website URL provided in posting metadata.",
        examples=["https://acmecloud.com"],
    )
    industry: Optional[str] = Field(
        default=None,
        max_length=120,
        description="Hiring industry or sector (e.g., Technology, Finance, Operations).",
    )
    work_mode: Optional[str] = Field(
        default=None,
        max_length=40,
        description="Work arrangement: remote, hybrid, or on-site.",
    )
    working_hours_per_week: Optional[float] = Field(
        default=None,
        ge=1.0,
        le=120.0,
        description="Expected weekly working hours if explicitly stated.",
    )
    salary_period: Optional[str] = Field(
        default=None,
        max_length=30,
        description="Compensation period: hourly, daily, monthly, or annually.",
    )
    required_skills: Optional[List[str]] = Field(
        default=None,
        max_length=30,
        description="Required skills or technologies extracted or submitted.",
    )
    education_required: Optional[str] = Field(
        default=None,
        max_length=150,
        description="Education requirements if stated in posting.",
    )
    company_size: Optional[str] = Field(
        default=None,
        max_length=80,
        description="Company size range if stated (e.g., 51-200 employees).",
    )
    benefits: Optional[str] = Field(
        default=None,
        max_length=1000,
        description="Benefits and variable compensation details if stated.",
    )
    asked_for_fee: Optional[str] = Field(
        default=None,
        max_length=30,
        description="Whether a fee was requested: no, yes, unsure, or unknown.",
    )
    identity_docs_requested: Optional[str] = Field(
        default=None,
        max_length=30,
        description="Whether premature identity/banking docs were requested: no, yes, unsure, or unknown.",
    )
    communication_channel: Optional[str] = Field(
        default=None,
        max_length=80,
        description="Primary recruiter channel (e.g., official_portal_email, whatsapp, telegram, phone_sms).",
    )
    interview_conducted: Optional[str] = Field(
        default=None,
        max_length=40,
        description="Interview stage status: yes, no_interview, not_yet, or unknown.",
    )
    guaranteed_employment: Optional[str] = Field(
        default=None,
        max_length=30,
        description="Whether guaranteed employment was promised: no, yes, or unknown.",
    )
    submission_mode: Optional[str] = Field(
        default="paste",
        max_length=20,
        description="Submission flow used: paste or url.",
    )
    parent_analysis_id: Optional[str] = Field(
        default=None,
        max_length=64,
        description="Previous analysis_id when re-scanning an opportunity without overwriting history.",
    )
    source_draft_id: Optional[str] = Field(
        default=None,
        max_length=64,
        description="Optional saved draft ID associated with this scan.",
    )

    @field_validator("job_title", mode="before")
    @classmethod
    def _clean_job_title(cls, value: object) -> str:
        if not isinstance(value, str):
            raise ValueError("job_title must be a string.")
        cleaned = sanitize_text(value, preserve_newlines=False, max_length=200)
        if not cleaned or len(cleaned) < 2:
            raise ValueError("job_title must contain at least 2 non-whitespace characters.")
        return cleaned

    @field_validator("job_description", mode="before")
    @classmethod
    def _clean_job_description(cls, value: object) -> str:
        if not isinstance(value, str):
            raise ValueError("job_description must be a string.")
        cleaned = sanitize_text(value, preserve_newlines=True, max_length=30000)
        if not cleaned or len(cleaned) < 10:
            raise ValueError(
                "job_description must contain at least 10 non-whitespace characters."
            )
        return cleaned

    @field_validator(
        "company_name",
        "recruiter_name",
        "recruiter_phone",
        "salary",
        "location",
        "employment_type",
        "experience_required",
        "industry",
        "work_mode",
        "salary_period",
        "education_required",
        "company_size",
        "benefits",
        "asked_for_fee",
        "identity_docs_requested",
        "communication_channel",
        "interview_conducted",
        "guaranteed_employment",
        "submission_mode",
        "parent_analysis_id",
        "source_draft_id",
        mode="before",
    )
    @classmethod
    def _clean_optional_text(cls, value: object) -> Optional[str]:
        if value is None:
            return None
        if not isinstance(value, str):
            raise ValueError("Field value must be a string.")
        return sanitize_text(value, preserve_newlines=False)

    @field_validator("required_skills", mode="before")
    @classmethod
    def _clean_required_skills(cls, value: object) -> Optional[List[str]]:
        if value is None:
            return None
        if isinstance(value, str):
            parts = [sanitize_text(p, max_length=60) for p in value.split(",")]
            cleaned = [p for p in parts if p]
            return cleaned[:30] or None
        if isinstance(value, list):
            cleaned_list: List[str] = []
            for item in value[:30]:
                if isinstance(item, str):
                    c = sanitize_text(item, max_length=60)
                    if c:
                        cleaned_list.append(c)
            return cleaned_list or None
        raise ValueError("required_skills must be a list of strings or comma-separated string.")

    @field_validator("recruiter_email", mode="before")
    @classmethod
    def _clean_email(cls, value: object) -> Optional[str]:
        if value is None:
            return None
        if not isinstance(value, str):
            raise ValueError("recruiter_email must be a string.")
        return validate_email_format(value)

    @field_validator("application_url", "company_website", mode="before")
    @classmethod
    def _clean_url(cls, value: object) -> Optional[str]:
        if value is None:
            return None
        if not isinstance(value, str):
            raise ValueError("URL field must be a string.")
        return validate_application_url(value)


class RawTextAnalysisRequest(BaseModel):
    """Unstructured job posting text payload (e.g., copied from email, chat, or social post)."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    raw_text: str = Field(
        ...,
        min_length=15,
        max_length=30000,
        description="Raw unstructured text of a job or internship message.",
        examples=[
            "Urgent Hiring! Data Entry Intern needed. Work from home 1 hr/day, earn $500/week. "
            "Pay $50 refundable registration fee via WhatsApp +91-9000000000."
        ],
    )
    source_hint: Optional[str] = Field(
        default=None,
        max_length=100,
        description="Optional platform where the posting was seen (e.g., LinkedIn, WhatsApp, Email).",
        examples=["WhatsApp"],
    )

    @field_validator("raw_text", mode="before")
    @classmethod
    def _clean_raw_text(cls, value: object) -> str:
        if not isinstance(value, str):
            raise ValueError("raw_text must be a string.")
        cleaned = sanitize_text(value, preserve_newlines=True, max_length=30000)
        if not cleaned or len(cleaned) < 15:
            raise ValueError("raw_text must contain at least 15 non-whitespace characters.")
        return cleaned

    @field_validator("source_hint", mode="before")
    @classmethod
    def _clean_source_hint(cls, value: object) -> Optional[str]:
        if value is None:
            return None
        if not isinstance(value, str):
            raise ValueError("source_hint must be a string.")
        return sanitize_text(value, preserve_newlines=False, max_length=100)


class JobExtractRequest(BaseModel):
    """Text extraction request used to pre-populate the submission form."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    raw_text: str = Field(..., min_length=15, max_length=30000)

    @field_validator("raw_text", mode="before")
    @classmethod
    def _clean_extract_text(cls, value: object) -> str:
        if not isinstance(value, str):
            raise ValueError("raw_text must be a string.")
        cleaned = sanitize_text(value, preserve_newlines=True, max_length=30000)
        if not cleaned or len(cleaned) < 15:
            raise ValueError("Paste at least 15 characters to extract fields.")
        return cleaned


class UrlExtractRequest(BaseModel):
    """Public URL extraction request with SSRF validation."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    url: str = Field(..., min_length=8, max_length=2048)

    @field_validator("url", mode="before")
    @classmethod
    def _clean_target_url(cls, value: object) -> str:
        if not isinstance(value, str):
            raise ValueError("url must be a string.")
        validated = validate_application_url(value)
        if not validated:
            raise ValueError("A valid public HTTP(S) URL is required.")
        return validated
