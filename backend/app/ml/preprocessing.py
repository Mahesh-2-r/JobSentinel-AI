"""Input preprocessing aligned with Kaggle Fake Job Postings and AutoScientist models."""

import json
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple, Union

import numpy as np
import pandas as pd

from app.schemas.job import JobAnalysisRequest
from app.utils.validators import (
    sanitize_text,
    validate_application_url,
    validate_email_format,
)

# Canonical column ordering from Kaggle Fake Job Postings (EMSCAD) dataset
CANONICAL_KAGGLE_FEATURE_ORDER: List[str] = [
    "title",
    "location",
    "department",
    "company_profile",
    "description",
    "requirements",
    "benefits",
    "telecommuting",
    "has_company_logo",
    "has_questions",
    "employment_type",
    "required_experience",
    "required_education",
    "industry",
    "function",
    "salary_range",
]

CANONICAL_FEATURE_TYPES: Dict[str, str] = {
    "title": "string",
    "location": "string",
    "department": "string",
    "company_profile": "string",
    "description": "string",
    "requirements": "string",
    "benefits": "string",
    "telecommuting": "int",
    "has_company_logo": "int",
    "has_questions": "int",
    "employment_type": "string",
    "required_experience": "string",
    "required_education": "string",
    "industry": "string",
    "function": "string",
    "salary_range": "string",
    "text": "string",
    "combined_text": "string",
}

_EMAIL_EXTRACT_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
_URL_EXTRACT_RE = re.compile(r"https?://[^\s<>\"')\]]+", re.IGNORECASE)
_SALARY_EXTRACT_RE = re.compile(
    r"(?:(?:\$|usd|inr|rs\.?|eur|gbp|₹|€|£)\s*\d[\d,]*(?:\.\d+)?(?:\s*(?:-|to)\s*(?:\$|usd|inr|rs\.?|₹|€|£)?\s*\d[\d,]*(?:\.\d+)?)?(?:\s*(?:k|lpa|per\s+(?:hour|hr|day|week|month|year|annum)|/\s*(?:hr|hour|day|wk|week|mo|month|yr|year)))?)",
    re.IGNORECASE,
)
_REMOTE_HINT_RE = re.compile(
    r"\b(?:remote|work\s+from\s+home|wfh|telecommute|anywhere)\b", re.IGNORECASE
)
_TITLE_PREFIX_RE = re.compile(
    r"^(?:job\s*title|position|role|hiring\s*for|opening\s*for)\s*[:\-]\s*(.+)$",
    re.IGNORECASE,
)
_COMPANY_PREFIX_RE = re.compile(
    r"^(?:company|organization|employer)\s*[:\-]\s*(.+)$",
    re.IGNORECASE,
)


@dataclass
class FeatureSchemaConfig:
    """Exact feature specification expected by an exported AutoScientist model."""

    feature_names: List[str] = field(
        default_factory=lambda: list(CANONICAL_KAGGLE_FEATURE_ORDER)
    )
    feature_types: Dict[str, str] = field(
        default_factory=lambda: dict(CANONICAL_FEATURE_TYPES)
    )
    missing_values: Dict[str, Any] = field(default_factory=dict)
    input_format: str = "dataframe"  # "dataframe" or "text_series"
    combined_text_column: Optional[str] = None
    text_columns_to_combine: List[str] = field(
        default_factory=lambda: [
            "title",
            "location",
            "company_profile",
            "description",
            "requirements",
            "benefits",
            "employment_type",
            "required_experience",
            "salary_range",
        ]
    )

    @classmethod
    def from_json_file(cls, path: Path) -> "FeatureSchemaConfig":
        """Load feature schema configuration from a JSON file."""
        raw = json.loads(path.read_text(encoding="utf-8"))
        feature_names = raw.get("feature_names") or list(CANONICAL_KAGGLE_FEATURE_ORDER)
        feature_types = dict(CANONICAL_FEATURE_TYPES)
        feature_types.update(raw.get("feature_types") or {})
        return cls(
            feature_names=list(feature_names),
            feature_types=feature_types,
            missing_values=dict(raw.get("missing_values") or {}),
            input_format=str(raw.get("input_format") or "dataframe"),
            combined_text_column=raw.get("combined_text_column"),
            text_columns_to_combine=list(
                raw.get("text_columns_to_combine")
                or [
                    "title",
                    "location",
                    "company_profile",
                    "description",
                    "requirements",
                    "benefits",
                    "employment_type",
                    "required_experience",
                    "salary_range",
                ]
            ),
        )


def map_request_to_kaggle_record(job: JobAnalysisRequest) -> Dict[str, Any]:
    """Map validated JobAnalysisRequest fields into Kaggle Fake Job Postings columns."""
    location_text = job.location or ""
    combined_remote_context = f"{job.job_title} {location_text} {job.work_mode or ''} {job.job_description}"
    telecommuting_flag = 1 if _REMOTE_HINT_RE.search(combined_remote_context) else 0

    company_profile = job.company_name or ""
    skills_str = ", ".join(job.required_skills) if job.required_skills else ""
    requirements_combined = " ".join(
        part for part in (job.experience_required or "", skills_str) if part
    )

    record: Dict[str, Any] = {
        "title": job.job_title,
        "location": job.location or "",
        "department": "",
        "company_profile": company_profile,
        "description": job.job_description,
        "requirements": requirements_combined,
        "benefits": job.benefits or "",
        "telecommuting": telecommuting_flag,
        "has_company_logo": 0,
        "has_questions": 0,
        "employment_type": job.employment_type or "",
        "required_experience": job.experience_required or "",
        "required_education": job.education_required or "",
        "industry": job.industry or "",
        "function": "",
        "salary_range": job.salary or "",
        # Extended metadata columns in case a custom AutoScientist model uses them
        "job_title": job.job_title,
        "company_name": job.company_name or "",
        "job_description": job.job_description,
        "recruiter_email": job.recruiter_email or "",
        "salary": job.salary or "",
        "experience_required": job.experience_required or "",
        "application_url": job.application_url or "",
    }
    return record


def _coerce_feature_value(
    feature_name: str,
    raw_value: Any,
    feature_type: str,
    default_missing: Any,
) -> Any:
    """Coerce a feature value into the exact scalar type expected by the model."""
    is_missing = raw_value is None or (isinstance(raw_value, str) and raw_value == "")
    if feature_type == "int":
        if is_missing:
            return int(default_missing if default_missing is not None else 0)
        return int(raw_value)
    if feature_type == "float":
        if is_missing:
            return float(default_missing if default_missing is not None else 0.0)
        return float(raw_value)
    if feature_type == "bool":
        if is_missing:
            return bool(default_missing if default_missing is not None else False)
        return bool(raw_value)

    # Default: string
    if is_missing:
        return str(default_missing) if default_missing is not None else ""
    return str(raw_value)


def build_model_input(
    job: JobAnalysisRequest,
    schema: Optional[FeatureSchemaConfig] = None,
) -> Tuple[Union[pd.DataFrame, List[str]], Dict[str, Any]]:
    """Construct exact model input preserving column names, ordering, and dtypes.

    Returns:
        Tuple of (model_input, feature_dict_for_inspection)
    """
    active_schema = schema or FeatureSchemaConfig()
    mapped = map_request_to_kaggle_record(job)

    # Support combined text column if the AutoScientist pipeline expects one
    combined_parts = [
        str(mapped.get(col, "")).strip()
        for col in active_schema.text_columns_to_combine
        if str(mapped.get(col, "")).strip()
    ]
    combined_text = " ".join(combined_parts)
    mapped["text"] = combined_text
    mapped["combined_text"] = combined_text

    if active_schema.input_format == "text_series":
        return [combined_text], {"combined_text": combined_text}

    ordered_row: Dict[str, Any] = {}
    for col in active_schema.feature_names:
        ftype = active_schema.feature_types.get(col, "string")
        default_missing = active_schema.missing_values.get(col)
        ordered_row[col] = _coerce_feature_value(
            col, mapped.get(col), ftype, default_missing
        )

    df = pd.DataFrame([ordered_row], columns=active_schema.feature_names)

    # Enforce deterministic pandas dtypes per schema
    for col in active_schema.feature_names:
        ftype = active_schema.feature_types.get(col, "string")
        if ftype == "int":
            df[col] = df[col].astype(np.int64)
        elif ftype == "float":
            df[col] = df[col].astype(np.float64)
        elif ftype == "bool":
            df[col] = df[col].astype(bool)
        else:
            df[col] = df[col].astype(object)

    return df, ordered_row


def parse_raw_text_to_job_request(
    raw_text: str,
    source_hint: Optional[str] = None,
) -> JobAnalysisRequest:
    """Extract structured job hints from unstructured text without fabricating missing fields."""
    lines = [line.strip() for line in raw_text.splitlines() if line.strip()]

    extracted_title: Optional[str] = None
    extracted_company: Optional[str] = None
    for line in lines[:5]:
        title_match = _TITLE_PREFIX_RE.match(line)
        if title_match and not extracted_title:
            extracted_title = sanitize_text(title_match.group(1), max_length=200)
            continue
        company_match = _COMPANY_PREFIX_RE.match(line)
        if company_match and not extracted_company:
            extracted_company = sanitize_text(company_match.group(1), max_length=200)

    if not extracted_title and lines:
        first_line = sanitize_text(lines[0], max_length=120) or "Unstructured Job Posting"
        extracted_title = first_line if len(first_line) >= 2 else "Unstructured Job Posting"

    email_match = _EMAIL_EXTRACT_RE.search(raw_text)
    extracted_email: Optional[str] = None
    if email_match:
        try:
            extracted_email = validate_email_format(email_match.group(0))
        except ValueError:
            extracted_email = None

    url_match = _URL_EXTRACT_RE.search(raw_text)
    extracted_url: Optional[str] = None
    if url_match:
        candidate_url = url_match.group(0).rstrip(".,;:")
        try:
            extracted_url = validate_application_url(candidate_url)
        except ValueError:
            extracted_url = None

    salary_match = _SALARY_EXTRACT_RE.search(raw_text)
    extracted_salary = (
        sanitize_text(salary_match.group(0), max_length=150) if salary_match else None
    )

    location_hint = "Remote" if _REMOTE_HINT_RE.search(raw_text) else None
    employment_hint = None
    lower_text = raw_text.lower()
    if "intern" in lower_text:
        employment_hint = "Internship"
    elif "part-time" in lower_text or "part time" in lower_text:
        employment_hint = "Part-time"
    elif "full-time" in lower_text or "full time" in lower_text:
        employment_hint = "Full-time"

    description = raw_text
    if source_hint:
        description = f"[Source: {source_hint}]\n{raw_text}"

    return JobAnalysisRequest(
        job_title=extracted_title or "Unstructured Job Posting",
        company_name=extracted_company,
        job_description=description,
        recruiter_email=extracted_email,
        salary=extracted_salary,
        location=location_hint,
        employment_type=employment_hint,
        experience_required=None,
        application_url=extracted_url,
    )

