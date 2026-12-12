"""Analysis, explainability, recruitment intelligence, and dashboard response schemas."""

from datetime import datetime
from enum import Enum
from typing import Any, Dict, List, Literal, Optional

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


# -------- Recruitment Intelligence Modules (Modules 1-6) --------


class DataSourceRecord(BaseModel):
    """Provenance record for every internal benchmark or external verification source."""

    model_config = ConfigDict(extra="forbid")

    source_name: str
    source_url: Optional[str] = None
    retrieved_at: datetime
    verification_status: Literal[
        "verified",
        "consistent",
        "inconsistent",
        "unverified",
        "unavailable",
        "requires_credentials",
        "curated_dataset",
        "corroborated",
    ]
    freshness: str
    notes: Optional[str] = None


class SalaryBenchmarkRange(BaseModel):
    """Comparable market benchmark details with full source provenance."""

    model_config = ConfigDict(extra="forbid")

    currency: str
    period: str
    min_expected: float
    median_expected: float
    max_expected: float
    upper_plausible: float
    geography: str
    role_matched: str
    experience_tier: str
    sample_size: Optional[int] = None
    collection_date: str
    source_name: str
    source_url: Optional[str] = None
    methodology: Optional[str] = None
    display_period_min: Optional[float] = None
    display_period_max: Optional[float] = None
    display_period_unit: Optional[str] = None


class WorkingHoursCompensation(BaseModel):
    """Hours-normalized compensation estimates."""

    model_config = ConfigDict(extra="forbid")

    stated_hours_per_week: Optional[float] = None
    assumed_hours_per_week: Optional[float] = None
    hours_source: str
    is_hours_assumed: bool = False
    hours_assumption_note: Optional[str] = None
    effective_hourly_min: Optional[float] = None
    effective_hourly_max: Optional[float] = None
    annualized_min: Optional[float] = None
    annualized_max: Optional[float] = None
    fte_annualized_min: Optional[float] = None
    fte_annualized_max: Optional[float] = None
    currency: Optional[str] = None


SalaryComparisonLabel = Literal[
    "Within Expected Range",
    "Above Typical Range",
    "Unusually High",
    "Below Typical Range",
    "Insufficient Benchmark Data",
]

SimpleSalaryAssessmentLabel = Literal[
    "Within expected range",
    "Above expected range",
    "Below expected range",
    "Insufficient market data",
]


class SalaryRealityResult(BaseModel):
    """Module 1 output: salary parsing, market benchmark comparison, and anomaly notes."""

    model_config = ConfigDict(extra="forbid")

    status: SalaryComparisonLabel
    simple_assessment: SimpleSalaryAssessmentLabel = "Insufficient market data"
    certainty: Literal["high", "moderate", "low"] = "moderate"
    short_explanation: Optional[str] = None
    warning_signals: List[str] = Field(default_factory=list)
    methodology: Optional[str] = None
    advertised_salary_raw: Optional[str] = None
    parsed_currency: Optional[str] = None
    parsed_period: Optional[str] = None
    parsed_amount_min: Optional[float] = None
    parsed_amount_max: Optional[float] = None
    benchmark: Optional[SalaryBenchmarkRange] = None
    working_hours_compensation: Optional[WorkingHoursCompensation] = None
    anomaly_indicators: List[str] = Field(default_factory=list)
    missing_inputs: List[str] = Field(default_factory=list)
    extracted_context: Dict[str, Any] = Field(default_factory=dict)
    explanation: str
    sources: List[DataSourceRecord] = Field(default_factory=list)


TrustEntityType = Literal[
    "company",
    "company_website",
    "website_domain",
    "recruiter",
    "recruiter_email",
    "phone_number",
    "job_posting",
    "public_professional_profile",
    "company_registration_record",
    "public_fraud_report",
]

TrustVerificationState = Literal[
    "verified",
    "consistent",
    "inconsistent",
    "unverified",
    "suspicious",
]


class TrustGraphNode(BaseModel):
    """Entity node inside the Recruitment Trust Graph."""

    model_config = ConfigDict(extra="forbid")

    id: str
    entity_type: TrustEntityType
    label: str
    value: Optional[str] = None
    status: TrustVerificationState
    evidence: str
    source_name: str
    source_url: Optional[str] = None
    retrieved_at: Optional[datetime] = None


class TrustGraphEdge(BaseModel):
    """Relationship edge connecting two nodes in the Recruitment Trust Graph."""

    model_config = ConfigDict(extra="forbid")

    id: str
    source: str
    target: str
    relationship: str
    label: str
    status: TrustVerificationState
    evidence: str
    source_name: str


RecruiterCheckStatus = Literal[
    "Verified",
    "Consistent",
    "Unverified",
    "Suspicious",
    "Not checked",
]


class RecruiterVerificationItem(BaseModel):
    """Plain-language recruiter identity / domain / contact check for job seekers."""

    model_config = ConfigDict(extra="forbid")

    key: Literal[
        "company_identity",
        "recruiter_email",
        "company_website",
        "contact_consistency",
    ]
    label: str
    value: Optional[str] = None
    status: RecruiterCheckStatus
    explanation: str
    source_name: Optional[str] = None
    verified_at: Optional[datetime] = None


class RecruitmentTrustGraphResult(BaseModel):
    """Module 2 output: entity relationship graph and verification checks."""

    model_config = ConfigDict(extra="forbid")

    summary: str
    nodes: List[TrustGraphNode] = Field(default_factory=list)
    edges: List[TrustGraphEdge] = Field(default_factory=list)
    verified_count: int = 0
    consistent_count: int = 0
    inconsistent_count: int = 0
    unverified_count: int = 0
    suspicious_count: int = 0
    verification_checks: List[DataSourceRecord] = Field(default_factory=list)
    verification_items: List[RecruiterVerificationItem] = Field(default_factory=list)


EvidenceSeverity = Literal[
    "Informational",
    "Low",
    "Medium",
    "High",
    "Critical",
]

EvidenceSignalType = Literal[
    "direct_evidence",
    "suspicious_indicator",
    "unverified_information",
    "missing_information",
]


class EvidenceItem(BaseModel):
    """Structured explainable finding from Module 3 Scam Evidence Breakdown."""

    model_config = ConfigDict(extra="forbid")

    id: str
    incident_key: Optional[str] = None
    category: str
    title: str
    matched_phrase: str
    source_field: str
    source_summary: Optional[str] = None
    applicant_reported: bool = False
    explanation: str
    severity: EvidenceSeverity
    detection_source: str
    evidence_confidence: str
    verification_status: str
    signal_type: EvidenceSignalType
    recommended_action: str


class ScamEvidenceBreakdownResult(BaseModel):
    """Module 3 output: categorized recruitment scam evidence and verification distinctions."""

    model_config = ConfigDict(extra="forbid")

    summary: str
    direct_evidence_count: int = 0
    suspicious_indicator_count: int = 0
    unverified_info_count: int = 0
    missing_info_count: int = 0
    categories_triggered: List[str] = Field(default_factory=list)
    items: List[EvidenceItem] = Field(default_factory=list)


class RecommendedActionPlan(BaseModel):
    """Module 4 Section E output: actionable safety guidance."""

    model_config = ConfigDict(extra="forbid")

    proceed_stance: Literal[
        "proceed_standard_caution",
        "proceed_cautiously",
        "high_caution_avoid_payment_and_pii",
    ]
    headline: str
    verify_items: List[str] = Field(default_factory=list)
    do_not_share: List[str] = Field(default_factory=list)
    payment_guidance: str
    employer_verification_steps: List[str] = Field(default_factory=list)


OverallAssessmentTier = Literal[
    "Low concern",
    "Moderate concern",
    "High concern",
    "Insufficient information",
]


class ModelAssessmentSummary(BaseModel):
    """Explicit separation between trained ML output and heuristic/evidence components."""

    model_config = ConfigDict(extra="forbid")

    classification: PredictionLabel
    assessment_tier: OverallAssessmentTier = "Low concern"
    is_insufficient_evidence: bool = False
    uncertainty_note: Optional[str] = None
    model_name: str
    model_status: str
    is_demo_fallback: bool
    raw_ml_score: Optional[float] = None
    heuristic_risk_score: int = Field(..., ge=0, le=100)
    composite_risk_score: int = Field(..., ge=0, le=100)
    risk_score_meaningful: bool
    attribution_note: str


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

    # Extended Recruitment Intelligence outputs (optional defaults keep legacy docs valid)
    model_assessment: Optional[ModelAssessmentSummary] = None
    salary_reality: Optional[SalaryRealityResult] = None
    trust_graph: Optional[RecruitmentTrustGraphResult] = None
    scam_evidence: Optional[ScamEvidenceBreakdownResult] = None
    recommended_actions: Optional[RecommendedActionPlan] = None
    data_sources: List[DataSourceRecord] = Field(default_factory=list)
    owner_user_id: Optional[str] = None
    parent_analysis_id: Optional[str] = None
    submitted_input: Optional[Dict[str, Any]] = None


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
    owner_user_id: Optional[str] = None
    parent_analysis_id: Optional[str] = None
    submitted_input: Optional[Dict[str, Any]] = None


class DashboardHistoryResponse(BaseModel):
    """Paginated list of stored job analyses."""

    model_config = ConfigDict(extra="forbid")

    total: int = Field(..., ge=0)
    limit: int = Field(..., ge=1)
    offset: int = Field(..., ge=0)
    storage_mode: str
    items: List[DashboardHistoryItem] = Field(default_factory=list)
