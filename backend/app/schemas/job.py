"""Job posting input schemas with Pydantic v2 validation and sanitization."""

from typing import Optional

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
        "salary",
        "location",
        "employment_type",
        "experience_required",
        mode="before",
    )
    @classmethod
    def _clean_optional_text(cls, value: object) -> Optional[str]:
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

