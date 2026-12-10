"""Analysis, explainability, and dashboard response schemas."""

from datetime import datetime
from enum import Enum
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, ConfigDict, Field


class PredictionLabel(str, Enum):
    """High-level classification output for a job posting."""

    GENUINE = "Genuine"
    POTENTIALLY_FRAUDULENT = "Potentially Fraudulent"


class RiskLevel(str, Enum):
    """Categorical risk tier derived from the fraud risk score."""

    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"


class RiskSeverity(str, Enum):
    """Severity of an individual suspicious indicator."""

    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


class SuspiciousIndicator(BaseModel):
    """A single detected warning sign or anomaly in a job posting."""

    model_config = ConfigDict(extra="forbid")

    code: str = Field(..., description="Machine-readable indicator identifier.")
    category: str = Field(..., description="Risk category name.")
    severity: RiskSeverity = Field(..., description="Indicator severity tier.")
    title: str = Field(..., description="Short human-readable summary of the warning sign.")
    description: str = Field(
        ..., description="Clear explanation of why this pattern may indicate recruitment fraud."
    )
    evidence: Optional[str] = Field(
        default=None,
        description="Observed field value or text excerpt that triggered this indicator.",
    )
    is_verified_fact: bool = Field(
        default=False,
        description=(
            "Indicates whether this item is an independently verified external fact (false for "
            "pattern/heuristic warning signs)."
        ),
    )
    score_impact: float = Field(
        ..., ge=0.0, le=100.0, description="Contribution of this indicator to the risk score."
    )


class ExplainabilityFeature(BaseModel):
    """Single feature attribution entry for ML explainability or rule breakdown."""

    model_config = ConfigDict(extra="forbid")

    feature: str = Field(..., description="Feature or rule identifier.")
    value: Optional[Any] = Field(default=None, description="Observed input value.")
    impact: Optional[float] = Field(
        default=None,
        description="Numeric attribution magnitude (e.g., SHAP value or rule points).",
    )
    direction: Optional[str] = Field(
        default=None,
        description="Effect direction: 'increases_risk', 'decreases_risk', or 'neutral'.",
    )
    description: str = Field(..., description="Plain-language explanation of the feature effect.")


class ExplainabilityResult(BaseModel):
    """Structured explainability section supporting SHAP and honest fallbacks."""

    model_config = ConfigDict(extra="forbid")

    method: str = Field(
        ...,
        description=(
            "Attribution method used: 'shap', 'model_feature_importance', "
            "'heuristic_rule_attribution', or 'unavailable'."
        ),
    )
    available: bool = Field(
        ..., description="Whether feature-level explanations were produced."
    )
    summary: str = Field(..., description="Human-readable explainability summary.")
    top_features: List[ExplainabilityFeature] = Field(default_factory=list)
    note: Optional[str] = Field(
        default=None,
        description="Methodological boundary note (e.g., SHAP unavailability or demo mode).",
    )


class ModelStatusInfo(BaseModel):
    """Metadata describing the active ML model or demo fallback state."""

    model_config = ConfigDict(extra="forbid")

    model_name: str
    model_status: str = Field(
        ..., description="One of 'loaded', 'demo_fallback', or 'error_fallback'."
    )
    is_demo_fallback: bool
    raw_model_score: Optional[float] = Field(
        default=None,
        ge=0.0,
        le=1.0,
        description=(
            "Uncalibrated raw score emitted by the loaded ML model (None in demo fallback)."
        ),
    )
    score_calibration_note: str


class JobAnalysisResponse(BaseModel):
    """Complete structured output returned by job analysis endpoints."""

    model_config = ConfigDict(extra="forbid")

    analysis_id: str = Field(..., description="Unique identifier for this analysis record.")
    created_at: datetime = Field(..., description="UTC timestamp of analysis creation.")
    job_title: str
    company_name: Optional[str] = None
    prediction: PredictionLabel
    fraud_risk_score: int = Field(
        ...,
        ge=0,
        le=100,
        description="Composite heuristic/uncalibrated risk index on a 0-100 scale.",
    )
    risk_level: RiskLevel
    suspicious_indicators: List[SuspiciousIndicator] = Field(default_factory=list)
    verification_boundary_note: str = Field(
        ...,
        description=(
            "Clarifies that detected indicators are risk signals and not independently verified "
            "facts about company legitimacy."
        ),
    )
    explanation: str = Field(..., description="Human-readable overall assessment explanation.")
    explainability: ExplainabilityResult
    recommendations: List[str] = Field(default_factory=list)
    model_name: str
    model_status: str
    model_info: ModelStatusInfo
    storage_mode: str = Field(..., description="'mongodb' or 'in_memory'.")


class DashboardStatsResponse(BaseModel):
    """Aggregated analytics derived strictly from persisted analysis and report records."""

    model_config = ConfigDict(extra="forbid")

    total_analyses: int = Field(..., ge=0)
    fraudulent_count: int = Field(..., ge=0)
    genuine_count: int = Field(..., ge=0)
    risk_level_distribution: Dict[str, int]
    average_risk_score: Optional[float] = Field(
        default=None,
        description="Mean fraud_risk_score across stored analyses, or null if none exist.",
    )
    top_indicator_categories: List[Dict[str, Any]] = Field(default_factory=list)
    total_reports: int = Field(..., ge=0)
    storage_mode: str
    data_note: str


class DashboardHistoryItem(BaseModel):
    """Summary entry for a stored job analysis in dashboard history."""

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


class DashboardHistoryResponse(BaseModel):
    """Paginated list of stored job analyses."""

    model_config = ConfigDict(extra="forbid")

    total: int = Field(..., ge=0)
    limit: int = Field(..., ge=1)
    offset: int = Field(..., ge=0)
    storage_mode: str
    items: List[DashboardHistoryItem] = Field(default_factory=list)

