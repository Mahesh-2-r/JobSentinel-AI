"""MongoDB collection constants and document schemas."""

from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.analysis import PredictionLabel, RiskLevel

COLLECTION_JOB_ANALYSES = "job_analyses"
COLLECTION_ANALYSIS_HISTORY = "analysis_history"
COLLECTION_USER_REPORTS = "user_reports"
COLLECTION_JOB_DRAFTS = "job_drafts"


class JobAnalysisDocument(BaseModel):
    """Document schema for the `job_analyses` MongoDB collection."""

    model_config = ConfigDict(extra="ignore")

    analysis_id: str
    created_at: datetime
    job_title: str
    company_name: Optional[str] = None
    prediction: PredictionLabel
    fraud_risk_score: int = Field(..., ge=0, le=100)
    risk_level: RiskLevel
    suspicious_indicators: List[Dict[str, Any]] = Field(default_factory=list)
    verification_boundary_note: str
    explanation: str
    explainability: Dict[str, Any]
    recommendations: List[str] = Field(default_factory=list)
    model_name: str
    model_status: str
    model_info: Dict[str, Any]
    input_summary: Dict[str, Any] = Field(default_factory=dict)
    model_assessment: Optional[Dict[str, Any]] = None
    salary_reality: Optional[Dict[str, Any]] = None
    trust_graph: Optional[Dict[str, Any]] = None
    scam_evidence: Optional[Dict[str, Any]] = None
    recommended_actions: Optional[Dict[str, Any]] = None
    data_sources: List[Dict[str, Any]] = Field(default_factory=list)
    owner_user_id: Optional[str] = None
    parent_analysis_id: Optional[str] = None
    submitted_input: Optional[Dict[str, Any]] = None


class AnalysisHistoryDocument(BaseModel):
    """Lightweight summary document schema for `analysis_history` collection."""

    model_config = ConfigDict(extra="ignore")

    analysis_id: str
    created_at: datetime
    job_title: str
    company_name: Optional[str] = None
    prediction: PredictionLabel
    fraud_risk_score: int = Field(..., ge=0, le=100)
    risk_level: RiskLevel
    indicator_count: int = Field(..., ge=0)
    indicator_categories: List[str] = Field(default_factory=list)
    model_name: str
    model_status: str
    owner_user_id: Optional[str] = None
    parent_analysis_id: Optional[str] = None
    submitted_input: Optional[Dict[str, Any]] = None


class UserReportDocument(BaseModel):
    """Document schema for the `user_reports` MongoDB collection."""

    model_config = ConfigDict(extra="ignore")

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
