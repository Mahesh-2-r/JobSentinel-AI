"""Pydantic schemas for the Salary Reality Check compensation verification engine."""

from datetime import datetime
from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

CurrencyCode = Literal["INR", "USD", "EUR", "GBP"]
PaymentFrequency = Literal[
    "monthly",
    "annually",
    "hourly",
    "weekly",
    "total_internship",
]
ExperienceLevel = Literal[
    "internship",
    "fresher",
    "0-2 years",
    "2-5 years",
    "5+ years",
]
WorkArrangement = Literal["remote", "hybrid", "on-site"]
EmploymentType = Literal["Internship", "Full-time", "Part-time", "Contract"]
SalaryStatusLabel = Literal[
    "Realistic",
    "Above Typical Market Range",
    "Unusually High",
    "Suspiciously Low",
    "Potentially Misleading",
    "Insufficient Data",
]
RealityTierLabel = Literal[
    "Within Expected Market Range",
    "Reasonably Plausible",
    "Unusual Compensation",
    "Highly Unusual",
    "Extremely Unusual",
    "Insufficient Information",
]


class SalaryAnalysisRequest(BaseModel):
    """Input payload for evaluating whether an advertised salary or stipend is plausible."""

    model_config = ConfigDict(extra="ignore", str_strip_whitespace=True)

    job_title: str = Field(..., min_length=2, max_length=200)
    advertised_amount: Optional[float] = Field(default=None, ge=0.0)
    advertised_max_amount: Optional[float] = Field(default=None, ge=0.0)
    currency: CurrencyCode = "INR"
    payment_frequency: PaymentFrequency = "monthly"
    internship_duration_months: Optional[int] = Field(default=None, ge=1, le=24)
    experience_level: ExperienceLevel = "internship"
    work_arrangement: WorkArrangement = "remote"
    city: Optional[str] = Field(default=None, max_length=120)
    state: Optional[str] = Field(default=None, max_length=120)
    country: str = Field(default="India", max_length=120)
    required_skills: List[str] = Field(default_factory=list)
    employment_type: EmploymentType = "Internship"
    company_name: Optional[str] = Field(default=None, max_length=200)
    company_website: Optional[str] = Field(default=None, max_length=500)
    job_description: Optional[str] = Field(default=None, max_length=30000)
    source_analysis_id: Optional[str] = Field(default=None, max_length=80)


class SalaryExtractRequest(BaseModel):
    """Extract structured compensation verification inputs from a job posting."""

    model_config = ConfigDict(extra="ignore", str_strip_whitespace=True)

    job_title: str = Field(default="", max_length=200)
    company_name: Optional[str] = Field(default=None, max_length=200)
    company_website: Optional[str] = Field(default=None, max_length=500)
    job_description: str = Field(default="", max_length=30000)
    salary_text: Optional[str] = Field(default=None, max_length=200)
    location: Optional[str] = Field(default=None, max_length=200)
    employment_type: Optional[str] = Field(default=None, max_length=100)
    experience_required: Optional[str] = Field(default=None, max_length=150)


class SalaryExtractionResponse(BaseModel):
    """Prefill-ready compensation form inputs extracted from a job posting."""

    job_title: str
    advertised_amount: Optional[float] = None
    advertised_max_amount: Optional[float] = None
    currency: CurrencyCode = "INR"
    payment_frequency: PaymentFrequency = "monthly"
    internship_duration_months: Optional[int] = None
    experience_level: ExperienceLevel = "internship"
    work_arrangement: WorkArrangement = "remote"
    city: Optional[str] = None
    state: Optional[str] = None
    country: str = "India"
    required_skills: List[str] = Field(default_factory=list)
    employment_type: EmploymentType = "Internship"
    company_name: Optional[str] = None
    company_website: Optional[str] = None
    extraction_notes: List[str] = Field(default_factory=list)


class NormalizedCompensation(BaseModel):
    """Normalized compensation amounts expressed across common billing periods."""

    currency: CurrencyCode
    original_amount: Optional[float] = None
    original_max_amount: Optional[float] = None
    original_frequency: PaymentFrequency
    monthly_amount: Optional[float] = None
    annual_amount: Optional[float] = None
    monthly_inr_equivalent: Optional[float] = None
    display_advertised: str
    display_monthly: str
    display_annual: str


class BenchmarkOverview(BaseModel):
    """Matched market benchmark statistics and source provenance."""

    available: bool
    role_category: str
    matched_role_label: str
    lower_range: Optional[float] = None
    median: Optional[float] = None
    upper_range: Optional[float] = None
    advertised_compared: Optional[float] = None
    difference_amount: Optional[float] = None
    difference_percent: Optional[float] = None
    unit_label: str = "per month"
    currency: CurrencyCode = "INR"
    location_scope: str
    location_multiplier: float = 1.0
    skill_adjustment_percent: float = 0.0
    source_name: str
    updated_date: str
    methodology: str
    is_illustrative_estimate: bool = True
    missing_factors: List[str] = Field(default_factory=list)


class ComparableRoleItem(BaseModel):
    role_label: str
    lower_range: float
    median: float
    upper_range: float
    is_current: bool = False


class CityComparisonItem(BaseModel):
    city: str
    lower_range: float
    median: float
    upper_range: float
    multiplier: float
    is_selected: bool = False


class ExperienceComparisonItem(BaseModel):
    experience_level: str
    lower_range: float
    median: float
    upper_range: float
    is_selected: bool = False


class SalaryComparisons(BaseModel):
    comparable_roles: List[ComparableRoleItem] = Field(default_factory=list)
    city_comparisons: List[CityComparisonItem] = Field(default_factory=list)
    experience_comparisons: List[ExperienceComparisonItem] = Field(default_factory=list)


class CompensationRedFlag(BaseModel):
    code: str
    title: str
    severity: Literal["Low", "Medium", "High"]
    explanation: str
    evidence: str
    recommended_action: str


class CompanyContextInfo(BaseModel):
    company_name: Optional[str] = None
    website_provided: Optional[str] = None
    official_careers_hint: Optional[str] = None
    verification_status: Literal[
        "Not Provided",
        "Domain Provided (Unverified Externally)",
        "Company Name Only (No Website Verified)",
        "Generic / Confidential Alias",
    ]
    supporting_evidence_note: str
    unknown_or_conflicting: List[str] = Field(default_factory=list)


class SalaryScoreBreakdown(BaseModel):
    market_proximity_points: int = 0
    market_proximity_max: int = 55
    role_experience_points: int = 0
    role_experience_max: int = 20
    location_alignment_points: int = 0
    location_alignment_max: int = 15
    clarity_duration_points: int = 0
    clarity_duration_max: int = 10


class SalaryAnalysisResponse(BaseModel):
    """Complete structured Salary Reality Check assessment."""

    salary_analysis_id: str
    created_at: datetime
    request_echo: Dict[str, Any]
    status_label: SalaryStatusLabel
    reality_score: Optional[int] = Field(default=None, ge=0, le=100)
    reality_tier: RealityTierLabel
    benchmark_confidence: int = Field(..., ge=0, le=100)
    confidence_label: Literal["High", "Moderate", "Low", "Insufficient"]
    is_demo_benchmark: bool = True
    does_not_prove_fraud_alone: bool = True
    score_breakdown: SalaryScoreBreakdown
    normalized: NormalizedCompensation
    benchmark: BenchmarkOverview
    comparisons: SalaryComparisons
    red_flags: List[CompensationRedFlag] = Field(default_factory=list)
    company_context: CompanyContextInfo
    explanation: str
    verification_checklist: List[str] = Field(default_factory=list)
    verification_questions: List[str] = Field(default_factory=list)
    source_analysis_id: Optional[str] = None


class CompensationPlausibilitySummary(BaseModel):
    """Lightweight salary plausibility attachment embedded inside JobAnalysisResponse."""

    model_config = ConfigDict(extra="ignore")

    evaluated: bool
    status_label: SalaryStatusLabel
    reality_score: Optional[int] = None
    reality_tier: RealityTierLabel
    benchmark_confidence: int = 0
    is_demo_benchmark: bool = True
    advertised_display: Optional[str] = None
    benchmark_median_display: Optional[str] = None
    benchmark_range_display: Optional[str] = None
    difference_percent: Optional[float] = None
    matched_role_label: Optional[str] = None
    summary: str
    red_flag_count: int = 0
    extracted_inputs: Optional[SalaryExtractionResponse] = None
