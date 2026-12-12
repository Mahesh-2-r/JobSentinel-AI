"""Repository managing Admin Intelligence Command Center entities, rules, cases, alerts, and immutable audit logs."""

import asyncio
import copy
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

from app.db.client import DatabaseManager
from app.schemas.admin_intel import (
    AuditLogSchema,
    CaseCreateRequest,
    CaseEvidenceCreateRequest,
    CaseEvidenceSchema,
    CaseNoteCreateRequest,
    CaseNoteSchema,
    CaseTimelineEventSchema,
    CaseUpdateRequest,
    DetectionRuleCreateRequest,
    DetectionRuleSchema,
    DetectionRuleUpdateRequest,
    EvalSampleCreateRequest,
    EvalSampleSchema,
    InvestigationCaseSchema,
    NetworkEdgeSchema,
    NetworkEdgeUpdateRequest,
    PermissionRoleUpdateRequest,
    RecruiterIdentitySchema,
    RecruiterIdentityUpdateRequest,
    RolePolicySchema,
    SafetyAlertCreateRequest,
    SafetyAlertSchema,
    SafetyAlertUpdateRequest,
    SecurityEventSchema,
    StudentIncidentCreateRequest,
    StudentIncidentSchema,
    StudentIncidentUpdateRequest,
    ThreatPulseEventSchema,
)


def _now_utc() -> datetime:
    return datetime.now(timezone.utc)


def _seed_cases() -> List[Dict[str, Any]]:
    now = _now_utc()
    return [
        {
            "case_id": "CASE-2026-104",
            "analysis_id": None,
            "job_title": "Remote Campus Operations & Data Trainee",
            "company_name": "Apex Talent Solutions Pvt Ltd",
            "recruiter_name": "Rakesh Verma",
            "recruiter_email": "apexhr.verify@gmail.com",
            "report_source": "Student Community Escalation (DEMO)",
            "risk_score": 88,
            "ai_findings": [
                "Upfront ₹1,850 registration and ID verification kit charge via UPI",
                "Off-platform interview conducted exclusively on Telegram",
                "Recruiter operating from free webmail domain mismatched with claimed firm",
            ],
            "severity": "Critical",
            "status": "Under investigation",
            "assigned_investigator": "Security Operations Lead",
            "final_decision": None,
            "created_at": now - timedelta(hours=28),
            "updated_at": now - timedelta(hours=4),
            "notes": [
                {
                    "note_id": "NOTE-1001",
                    "author": "Security Operations Lead",
                    "content": "Pattern cluster overlaps with CASE-2026-101 payment instruction phrasing. Awaiting student screenshot upload.",
                    "created_at": now - timedelta(hours=5),
                }
            ],
            "evidence": [
                {
                    "evidence_id": "EVID-301",
                    "label": "UPI Payment Screenshot Excerpt",
                    "source": "Anonymized Student Escalation",
                    "details": "Requested ₹1,850 refundable kit fee before sending offer PDF.",
                    "added_by": "Security Operations Lead",
                    "added_at": now - timedelta(hours=12),
                }
            ],
            "timeline": [
                {
                    "timestamp": now - timedelta(hours=28),
                    "actor": "Intake Engine",
                    "action": "Case Opened",
                    "details": "Created from correlated high-risk fee pattern alerts.",
                },
                {
                    "timestamp": now - timedelta(hours=12),
                    "actor": "Security Operations Lead",
                    "action": "Evidence Attached",
                    "details": "Logged anonymized payment demand excerpt (EVID-301).",
                },
            ],
            "data_origin": "demo_seed",
        },
        {
            "case_id": "CASE-2026-101",
            "analysis_id": None,
            "job_title": "Associate Frontend Developer Internship",
            "company_name": "QuickHire Global Desk",
            "recruiter_name": "Sneha Roy",
            "recruiter_email": "quickhire.desk@outlook.com",
            "report_source": "Campus Placement Monitor (DEMO)",
            "risk_score": 79,
            "ai_findings": [
                "Unverified WhatsApp onboarding link (bit.ly redirect)",
                "Guaranteed stipend ₹42,000/month advertised for 1 hour daily work",
                "Early Aadhaar & bank passbook copy request prior to technical evaluation",
            ],
            "severity": "High",
            "status": "Awaiting evidence",
            "assigned_investigator": "Moderation Specialist",
            "final_decision": None,
            "created_at": now - timedelta(days=2),
            "updated_at": now - timedelta(hours=9),
            "notes": [],
            "evidence": [],
            "timeline": [
                {
                    "timestamp": now - timedelta(days=2),
                    "actor": "Intake Engine",
                    "action": "Case Opened",
                    "details": "Flagged for PII collection + webmail mismatch.",
                }
            ],
            "data_origin": "demo_seed",
        },
        {
            "case_id": "CASE-2026-096",
            "analysis_id": None,
            "job_title": "Junior Backend Software Engineer",
            "company_name": "Northstar Systems Pvt. Ltd.",
            "recruiter_name": "Kavya Verma",
            "recruiter_email": "talent@northstarsystems.in",
            "report_source": "Verification Audit Sample (DEMO)",
            "risk_score": 14,
            "ai_findings": [
                "No upfront fee or credential demands detected",
                "Corporate domain matches employer careers page",
            ],
            "severity": "Low",
            "status": "Confirmed legitimate",
            "assigned_investigator": "Security Operations Lead",
            "final_decision": "Confirmed legitimate employer opportunity with standard multi-round interview.",
            "created_at": now - timedelta(days=4),
            "updated_at": now - timedelta(days=3),
            "notes": [],
            "evidence": [],
            "timeline": [
                {
                    "timestamp": now - timedelta(days=3),
                    "actor": "Security Operations Lead",
                    "action": "Closed as Confirmed Legitimate",
                    "details": "Recruiter domain and official careers listing verified consistent.",
                }
            ],
            "data_origin": "demo_seed",
        },
    ]


def _seed_recruiters() -> List[Dict[str, Any]]:
    now = _now_utc()
    return [
        {
            "recruiter_id": "REC-401",
            "recruiter_name": "Rakesh Verma",
            "claimed_company": "Apex Talent Solutions Pvt Ltd",
            "email_address": "apexhr.verify@gmail.com",
            "email_domain": "gmail.com",
            "company_website": "https://apextalentsolutions-demo.example",
            "official_careers_page": None,
            "consistency_summary": "Domain mismatch: personal Gmail address used for claimed corporate entity without matching verified careers URL.",
            "public_evidence": ["Uses free gmail.com webmail rather than corporate MX domain."],
            "evidence_attachments": ["case-104-email-header.txt"],
            "status": "Mismatch detected",
            "notes": ["Cross-referenced against CASE-2026-104 fee escalation."],
            "history": [
                {
                    "timestamp": now - timedelta(hours=20),
                    "actor": "Domain Integrity Check",
                    "action": "Mismatch Flagged",
                    "details": "Claimed private limited firm using @gmail.com sender.",
                }
            ],
            "updated_at": now - timedelta(hours=6),
            "data_origin": "demo_seed",
        },
        {
            "recruiter_id": "REC-402",
            "recruiter_name": "Sneha Roy",
            "claimed_company": "QuickHire Global Desk",
            "email_address": "quickhire.desk@outlook.com",
            "email_domain": "outlook.com",
            "company_website": None,
            "official_careers_page": None,
            "consistency_summary": "Unverified entity: no official website or corporate domain supplied; free webmail detected.",
            "public_evidence": ["No verifiable official corporate website on record."],
            "evidence_attachments": [],
            "status": "Unable to verify",
            "notes": [],
            "history": [
                {
                    "timestamp": now - timedelta(days=2),
                    "actor": "Domain Integrity Check",
                    "action": "Queued for Review",
                    "details": "Missing corporate domain and official careers reference.",
                }
            ],
            "updated_at": now - timedelta(hours=18),
            "data_origin": "demo_seed",
        },
        {
            "recruiter_id": "REC-403",
            "recruiter_name": "Kavya Verma",
            "claimed_company": "Northstar Systems Pvt. Ltd.",
            "email_address": "talent@northstarsystems.in",
            "email_domain": "northstarsystems.in",
            "company_website": "https://northstarsystems.in",
            "official_careers_page": "https://northstarsystems.in/careers",
            "consistency_summary": "Email domain matches claimed corporate website and careers path cleanly.",
            "public_evidence": ["Matching corporate email domain northstarsystems.in."],
            "evidence_attachments": ["northstar-careers-check.pdf"],
            "status": "Verified with evidence",
            "notes": ["Verified against CASE-2026-096 review."],
            "history": [
                {
                    "timestamp": now - timedelta(days=3),
                    "actor": "Security Operations Lead",
                    "action": "Verified",
                    "details": "Marked Verified with evidence after domain match check.",
                }
            ],
            "updated_at": now - timedelta(days=3),
            "data_origin": "demo_seed",
        },
    ]


def _seed_rules() -> List[Dict[str, Any]]:
    now = _now_utc()
    return [
        {
            "rule_id": "RULE-FEE-01",
            "name": "Registration / Security Deposit Demanded",
            "category": "Financial Fraud",
            "description": "Flags postings demanding upfront fees, training charges, equipment deposits, or UPI transfers.",
            "severity": "Critical",
            "enabled": True,
            "score_weight": 35,
            "keywords": ["registration fee", "security deposit", "refundable fee", "pay via upi", "kit fee"],
            "updated_at": now - timedelta(days=5),
            "history": ["Initialized default rule weight 35 (Critical)"],
        },
        {
            "rule_id": "RULE-OTP-02",
            "name": "OTP / Banking Credential Solicitation",
            "category": "Identity Theft",
            "description": "Flags early requests for OTPs, bank account numbers, Aadhaar/PAN scans, or CVV numbers.",
            "severity": "Critical",
            "enabled": True,
            "score_weight": 35,
            "keywords": ["share otp", "aadhaar copy", "pan copy", "bank passbook", "cvv"],
            "updated_at": now - timedelta(days=5),
            "history": ["Initialized default rule weight 35 (Critical)"],
        },
        {
            "rule_id": "RULE-MSG-03",
            "name": "Off-Platform Chat-Only Recruiting",
            "category": "Communication Channel",
            "description": "Detects recruiters routing interviews exclusively over Telegram, WhatsApp, or Signal.",
            "severity": "High",
            "enabled": True,
            "score_weight": 20,
            "keywords": ["telegram", "whatsapp interview", "signal hr", "dm on telegram"],
            "updated_at": now - timedelta(days=4),
            "history": ["Enabled off-platform communication screening"],
        },
        {
            "rule_id": "RULE-GUA-04",
            "name": "Guaranteed Job Selection Promise",
            "category": "Deceptive Promises",
            "description": "Flags offers guaranteeing direct selection or immediate appointment without interview.",
            "severity": "High",
            "enabled": True,
            "score_weight": 22,
            "keywords": ["guaranteed job", "no interview required", "direct selection", "100% placement"],
            "updated_at": now - timedelta(days=4),
            "history": ["Enabled guaranteed-selection detection"],
        },
        {
            "rule_id": "RULE-MAIL-05",
            "name": "Personal Webmail Recruiter Domain",
            "category": "Identity Verification",
            "description": "Flags commercial/enterprise hiring claims originating from free webmail addresses.",
            "severity": "Medium",
            "enabled": True,
            "score_weight": 12,
            "keywords": ["@gmail.com", "@outlook.com", "@yahoo.com", "@proton.me"],
            "updated_at": now - timedelta(days=3),
            "history": ["Calibrated bounded weight 12 to avoid false-positive penalties alone"],
        },
        {
            "rule_id": "RULE-PAY-06",
            "name": "Unrealistic Part-Time Compensation Claim",
            "category": "Misleading Salary",
            "description": "Flags extreme pay promises paired with minimal hours or clerical work-from-home tasks.",
            "severity": "High",
            "enabled": True,
            "score_weight": 20,
            "keywords": ["per week working 1 hour", "earn daily", "40000 per week", "easy money"],
            "updated_at": now - timedelta(days=2),
            "history": ["Synced with Salary Reality Check heuristic thresholds"],
        },
    ]


def _seed_eval_samples() -> List[Dict[str, Any]]:
    now = _now_utc()
    return [
        {
            "sample_id": "EVAL-001",
            "job_title": "Data Entry Operator (Work From Home)",
            "company_name": "QuickEarn Solutions",
            "job_description": "Guaranteed selection without interview. Earn Rs 45000 weekly working 1 hour/day. Pay Rs 999 registration fee via UPI and message Telegram HR.",
            "expected_label": "fraudulent",
            "last_predicted_label": None,
            "last_risk_score": None,
            "is_correct": None,
            "source_analysis_id": None,
            "added_at": now - timedelta(days=3),
            "data_origin": "demo_seed",
        },
        {
            "sample_id": "EVAL-002",
            "job_title": "Backend Engineering Intern",
            "company_name": "Northstar Systems Pvt. Ltd.",
            "job_description": "6-month paid internship in Bengaluru (Hybrid). Stipend Rs 25,000/month. Requirements: Python, FastAPI, SQL. Standard 2 technical interview rounds via Google Meet.",
            "expected_label": "genuine",
            "last_predicted_label": None,
            "last_risk_score": None,
            "is_correct": None,
            "source_analysis_id": None,
            "added_at": now - timedelta(days=3),
            "data_origin": "demo_seed",
        },
        {
            "sample_id": "EVAL-003",
            "job_title": "KYC Onboarding Coordinator",
            "company_name": "FinBridge Desk",
            "job_description": "Immediate hiring! Send copy of Aadhaar, PAN, and bank passbook plus Rs 1500 refundable verification deposit on WhatsApp to unlock offer letter.",
            "expected_label": "fraudulent",
            "last_predicted_label": None,
            "last_risk_score": None,
            "is_correct": None,
            "source_analysis_id": None,
            "added_at": now - timedelta(days=2),
            "data_origin": "demo_seed",
        },
        {
            "sample_id": "EVAL-004",
            "job_title": "Product Design Apprentice",
            "company_name": "Crestline Digital",
            "job_description": "Full-time design trainee role in Pune. Compensation Rs 6 LPA. Apply via official careers portal; portfolio review followed by panel interview.",
            "expected_label": "genuine",
            "last_predicted_label": None,
            "last_risk_score": None,
            "is_correct": None,
            "source_analysis_id": None,
            "added_at": now - timedelta(days=1),
            "data_origin": "demo_seed",
        },
    ]


def _seed_incidents() -> List[Dict[str, Any]]:
    now = _now_utc()
    return [
        {
            "incident_id": "INC-904",
            "category": "Money sent to suspicious recruiter",
            "anonymized_student_ref": "STU-ANON-8412",
            "company_or_handle": "Apex Talent / @apextalent_hr",
            "priority": "Critical",
            "status": "Triaged",
            "summary": "Student transferred ₹1,850 via UPI for refundable training kit before realizing interview was Telegram-only.",
            "guidance_issued": "Advised immediate bank dispute + filing complaint at cybercrime.gov.in and calling helpline 1930.",
            "created_at": now - timedelta(hours=14),
            "updated_at": now - timedelta(hours=6),
            "data_origin": "demo_seed",
        },
        {
            "incident_id": "INC-902",
            "category": "Identity documents shared",
            "anonymized_student_ref": "STU-ANON-5190",
            "company_or_handle": "QuickHire Desk (outlook.com)",
            "priority": "High",
            "status": "New",
            "summary": "Applicant uploaded Aadhaar & PAN scans to Google Form linked in an unverified internship offer email.",
            "guidance_issued": None,
            "created_at": now - timedelta(days=1),
            "updated_at": now - timedelta(hours=20),
            "data_origin": "demo_seed",
        },
    ]


def _seed_alerts() -> List[Dict[str, Any]]:
    now = _now_utc()
    return [
        {
            "alert_id": "ALT-2026-01",
            "title": "Advisory: Fake UPI 'Training Kit & Laptop Security Deposit' Internship Wave",
            "summary": "Multiple unverified recruiters operating on Telegram and Gmail are requesting ₹999–₹2,500 refundable onboarding deposits from final-year engineering students. Legitimate employers never collect onboarding or background-check deposits via UPI.",
            "severity": "Critical",
            "affected_categories": ["Remote Internships", "Campus Hiring", "Data Entry"],
            "supporting_evidence": "Corroborated across CASE-2026-104 and INC-904 (DEMO).",
            "status": "published",
            "published_by": "Security Operations Lead",
            "created_at": now - timedelta(days=1),
            "updated_at": now - timedelta(hours=10),
            "data_origin": "demo_seed",
        },
        {
            "alert_id": "ALT-2026-02",
            "title": "Warning: Unsolicited Google Forms Collecting Aadhaar, PAN & Bank Details Before Offers",
            "summary": "Avoid uploading government IDs or banking credentials on third-party forms prior to verifying an official corporate domain and completed interview process.",
            "severity": "High",
            "affected_categories": ["Fresher Hiring", "KYC Operations"],
            "supporting_evidence": "Pattern observed in INC-902 and scam-pattern rules RULE-OTP-02 (DEMO).",
            "status": "published",
            "published_by": "Security Operations Lead",
            "created_at": now - timedelta(days=3),
            "updated_at": now - timedelta(days=2),
            "data_origin": "demo_seed",
        },
    ]


def _seed_role_policies() -> List[Dict[str, Any]]:
    now = _now_utc()
    return [
        {
            "role_tier": "super_admin",
            "label": "Super Admin",
            "permissions": {
                "user_management": True,
                "case_investigation": True,
                "salary_benchmarks": True,
                "community_moderation": True,
                "ai_evaluation": True,
                "safety_alerts": True,
                "system_configuration": True,
            },
            "updated_at": now - timedelta(days=7),
        },
        {
            "role_tier": "admin",
            "label": "Admin",
            "permissions": {
                "user_management": True,
                "case_investigation": True,
                "salary_benchmarks": True,
                "community_moderation": True,
                "ai_evaluation": True,
                "safety_alerts": True,
                "system_configuration": False,
            },
            "updated_at": now - timedelta(days=7),
        },
        {
            "role_tier": "moderator",
            "label": "Moderator",
            "permissions": {
                "user_management": False,
                "case_investigation": True,
                "salary_benchmarks": False,
                "community_moderation": True,
                "ai_evaluation": False,
                "safety_alerts": True,
                "system_configuration": False,
            },
            "updated_at": now - timedelta(days=7),
        },
        {
            "role_tier": "user",
            "label": "Standard User",
            "permissions": {
                "user_management": False,
                "case_investigation": False,
                "salary_benchmarks": False,
                "community_moderation": False,
                "ai_evaluation": False,
                "safety_alerts": False,
                "system_configuration": False,
            },
            "updated_at": now - timedelta(days=7),
        },
    ]


class AdminIntelRepository:
    """Thread-safe repository storing Admin Intelligence Command Center artifacts."""

    def __init__(self, db_manager: DatabaseManager) -> None:
        self.db_manager = db_manager
        self._lock = asyncio.Lock()
        self._cases: Dict[str, Dict[str, Any]] = {
            c["case_id"]: c for c in _seed_cases()
        }
        self._recruiters: Dict[str, Dict[str, Any]] = {
            r["recruiter_id"]: r for r in _seed_recruiters()
        }
        self._rules: Dict[str, Dict[str, Any]] = {
            r["rule_id"]: r for r in _seed_rules()
        }
        self._eval_samples: Dict[str, Dict[str, Any]] = {
            s["sample_id"]: s for s in _seed_eval_samples()
        }
        self._incidents: Dict[str, Dict[str, Any]] = {
            i["incident_id"]: i for i in _seed_incidents()
        }
        self._alerts: Dict[str, Dict[str, Any]] = {
            a["alert_id"]: a for a in _seed_alerts()
        }
        self._role_policies: Dict[str, Dict[str, Any]] = {
            p["role_tier"]: p for p in _seed_role_policies()
        }
        self._edge_overrides: Dict[str, Dict[str, Any]] = {}
        self._pulse_reviews: Dict[str, bool] = {}
        self._ai_reviews: Dict[str, Dict[str, Any]] = {}
        self._custom_benchmarks: Dict[str, Dict[str, Any]] = {}
        self._report_moderation_meta: Dict[str, Dict[str, Any]] = {}
        self._security_events: List[Dict[str, Any]] = [
            {
                "event_id": "SEC-101",
                "actor_email": "admin@jobsentinel.demo",
                "event_type": "Admin Portal Session Verified",
                "ip_address": "127.0.0.1",
                "status": "success",
                "details": "Authenticated admin command session initialized.",
                "timestamp": _now_utc() - timedelta(hours=2),
                "data_origin": "demo_seed",
            },
            {
                "event_id": "SEC-100",
                "actor_email": "unknown@external-probe.example",
                "event_type": "Unauthorized /admin Role Attempt",
                "ip_address": "198.51.100.42",
                "status": "blocked",
                "details": "Server rejected role mismatch login attempt to admin portal.",
                "timestamp": _now_utc() - timedelta(hours=11),
                "data_origin": "demo_seed",
            },
        ]
        self._audit_logs: List[Dict[str, Any]] = [
            {
                "log_id": "AUD-0001",
                "actor_id": "usr-admin-01",
                "actor_name": "Security Operations Lead",
                "action": "PUBLISHED_SAFETY_ALERT",
                "target_type": "safety_alert",
                "target_id": "ALT-2026-01",
                "previous_value": None,
                "updated_value": "published (Critical)",
                "timestamp": _now_utc() - timedelta(hours=10),
            }
        ]

    async def append_audit_log(
        self,
        *,
        actor_id: str,
        actor_name: str,
        action: str,
        target_type: str,
        target_id: str,
        previous_value: Optional[str] = None,
        updated_value: Optional[str] = None,
    ) -> AuditLogSchema:
        entry = {
            "log_id": f"AUD-{uuid.uuid4().hex[:8].upper()}",
            "actor_id": actor_id,
            "actor_name": actor_name,
            "action": action,
            "target_type": target_type,
            "target_id": target_id,
            "previous_value": previous_value,
            "updated_value": updated_value,
            "timestamp": _now_utc(),
        }
        async with self._lock:
            self._audit_logs.insert(0, entry)
        return AuditLogSchema.model_validate(entry)

    async def list_audit_logs(
        self, *, q: Optional[str] = None, action: Optional[str] = None, limit: int = 100
    ) -> List[AuditLogSchema]:
        async with self._lock:
            logs = list(self._audit_logs)
        if action:
            logs = [l for l in logs if l["action"] == action]
        if q:
            ql = q.lower()
            logs = [
                l
                for l in logs
                if ql in l["action"].lower()
                or ql in l["actor_name"].lower()
                or ql in l["target_id"].lower()
                or ql in l["target_type"].lower()
            ]
        return [AuditLogSchema.model_validate(l) for l in logs[:limit]]

    # Cases CRUD
    async def list_cases(self) -> List[InvestigationCaseSchema]:
        async with self._lock:
            items = sorted(
                self._cases.values(), key=lambda c: c["updated_at"], reverse=True
            )
            return [InvestigationCaseSchema.model_validate(copy.deepcopy(c)) for c in items]

    async def get_case(self, case_id: str) -> Optional[InvestigationCaseSchema]:
        async with self._lock:
            doc = self._cases.get(case_id)
            return InvestigationCaseSchema.model_validate(copy.deepcopy(doc)) if doc else None

    async def create_case(
        self, payload: CaseCreateRequest, actor_name: str
    ) -> InvestigationCaseSchema:
        now = _now_utc()
        case_id = f"CASE-2026-{uuid.uuid4().hex[:4].upper()}"
        notes = []
        if payload.initial_note and payload.initial_note.strip():
            notes.append(
                {
                    "note_id": f"NOTE-{uuid.uuid4().hex[:6].upper()}",
                    "author": actor_name,
                    "content": payload.initial_note.strip(),
                    "created_at": now,
                }
            )
        doc = {
            "case_id": case_id,
            "analysis_id": payload.analysis_id,
            "job_title": payload.job_title.strip(),
            "company_name": payload.company_name.strip(),
            "recruiter_name": (payload.recruiter_name or "").strip() or None,
            "recruiter_email": (payload.recruiter_email or "").strip() or None,
            "report_source": payload.report_source,
            "risk_score": payload.risk_score,
            "ai_findings": [],
            "severity": payload.severity,
            "status": "New",
            "assigned_investigator": payload.assigned_investigator,
            "final_decision": None,
            "created_at": now,
            "updated_at": now,
            "notes": notes,
            "evidence": [],
            "timeline": [
                {
                    "timestamp": now,
                    "actor": actor_name,
                    "action": "Case Created",
                    "details": f"Opened investigation with severity {payload.severity}.",
                }
            ],
            "data_origin": "live",
        }
        async with self._lock:
            self._cases[case_id] = doc
        return InvestigationCaseSchema.model_validate(copy.deepcopy(doc))

    async def update_case(
        self, case_id: str, payload: CaseUpdateRequest, actor_name: str
    ) -> Tuple[Optional[InvestigationCaseSchema], Optional[str]]:
        async with self._lock:
            doc = self._cases.get(case_id)
            if not doc:
                return None, None
            prev = f"status={doc['status']}, severity={doc['severity']}"
            changes = []
            if payload.status is not None and payload.status != doc["status"]:
                changes.append(f"status: {doc['status']} -> {payload.status}")
                doc["status"] = payload.status
            if payload.severity is not None and payload.severity != doc["severity"]:
                changes.append(f"severity: {doc['severity']} -> {payload.severity}")
                doc["severity"] = payload.severity
            if payload.assigned_investigator is not None:
                doc["assigned_investigator"] = payload.assigned_investigator.strip() or "Unassigned"
                changes.append(f"assignee: {doc['assigned_investigator']}")
            if payload.final_decision is not None:
                doc["final_decision"] = payload.final_decision.strip() or None
                changes.append("final decision updated")
            doc["updated_at"] = _now_utc()
            if changes:
                doc["timeline"].insert(
                    0,
                    {
                        "timestamp": doc["updated_at"],
                        "actor": actor_name,
                        "action": "Case Updated",
                        "details": "; ".join(changes),
                    },
                )
            return InvestigationCaseSchema.model_validate(copy.deepcopy(doc)), prev

    async def add_case_note(
        self, case_id: str, payload: CaseNoteCreateRequest, actor_name: str
    ) -> Optional[InvestigationCaseSchema]:
        now = _now_utc()
        async with self._lock:
            doc = self._cases.get(case_id)
            if not doc:
                return None
            note = {
                "note_id": f"NOTE-{uuid.uuid4().hex[:6].upper()}",
                "author": actor_name,
                "content": payload.content.strip(),
                "created_at": now,
            }
            doc["notes"].insert(0, note)
            doc["updated_at"] = now
            doc["timeline"].insert(
                0,
                {
                    "timestamp": now,
                    "actor": actor_name,
                    "action": "Note Added",
                    "details": payload.content.strip()[:120],
                },
            )
            return InvestigationCaseSchema.model_validate(copy.deepcopy(doc))

    async def add_case_evidence(
        self, case_id: str, payload: CaseEvidenceCreateRequest, actor_name: str
    ) -> Optional[InvestigationCaseSchema]:
        now = _now_utc()
        async with self._lock:
            doc = self._cases.get(case_id)
            if not doc:
                return None
            ev = {
                "evidence_id": f"EVID-{uuid.uuid4().hex[:5].upper()}",
                "label": payload.label.strip(),
                "source": payload.source.strip(),
                "details": payload.details.strip(),
                "added_by": actor_name,
                "added_at": now,
            }
            doc["evidence"].insert(0, ev)
            doc["updated_at"] = now
            doc["timeline"].insert(
                0,
                {
                    "timestamp": now,
                    "actor": actor_name,
                    "action": "Evidence Attached",
                    "details": f"{ev['label']} ({ev['source']})",
                },
            )
            return InvestigationCaseSchema.model_validate(copy.deepcopy(doc))

    # Recruiters verification
    async def list_recruiters(self) -> List[RecruiterIdentitySchema]:
        async with self._lock:
            items = sorted(
                self._recruiters.values(), key=lambda r: r["updated_at"], reverse=True
            )
            return [RecruiterIdentitySchema.model_validate(copy.deepcopy(r)) for r in items]

    async def update_recruiter(
        self, recruiter_id: str, payload: RecruiterIdentityUpdateRequest, actor_name: str
    ) -> Optional[RecruiterIdentitySchema]:
        now = _now_utc()
        async with self._lock:
            doc = self._recruiters.get(recruiter_id)
            if not doc:
                return None
            changes = []
            if payload.status is not None:
                changes.append(f"status: {doc['status']} -> {payload.status}")
                doc["status"] = payload.status
            if payload.note and payload.note.strip():
                doc["notes"].insert(0, payload.note.strip())
                changes.append("added note")
            if payload.evidence_attachment and payload.evidence_attachment.strip():
                doc["evidence_attachments"].append(payload.evidence_attachment.strip())
                changes.append("attached evidence")
            if payload.official_careers_page is not None:
                doc["official_careers_page"] = payload.official_careers_page.strip() or None
                changes.append("updated careers URL")
            doc["updated_at"] = now
            if changes:
                doc["history"].insert(
                    0,
                    {
                        "timestamp": now,
                        "actor": actor_name,
                        "action": "Identity Verification Updated",
                        "details": "; ".join(changes),
                    },
                )
            return RecruiterIdentitySchema.model_validate(copy.deepcopy(doc))

    # Detection rules
    async def list_rules(self) -> List[DetectionRuleSchema]:
        async with self._lock:
            return [
                DetectionRuleSchema.model_validate(copy.deepcopy(r))
                for r in self._rules.values()
            ]

    async def create_rule(
        self, payload: DetectionRuleCreateRequest, actor_name: str
    ) -> DetectionRuleSchema:
        now = _now_utc()
        rid = f"RULE-CST-{uuid.uuid4().hex[:4].upper()}"
        doc = {
            "rule_id": rid,
            "name": payload.name.strip(),
            "category": payload.category.strip(),
            "description": payload.description.strip(),
            "severity": payload.severity,
            "enabled": True,
            "score_weight": payload.score_weight,
            "keywords": [k.strip() for k in payload.keywords if k.strip()],
            "updated_at": now,
            "history": [f"Created by {actor_name} at {now.strftime('%Y-%m-%d %H:%M UTC')}"],
        }
        async with self._lock:
            self._rules[rid] = doc
        return DetectionRuleSchema.model_validate(copy.deepcopy(doc))

    async def update_rule(
        self, rule_id: str, payload: DetectionRuleUpdateRequest, actor_name: str
    ) -> Optional[DetectionRuleSchema]:
        now = _now_utc()
        async with self._lock:
            doc = self._rules.get(rule_id)
            if not doc:
                return None
            changes = []
            if payload.enabled is not None:
                doc["enabled"] = payload.enabled
                changes.append(f"enabled={payload.enabled}")
            if payload.severity is not None:
                doc["severity"] = payload.severity
                changes.append(f"severity={payload.severity}")
            if payload.score_weight is not None:
                doc["score_weight"] = payload.score_weight
                changes.append(f"weight={payload.score_weight}")
            if payload.keywords is not None:
                doc["keywords"] = [k.strip() for k in payload.keywords if k.strip()]
                changes.append("keywords updated")
            doc["updated_at"] = now
            if changes:
                doc["history"].insert(0, f"{actor_name}: {', '.join(changes)}")
            return DetectionRuleSchema.model_validate(copy.deepcopy(doc))

    # Eval samples
    async def list_eval_samples(self) -> List[EvalSampleSchema]:
        async with self._lock:
            items = sorted(
                self._eval_samples.values(), key=lambda s: s["added_at"], reverse=True
            )
            return [EvalSampleSchema.model_validate(copy.deepcopy(s)) for s in items]

    async def add_eval_sample(
        self, payload: EvalSampleCreateRequest, *, source_analysis_id: Optional[str] = None, origin: str = "live"
    ) -> EvalSampleSchema:
        sid = f"EVAL-{uuid.uuid4().hex[:5].upper()}"
        doc = {
            "sample_id": sid,
            "job_title": payload.job_title.strip(),
            "company_name": payload.company_name.strip(),
            "job_description": payload.job_description.strip(),
            "expected_label": payload.expected_label,
            "last_predicted_label": None,
            "last_risk_score": None,
            "is_correct": None,
            "source_analysis_id": source_analysis_id,
            "added_at": _now_utc(),
            "data_origin": origin,
        }
        async with self._lock:
            self._eval_samples[sid] = doc
        return EvalSampleSchema.model_validate(copy.deepcopy(doc))

    async def update_eval_predictions(
        self, updates: Dict[str, Tuple[str, int, bool]]
    ) -> List[EvalSampleSchema]:
        async with self._lock:
            for sid, (pred, score, correct) in updates.items():
                if sid in self._eval_samples:
                    self._eval_samples[sid]["last_predicted_label"] = pred
                    self._eval_samples[sid]["last_risk_score"] = score
                    self._eval_samples[sid]["is_correct"] = correct
            items = sorted(
                self._eval_samples.values(), key=lambda s: s["added_at"], reverse=True
            )
            return [EvalSampleSchema.model_validate(copy.deepcopy(s)) for s in items]

    # Incidents & Safety Alerts
    async def list_incidents(self) -> List[StudentIncidentSchema]:
        async with self._lock:
            items = sorted(
                self._incidents.values(), key=lambda i: i["created_at"], reverse=True
            )
            return [StudentIncidentSchema.model_validate(copy.deepcopy(i)) for i in items]

    async def create_incident(self, payload: StudentIncidentCreateRequest) -> StudentIncidentSchema:
        now = _now_utc()
        iid = f"INC-{uuid.uuid4().hex[:5].upper()}"
        doc = {
            "incident_id": iid,
            "category": payload.category,
            "anonymized_student_ref": f"STU-ANON-{uuid.uuid4().hex[:4].upper()}",
            "company_or_handle": payload.company_or_handle.strip(),
            "priority": payload.priority,
            "status": "New",
            "summary": payload.summary.strip(),
            "guidance_issued": None,
            "created_at": now,
            "updated_at": now,
            "data_origin": "live",
        }
        async with self._lock:
            self._incidents[iid] = doc
        return StudentIncidentSchema.model_validate(copy.deepcopy(doc))

    async def update_incident(
        self, incident_id: str, payload: StudentIncidentUpdateRequest
    ) -> Optional[StudentIncidentSchema]:
        async with self._lock:
            doc = self._incidents.get(incident_id)
            if not doc:
                return None
            if payload.priority is not None:
                doc["priority"] = payload.priority
            if payload.status is not None:
                doc["status"] = payload.status
            if payload.guidance_issued is not None:
                doc["guidance_issued"] = payload.guidance_issued.strip() or None
            doc["updated_at"] = _now_utc()
            return StudentIncidentSchema.model_validate(copy.deepcopy(doc))

    async def list_alerts(self, *, only_published: bool = False) -> List[SafetyAlertSchema]:
        async with self._lock:
            items = list(self._alerts.values())
            if only_published:
                items = [a for a in items if a["status"] == "published"]
            items.sort(key=lambda a: a["updated_at"], reverse=True)
            return [SafetyAlertSchema.model_validate(copy.deepcopy(a)) for a in items]

    async def create_alert(
        self, payload: SafetyAlertCreateRequest, actor_name: str, origin: str = "live"
    ) -> SafetyAlertSchema:
        now = _now_utc()
        aid = f"ALT-2026-{uuid.uuid4().hex[:4].upper()}"
        doc = {
            "alert_id": aid,
            "title": payload.title.strip(),
            "summary": payload.summary.strip(),
            "severity": payload.severity,
            "affected_categories": payload.affected_categories,
            "supporting_evidence": payload.supporting_evidence.strip(),
            "status": "published",
            "published_by": actor_name,
            "created_at": now,
            "updated_at": now,
            "data_origin": origin,
        }
        async with self._lock:
            self._alerts[aid] = doc
        return SafetyAlertSchema.model_validate(copy.deepcopy(doc))

    async def update_alert(
        self, alert_id: str, payload: SafetyAlertUpdateRequest
    ) -> Optional[SafetyAlertSchema]:
        async with self._lock:
            doc = self._alerts.get(alert_id)
            if not doc:
                return None
            if payload.title is not None:
                doc["title"] = payload.title.strip()
            if payload.summary is not None:
                doc["summary"] = payload.summary.strip()
            if payload.severity is not None:
                doc["severity"] = payload.severity
            if payload.status is not None:
                doc["status"] = payload.status
            doc["updated_at"] = _now_utc()
            return SafetyAlertSchema.model_validate(copy.deepcopy(doc))

    # RBAC Policies & Security
    async def list_role_policies(self) -> List[RolePolicySchema]:
        async with self._lock:
            return [
                RolePolicySchema.model_validate(copy.deepcopy(p))
                for p in self._role_policies.values()
            ]

    async def get_role_policy(self, role_tier: str) -> Optional[RolePolicySchema]:
        async with self._lock:
            doc = self._role_policies.get(role_tier)
            return RolePolicySchema.model_validate(copy.deepcopy(doc)) if doc else None

    async def update_role_policy(
        self, role_tier: str, payload: PermissionRoleUpdateRequest
    ) -> Optional[RolePolicySchema]:
        async with self._lock:
            doc = self._role_policies.get(role_tier)
            if not doc:
                return None
            for k, v in payload.permissions.items():
                if k in doc["permissions"]:
                    doc["permissions"][k] = bool(v)
            doc["updated_at"] = _now_utc()
            return RolePolicySchema.model_validate(copy.deepcopy(doc))

    async def list_security_events(self) -> List[SecurityEventSchema]:
        async with self._lock:
            return [SecurityEventSchema.model_validate(e) for e in self._security_events[:40]]

    async def record_security_event(
        self, *, actor_email: str, event_type: str, status: str, details: str
    ) -> None:
        async with self._lock:
            self._security_events.insert(
                0,
                {
                    "event_id": f"SEC-{uuid.uuid4().hex[:5].upper()}",
                    "actor_email": actor_email,
                    "event_type": event_type,
                    "ip_address": "127.0.0.1",
                    "status": status,
                    "details": details,
                    "timestamp": _now_utc(),
                    "data_origin": "live",
                },
            )
            self._security_events = self._security_events[:80]

    # Network Edge overrides, pulse review, AI review, report metadata, custom salary benchmarks
    async def set_edge_override(
        self, edge_id: str, payload: NetworkEdgeUpdateRequest
    ) -> Dict[str, Any]:
        async with self._lock:
            entry = {
                "verification_status": payload.verification_status,
                "notes": (payload.notes or "").strip(),
                "updated_at": _now_utc(),
            }
            self._edge_overrides[edge_id] = entry
            return entry

    async def get_edge_overrides(self) -> Dict[str, Dict[str, Any]]:
        async with self._lock:
            return copy.deepcopy(self._edge_overrides)

    async def mark_pulse_reviewed(self, event_id: str, reviewed: bool = True) -> None:
        async with self._lock:
            self._pulse_reviews[event_id] = reviewed

    async def get_pulse_reviews(self) -> Dict[str, bool]:
        async with self._lock:
            return dict(self._pulse_reviews)

    async def set_ai_review(
        self, analysis_id: str, status: str, note: Optional[str], actor_name: str
    ) -> Dict[str, Any]:
        async with self._lock:
            rec = {
                "human_review_status": status,
                "reviewer_note": note,
                "reviewed_by": actor_name,
                "reviewed_at": _now_utc().isoformat(),
            }
            self._ai_reviews[analysis_id] = rec
            return rec

    async def get_ai_reviews(self) -> Dict[str, Dict[str, Any]]:
        async with self._lock:
            return copy.deepcopy(self._ai_reviews)

    async def set_report_moderation_meta(self, report_id: str, meta: Dict[str, Any]) -> None:
        async with self._lock:
            cur = self._report_moderation_meta.get(report_id, {})
            cur.update(meta)
            self._report_moderation_meta[report_id] = cur

    async def get_report_moderation_meta(self) -> Dict[str, Dict[str, Any]]:
        async with self._lock:
            return copy.deepcopy(self._report_moderation_meta)

    async def upsert_custom_benchmark(self, benchmark_id: str, data: Dict[str, Any]) -> None:
        async with self._lock:
            self._custom_benchmarks[benchmark_id] = data

    async def delete_custom_benchmark(self, benchmark_id: str) -> bool:
        async with self._lock:
            return self._custom_benchmarks.pop(benchmark_id, None) is not None

    async def list_custom_benchmarks(self) -> Dict[str, Dict[str, Any]]:
        async with self._lock:
            return copy.deepcopy(self._custom_benchmarks)
