"""Schemas for the ScamShield AI / JobSentinel Admin Intelligence Command Center."""

from datetime import datetime
from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

DataAttribution = Literal["live", "demo_seed"]

CaseStatus = Literal[
    "New",
    "Under investigation",
    "Awaiting evidence",
    "Confirmed fraudulent",
    "Confirmed legitimate",
    "Inconclusive",
    "Closed",
]
CaseSeverity = Literal["Critical", "High", "Medium", "Low"]


class ThreatPulseEventSchema(BaseModel):
    model_config = ConfigDict(extra="ignore")

    event_id: str
    title: str
    summary: str
    category: str
    severity: CaseSeverity
    timestamp: datetime
    source_type: Literal["analysis", "report", "case", "recruiter", "security"]
    reference_id: Optional[str] = None
    reviewed: bool = False
    data_origin: DataAttribution = "live"


class ThreatPulseResponse(BaseModel):
    events: List[ThreatPulseEventSchema]
    live_count: int
    demo_count: int
    note: str


class CaseNoteSchema(BaseModel):
    note_id: str
    author: str
    content: str
    created_at: datetime


class CaseEvidenceSchema(BaseModel):
    evidence_id: str
    label: str
    source: str
    details: str
    added_by: str
    added_at: datetime


class CaseTimelineEventSchema(BaseModel):
    timestamp: datetime
    actor: str
    action: str
    details: str


class InvestigationCaseSchema(BaseModel):
    model_config = ConfigDict(extra="ignore")

    case_id: str
    analysis_id: Optional[str] = None
    job_title: str
    company_name: str
    recruiter_name: Optional[str] = None
    recruiter_email: Optional[str] = None
    report_source: str
    risk_score: int = Field(default=0, ge=0, le=100)
    ai_findings: List[str] = Field(default_factory=list)
    severity: CaseSeverity = "Medium"
    status: CaseStatus = "New"
    assigned_investigator: str = "Unassigned"
    final_decision: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    notes: List[CaseNoteSchema] = Field(default_factory=list)
    evidence: List[CaseEvidenceSchema] = Field(default_factory=list)
    timeline: List[CaseTimelineEventSchema] = Field(default_factory=list)
    data_origin: DataAttribution = "demo_seed"


class CaseCreateRequest(BaseModel):
    analysis_id: Optional[str] = Field(default=None, max_length=80)
    job_title: str = Field(..., min_length=2, max_length=200)
    company_name: str = Field(..., min_length=2, max_length=200)
    recruiter_name: Optional[str] = Field(default=None, max_length=150)
    recruiter_email: Optional[str] = Field(default=None, max_length=254)
    report_source: str = Field(default="Admin Triage", max_length=120)
    risk_score: int = Field(default=50, ge=0, le=100)
    severity: CaseSeverity = "Medium"
    assigned_investigator: str = Field(default="Security Operations Lead", max_length=120)
    initial_note: Optional[str] = Field(default=None, max_length=1500)


class CaseUpdateRequest(BaseModel):
    status: Optional[CaseStatus] = None
    severity: Optional[CaseSeverity] = None
    assigned_investigator: Optional[str] = Field(default=None, max_length=120)
    final_decision: Optional[str] = Field(default=None, max_length=500)


class CaseNoteCreateRequest(BaseModel):
    content: str = Field(..., min_length=2, max_length=1500)


class CaseEvidenceCreateRequest(BaseModel):
    label: str = Field(..., min_length=2, max_length=160)
    source: str = Field(..., min_length=2, max_length=160)
    details: str = Field(..., min_length=3, max_length=2000)


class NetworkNodeSchema(BaseModel):
    id: str
    node_type: Literal[
        "job_posting",
        "recruiter_email",
        "company_name",
        "website_domain",
        "application_link",
        "payment_indicator",
    ]
    label: str
    sublabel: Optional[str] = None
    risk_level: Literal["High", "Medium", "Low"] = "Medium"
    reference_id: Optional[str] = None
    details: Dict[str, Any] = Field(default_factory=dict)
    data_origin: DataAttribution = "live"


class NetworkEdgeSchema(BaseModel):
    id: str
    source: str
    target: str
    relationship_type: str
    verification_status: Literal["confirmed", "suspected", "unverified"] = "unverified"
    notes: str = ""
    updated_at: datetime


class NetworkEdgeUpdateRequest(BaseModel):
    verification_status: Literal["confirmed", "suspected", "unverified"]
    notes: Optional[str] = Field(default=None, max_length=600)


class ScamNetworkResponse(BaseModel):
    nodes: List[NetworkNodeSchema]
    edges: List[NetworkEdgeSchema]
    disclaimer: str


class DnaMatchSchema(BaseModel):
    pair_id: str
    source_id: str
    source_title: str
    target_id: str
    target_title: str
    similarity_score: float = Field(..., ge=0.0, le=100.0)
    matching_characteristics: List[str]
    supporting_evidence: List[str]
    related_case_id: Optional[str] = None
    disclaimer: str
    data_origin: DataAttribution = "live"


class DnaComparisonRequest(BaseModel):
    item_ids: List[str] = Field(..., min_length=2, max_length=4)


class DnaComparisonItemSchema(BaseModel):
    id: str
    title: str
    company: str
    recruiter_email: Optional[str] = None
    salary: Optional[str] = None
    risk_score: int
    signals: List[str]
    description_excerpt: str


class DnaComparisonResponse(BaseModel):
    items: List[DnaComparisonItemSchema]
    pairwise_similarity: List[DnaMatchSchema]
    shared_phrases: List[str]
    disclaimer: str


RecruiterVerificationStatus = Literal[
    "Verified with evidence",
    "Mismatch detected",
    "Unable to verify",
    "Under investigation",
]


class RecruiterIdentitySchema(BaseModel):
    recruiter_id: str
    recruiter_name: str
    claimed_company: str
    email_address: str
    email_domain: str
    company_website: Optional[str] = None
    official_careers_page: Optional[str] = None
    consistency_summary: str
    public_evidence: List[str] = Field(default_factory=list)
    evidence_attachments: List[str] = Field(default_factory=list)
    status: RecruiterVerificationStatus = "Under investigation"
    notes: List[str] = Field(default_factory=list)
    history: List[CaseTimelineEventSchema] = Field(default_factory=list)
    updated_at: datetime
    data_origin: DataAttribution = "demo_seed"


class RecruiterIdentityUpdateRequest(BaseModel):
    status: Optional[RecruiterVerificationStatus] = None
    note: Optional[str] = Field(default=None, max_length=1000)
    evidence_attachment: Optional[str] = Field(default=None, max_length=300)
    official_careers_page: Optional[str] = Field(default=None, max_length=500)


class BlackBoxDossierResponse(BaseModel):
    item_id: str
    job_title: str
    company_name: str
    created_at: datetime
    submitted_posting: Dict[str, Any]
    extracted_details: Dict[str, Any]
    recruiter_dossier: Optional[RecruiterIdentitySchema] = None
    salary_reality: Optional[Dict[str, Any]] = None
    ai_assessment: Dict[str, Any]
    dna_matches: List[DnaMatchSchema] = Field(default_factory=list)
    network_entities: List[NetworkNodeSchema] = Field(default_factory=list)
    external_verification: List[Dict[str, Any]] = Field(default_factory=list)
    community_reports: List[Dict[str, Any]] = Field(default_factory=list)
    case_record: Optional[InvestigationCaseSchema] = None
    audit_timeline: List[CaseTimelineEventSchema] = Field(default_factory=list)
    data_origin: DataAttribution = "live"


class AiDecisionReviewRequest(BaseModel):
    human_review_status: Literal[
        "confirmed_correct",
        "false_positive",
        "false_negative",
        "needs_more_evidence",
        "pending_review",
    ]
    reviewer_note: Optional[str] = Field(default=None, max_length=800)
    submit_to_eval_dataset: bool = False
    expected_label: Optional[Literal["genuine", "fraudulent"]] = None


class SalaryBenchmarkEntrySchema(BaseModel):
    benchmark_id: str
    role_category: str
    location: str
    currency: str
    period: str
    experience_level: str
    min_expected: float
    median_expected: float
    max_expected: float
    upper_plausible: float
    source_name: str
    collection_date: str
    is_outdated: bool = False
    data_origin: DataAttribution = "live"


class SalaryBenchmarkUpsertRequest(BaseModel):
    role_category: str = Field(..., min_length=2, max_length=120)
    location: str = Field(..., min_length=2, max_length=120)
    currency: str = Field(default="INR", min_length=2, max_length=10)
    period: str = Field(default="monthly", min_length=2, max_length=20)
    experience_level: str = Field(default="fresher", min_length=2, max_length=50)
    min_expected: float = Field(..., gt=0)
    median_expected: float = Field(..., gt=0)
    max_expected: float = Field(..., gt=0)
    upper_plausible: float = Field(..., gt=0)
    source_name: str = Field(default="Admin Benchmark Dataset", max_length=160)


class EvalSampleSchema(BaseModel):
    sample_id: str
    job_title: str
    company_name: str
    job_description: str
    expected_label: Literal["genuine", "fraudulent"]
    last_predicted_label: Optional[Literal["genuine", "fraudulent"]] = None
    last_risk_score: Optional[int] = None
    is_correct: Optional[bool] = None
    source_analysis_id: Optional[str] = None
    added_at: datetime
    data_origin: DataAttribution = "demo_seed"


class EvalSampleCreateRequest(BaseModel):
    job_title: str = Field(..., min_length=2, max_length=200)
    company_name: str = Field(default="Evaluation Sample", max_length=200)
    job_description: str = Field(..., min_length=15, max_length=10000)
    expected_label: Literal["genuine", "fraudulent"]


class DetectionRuleSchema(BaseModel):
    rule_id: str
    name: str
    category: str
    description: str
    severity: CaseSeverity
    enabled: bool = True
    score_weight: int = Field(default=15, ge=1, le=50)
    keywords: List[str] = Field(default_factory=list)
    updated_at: datetime
    history: List[str] = Field(default_factory=list)


class DetectionRuleCreateRequest(BaseModel):
    name: str = Field(..., min_length=3, max_length=140)
    category: str = Field(..., min_length=2, max_length=80)
    description: str = Field(..., min_length=5, max_length=500)
    severity: CaseSeverity = "Medium"
    score_weight: int = Field(default=15, ge=1, le=50)
    keywords: List[str] = Field(default_factory=list)


class DetectionRuleUpdateRequest(BaseModel):
    enabled: Optional[bool] = None
    severity: Optional[CaseSeverity] = None
    score_weight: Optional[int] = Field(default=None, ge=1, le=50)
    keywords: Optional[List[str]] = None


class CommunityReportModerationRequest(BaseModel):
    action: Literal[
        "approve",
        "reject",
        "merge_duplicate",
        "flag_spam",
        "mark_verified",
        "mark_unverified",
        "mark_under_investigation",
        "publish_alert",
    ]
    note: Optional[str] = Field(default=None, max_length=500)
    merge_target_id: Optional[str] = Field(default=None, max_length=64)


StudentIncidentCategory = Literal[
    "Money sent to suspicious recruiter",
    "Identity documents shared",
    "OTP disclosed",
    "Suspicious links clicked",
    "Fake offer letter received",
    "Personal banking information shared",
]


class StudentIncidentSchema(BaseModel):
    incident_id: str
    category: StudentIncidentCategory
    anonymized_student_ref: str
    company_or_handle: str
    priority: CaseSeverity
    status: Literal["New", "Triaged", "Guidance Sent", "Closed"]
    summary: str
    guidance_issued: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    data_origin: DataAttribution = "demo_seed"


class StudentIncidentCreateRequest(BaseModel):
    category: StudentIncidentCategory
    company_or_handle: str = Field(..., min_length=2, max_length=180)
    summary: str = Field(..., min_length=10, max_length=2000)
    priority: CaseSeverity = "High"


class StudentIncidentUpdateRequest(BaseModel):
    priority: Optional[CaseSeverity] = None
    status: Optional[Literal["New", "Triaged", "Guidance Sent", "Closed"]] = None
    guidance_issued: Optional[str] = Field(default=None, max_length=1500)


class SafetyAlertSchema(BaseModel):
    alert_id: str
    title: str
    summary: str
    severity: CaseSeverity
    affected_categories: List[str] = Field(default_factory=list)
    supporting_evidence: str
    status: Literal["published", "archived"] = "published"
    published_by: str
    created_at: datetime
    updated_at: datetime
    data_origin: DataAttribution = "demo_seed"


class SafetyAlertCreateRequest(BaseModel):
    title: str = Field(..., min_length=4, max_length=200)
    summary: str = Field(..., min_length=10, max_length=2000)
    severity: CaseSeverity = "High"
    affected_categories: List[str] = Field(default_factory=list)
    supporting_evidence: str = Field(..., min_length=5, max_length=1500)


class SafetyAlertUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, min_length=4, max_length=200)
    summary: Optional[str] = Field(default=None, min_length=10, max_length=2000)
    severity: Optional[CaseSeverity] = None
    status: Optional[Literal["published", "archived"]] = None


class RolePolicySchema(BaseModel):
    role_tier: Literal["super_admin", "admin", "moderator", "user"]
    label: str
    permissions: Dict[str, bool]
    updated_at: datetime


class PermissionRoleUpdateRequest(BaseModel):
    permissions: Dict[str, bool]


class SecurityEventSchema(BaseModel):
    event_id: str
    actor_email: str
    event_type: str
    ip_address: str
    status: Literal["success", "blocked", "alert"]
    details: str
    timestamp: datetime
    data_origin: DataAttribution = "live"


class AuditLogSchema(BaseModel):
    log_id: str
    actor_id: str
    actor_name: str
    action: str
    target_type: str
    target_id: str
    previous_value: Optional[str] = None
    updated_value: Optional[str] = None
    timestamp: datetime
