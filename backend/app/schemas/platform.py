"""Schemas for workspace features, authentication, and admin operations."""

from datetime import datetime
from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


class UserPublicProfile(BaseModel):
    """Publicly safe user profile representation (never exposes password hash)."""

    model_config = ConfigDict(extra="ignore")

    id: str
    full_name: str
    email: str
    role: Literal["job_seeker", "admin"]
    role_tier: Literal["super_admin", "admin", "moderator", "user"] = "user"
    status: Literal["active", "suspended", "pending"] = "active"
    institution: Optional[str] = None
    headline: Optional[str] = None
    phone: Optional[str] = None
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    joined_at: datetime
    scans_count: int = 0


class AuthLoginRequest(BaseModel):
    """Credential payload for authenticating against backend accounts."""

    email: str = Field(..., min_length=3, max_length=254)
    password: str = Field(..., min_length=1, max_length=256)
    expected_role: Optional[Literal["job_seeker", "admin"]] = None


class AuthRegisterRequest(BaseModel):
    """Registration payload for public job seeker signup."""

    full_name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=3, max_length=254)
    password: str = Field(..., min_length=6, max_length=256)
    institution: Optional[str] = Field(default=None, max_length=160)


class AuthResponse(BaseModel):
    """Authenticated session response."""

    user: UserPublicProfile
    storage_mode: str = "in_memory"


class ProfileUpdateRequest(BaseModel):
    """Editable fields on a user profile."""

    user_id: str = Field(..., min_length=2, max_length=80)
    full_name: str = Field(..., min_length=2, max_length=120)
    institution: Optional[str] = Field(default=None, max_length=160)
    headline: Optional[str] = Field(default=None, max_length=160)
    phone: Optional[str] = Field(default=None, max_length=40)
    bio: Optional[str] = Field(default=None, max_length=600)


class PasswordChangeRequest(BaseModel):
    """Password change request requiring current password check."""

    user_id: str = Field(..., min_length=2, max_length=80)
    current_password: str = Field(..., min_length=1, max_length=256)
    new_password: str = Field(..., min_length=6, max_length=256)


class SavedJobActionResponse(BaseModel):
    """Result after bookmarking or removing a saved analysis."""

    user_id: str
    analysis_id: str
    saved: bool
    saved_ids: List[str]


class SavedJobsListResponse(BaseModel):
    """Saved analysis IDs paired with stored analysis summaries."""

    user_id: str
    saved_ids: List[str]
    items: List[Dict[str, Any]]
    storage_mode: str = "in_memory"


class SafetyChecklistUpdateRequest(BaseModel):
    """Persist completed checklist items for safety guidelines."""

    user_id: str = Field(..., min_length=2, max_length=80)
    completed_ids: List[str] = Field(default_factory=list)


class WorkspaceSettingsSchema(BaseModel):
    """Job seeker portal preferences."""

    user_id: str
    email_alerts: bool = True
    high_risk_auto_save: bool = True
    default_min_risk_filter: Literal["all", "Low", "Medium", "High"] = "all"
    compact_tables: bool = False
    updated_at: Optional[datetime] = None


class WorkspaceSettingsUpdateRequest(BaseModel):
    """Partial/full update to job seeker workspace settings."""

    user_id: str = Field(..., min_length=2, max_length=80)
    email_alerts: bool = True
    high_risk_auto_save: bool = True
    default_min_risk_filter: Literal["all", "Low", "Medium", "High"] = "all"
    compact_tables: bool = False


class AdminUserUpdateRequest(BaseModel):
    """Administrative status/profile update for a user account."""

    status: Optional[Literal["active", "suspended"]] = None
    institution: Optional[str] = Field(default=None, max_length=160)
    role_tier: Optional[Literal["super_admin", "admin", "moderator", "user"]] = None


class AdminUsersListResponse(BaseModel):
    """Directory of platform accounts and counts."""

    total: int
    active_count: int
    suspended_count: int
    job_seeker_count: int
    admin_count: int
    users: List[UserPublicProfile]
    storage_mode: str = "in_memory"


class DatasetRecordSchema(BaseModel):
    """Registered or uploaded training/reference dataset metadata."""

    id: str
    name: str
    source: str
    description: str
    row_count: int = 0
    fraudulent_count: int = 0
    genuine_count: int = 0
    columns: List[str] = Field(default_factory=list)
    is_builtin: bool = False
    created_at: datetime


class DatasetCreateRequest(BaseModel):
    """Create dataset entry via metadata or raw CSV/JSON payload."""

    name: str = Field(..., min_length=2, max_length=140)
    source: str = Field(default="Custom Upload", min_length=2, max_length=120)
    description: str = Field(default="", max_length=500)
    format: Literal["csv", "json", "metadata"] = "csv"
    content: Optional[str] = Field(default=None, max_length=500_000)


class DatasetListResponse(BaseModel):
    """List of datasets and canonical feature schema."""

    total: int
    datasets: List[DatasetRecordSchema]
    canonical_columns: Dict[str, str]
    storage_mode: str = "in_memory"


class AdminSettingsSchema(BaseModel):
    """Platform-wide security and scoring configuration."""

    high_risk_threshold: int = Field(default=65, ge=40, le=95)
    medium_risk_threshold: int = Field(default=30, ge=10, le=64)
    fraud_prediction_threshold: int = Field(default=45, ge=10, le=90)
    allow_public_registration: bool = True
    ml_enable_shap: bool = True
    updated_at: Optional[datetime] = None


class AdminSettingsUpdateRequest(BaseModel):
    """Update platform-wide thresholds and security flags."""

    high_risk_threshold: int = Field(default=65, ge=40, le=95)
    medium_risk_threshold: int = Field(default=30, ge=10, le=64)
    fraud_prediction_threshold: int = Field(default=45, ge=10, le=90)
    allow_public_registration: bool = True
    ml_enable_shap: bool = True


class AdminModelTelemetryResponse(BaseModel):
    """Runtime ML model artifact and scoring distribution telemetry."""

    model_name: str
    model_status: str
    is_demo_fallback: bool
    supports_predict_proba: bool
    load_error: Optional[str] = None
    loaded_at: Optional[datetime] = None
    expected_features: List[str] = Field(default_factory=list)
    canonical_features: List[str] = Field(default_factory=list)
    storage_mode: str = "in_memory"
    total_analyses: int = 0
    average_risk_score: Optional[float] = None
    fraud_prediction_threshold: int = 45
    ml_enable_shap: bool = True
    score_buckets: List[Dict[str, Any]] = Field(default_factory=list)
    top_indicator_categories: List[Dict[str, Any]] = Field(default_factory=list)


# -------- Saved Job Drafts (User-Owned Incomplete Submissions) --------


class JobDraftPayload(BaseModel):
    """Non-sensitive job submission fields persisted inside a user's saved draft."""

    model_config = ConfigDict(extra="ignore")

    submission_mode: Literal["paste", "url"] = "paste"
    job_title: str = Field(default="", max_length=200)
    company_name: str = Field(default="", max_length=200)
    job_description: str = Field(default="", max_length=30000)
    job_url: str = Field(default="", max_length=2048)
    location: str = Field(default="", max_length=200)
    employment_type: str = Field(default="", max_length=100)
    salary_offered: str = Field(default="", max_length=150)
    salary_period: str = Field(default="", max_length=30)
    working_hours_per_week: Optional[float] = Field(default=None, ge=1.0, le=120.0)
    recruiter_name: str = Field(default="", max_length=150)
    recruiter_email: str = Field(default="", max_length=254)
    recruiter_phone: str = Field(default="", max_length=40)
    company_website: str = Field(default="", max_length=2048)
    industry: str = Field(default="", max_length=120)
    work_mode: str = Field(default="", max_length=40)
    experience_required: str = Field(default="", max_length=150)
    required_skills: str = Field(default="", max_length=600)
    education_required: str = Field(default="", max_length=150)
    asked_for_fee: str = Field(default="unknown", max_length=30)
    identity_docs_requested: str = Field(default="unknown", max_length=30)
    communication_channel: str = Field(default="", max_length=80)
    interview_conducted: str = Field(default="unknown", max_length=40)
    guaranteed_employment: str = Field(default="unknown", max_length=30)
    extracted_fields: List[str] = Field(default_factory=list)
    source_analysis_id: Optional[str] = Field(default=None, max_length=64)


class JobDraftUpsertRequest(JobDraftPayload):
    """Create or update request for a user-owned job draft."""

    user_id: Optional[str] = Field(default=None, min_length=2, max_length=80)


class JobDraftSchema(JobDraftPayload):
    """Persisted user-owned job submission draft."""

    draft_id: str
    user_id: str
    created_at: datetime
    updated_at: datetime


class JobDraftListResponse(BaseModel):
    """List of saved drafts owned by the authenticated user."""

    user_id: str
    total: int
    drafts: List[JobDraftSchema] = Field(default_factory=list)
    storage_mode: str = "in_memory"
