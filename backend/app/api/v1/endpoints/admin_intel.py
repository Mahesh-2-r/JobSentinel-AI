"""FastAPI router for all ScamShield / JobSentinel Admin Intelligence Command Center endpoints & RBAC enforcement."""

from typing import List, Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Query, status

from app.api.dependencies import get_container
from app.core.container import AppContainer
from app.core.security import runtime_metrics
from app.schemas.admin_intel import (
    AiDecisionReviewRequest,
    AuditLogSchema,
    BlackBoxDossierResponse,
    CaseCreateRequest,
    CaseEvidenceCreateRequest,
    CaseNoteCreateRequest,
    CaseUpdateRequest,
    CommunityReportModerationRequest,
    DetectionRuleCreateRequest,
    DetectionRuleSchema,
    DetectionRuleUpdateRequest,
    DnaComparisonRequest,
    DnaComparisonResponse,
    EvalSampleCreateRequest,
    EvalSampleSchema,
    InvestigationCaseSchema,
    NetworkEdgeUpdateRequest,
    PermissionRoleUpdateRequest,
    RecruiterIdentitySchema,
    RecruiterIdentityUpdateRequest,
    RolePolicySchema,
    SafetyAlertCreateRequest,
    SafetyAlertSchema,
    SafetyAlertUpdateRequest,
    SalaryBenchmarkEntrySchema,
    SalaryBenchmarkUpsertRequest,
    ScamNetworkResponse,
    SecurityEventSchema,
    StudentIncidentCreateRequest,
    StudentIncidentSchema,
    StudentIncidentUpdateRequest,
    ThreatPulseResponse,
)
from app.schemas.platform import UserPublicProfile

router = APIRouter(tags=["Admin Intelligence Command Center"])


async def require_admin_actor(
    x_user_id: Optional[str] = Header(default=None, alias="X-User-Id"),
    container: AppContainer = Depends(get_container),
) -> UserPublicProfile:
    """Enforce server-side authenticated administrator authorization on command-center APIs."""
    candidate = (x_user_id or "").strip()
    if not candidate:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Administrator authentication header (X-User-Id) is required.",
        )
    user = await container.platform_repo.get_user_by_id(candidate)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unrecognized user session.",
        )
    if user.status == "suspended":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Suspended accounts cannot access administrative APIs.",
        )
    if user.role != "admin":
        await container.admin_intel_repo.record_security_event(
            actor_email=user.email,
            event_type="Unauthorized Admin Endpoint Access",
            status="blocked",
            details=f"Non-admin user ({user.role}) attempted access to protected admin intelligence route.",
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator permissions required for this resource.",
        )
    return user


async def enforce_permission(
    actor: UserPublicProfile,
    permission_key: str,
    container: AppContainer,
) -> None:
    policy = await container.admin_intel_repo.get_role_policy(actor.role_tier)
    if policy is None or not policy.permissions.get(permission_key, False):
        await container.admin_intel_repo.record_security_event(
            actor_email=actor.email,
            event_type="Permission Denied",
            status="blocked",
            details=f"Role tier '{actor.role_tier}' lacks '{permission_key}' permission.",
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Permission '{permission_key}' is disabled for role tier '{actor.role_tier}'.",
        )


# -------- Public / Student Read & Incident Intake --------

@router.get("/alerts/public", response_model=List[SafetyAlertSchema])
async def list_public_safety_alerts(
    container: AppContainer = Depends(get_container),
) -> List[SafetyAlertSchema]:
    """Published safety advisories visible to job seekers & students."""
    return await container.admin_intel_repo.list_alerts(only_published=True)


@router.post("/incidents/report", response_model=StudentIncidentSchema, status_code=status.HTTP_201_CREATED)
async def submit_student_incident(
    payload: StudentIncidentCreateRequest,
    container: AppContainer = Depends(get_container),
) -> StudentIncidentSchema:
    """Allow ordinary students to submit anonymized fraud incidents cleanly."""
    return await container.admin_intel_repo.create_incident(payload)


# -------- Command Center Overview, Threat Pulse & Geo Map --------

@router.get("/admin/intel/overview")
async def get_intel_overview(
    category: Optional[str] = Query(default=None),
    days: int = Query(default=30, ge=1, le=365),
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> dict:
    return await container.admin_intel_service.get_global_overview(category=category, days=days)


@router.get("/admin/intel/pulse", response_model=ThreatPulseResponse)
async def get_threat_pulse(
    severity: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    q: Optional[str] = Query(default=None, max_length=120),
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> ThreatPulseResponse:
    return await container.admin_intel_service.get_threat_pulse(
        severity=severity, category=category, q=q
    )


@router.post("/admin/intel/pulse/{event_id}/review")
async def review_pulse_event(
    event_id: str,
    reviewed: bool = Query(default=True),
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> dict:
    await container.admin_intel_repo.mark_pulse_reviewed(event_id, reviewed)
    await container.admin_intel_repo.append_audit_log(
        actor_id=actor.id,
        actor_name=actor.full_name,
        action="PULSE_EVENT_REVIEWED",
        target_type="threat_pulse",
        target_id=event_id,
        updated_value=f"reviewed={reviewed}",
    )
    return {"event_id": event_id, "reviewed": reviewed}


# -------- Scam Network Explorer & DNA Laboratory --------

@router.get("/admin/intel/network", response_model=ScamNetworkResponse)
async def get_scam_network(
    relationship_type: Optional[str] = Query(default=None),
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> ScamNetworkResponse:
    return await container.admin_intel_service.get_scam_network(
        relationship_type=relationship_type
    )


@router.patch("/admin/intel/network/edges/{edge_id:path}")
async def update_network_edge(
    edge_id: str,
    payload: NetworkEdgeUpdateRequest,
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> dict:
    await enforce_permission(actor, "case_investigation", container)
    res = await container.admin_intel_repo.set_edge_override(edge_id, payload)
    await container.admin_intel_repo.append_audit_log(
        actor_id=actor.id,
        actor_name=actor.full_name,
        action="NETWORK_EDGE_UPDATED",
        target_type="network_edge",
        target_id=edge_id,
        updated_value=payload.verification_status,
    )
    return {"edge_id": edge_id, **res}


@router.get("/admin/intel/dna")
async def get_dna_clusters(
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> dict:
    return await container.admin_intel_service.get_dna_clusters()


@router.post("/admin/intel/dna/compare", response_model=DnaComparisonResponse)
async def compare_dna_listings(
    payload: DnaComparisonRequest,
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> DnaComparisonResponse:
    return await container.admin_intel_service.compare_dna(payload.item_ids)


# -------- Recruiter Identity Investigation --------

@router.get("/admin/intel/recruiters", response_model=List[RecruiterIdentitySchema])
async def list_recruiter_identities(
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> List[RecruiterIdentitySchema]:
    return await container.admin_intel_repo.list_recruiters()


@router.patch("/admin/intel/recruiters/{recruiter_id}", response_model=RecruiterIdentitySchema)
async def update_recruiter_identity(
    recruiter_id: str,
    payload: RecruiterIdentityUpdateRequest,
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> RecruiterIdentitySchema:
    await enforce_permission(actor, "case_investigation", container)
    updated = await container.admin_intel_repo.update_recruiter(
        recruiter_id, payload, actor.full_name
    )
    if updated is None:
        raise HTTPException(status_code=404, detail="Recruiter verification dossier not found.")
    await container.admin_intel_repo.append_audit_log(
        actor_id=actor.id,
        actor_name=actor.full_name,
        action="RECRUITER_VERIFICATION_UPDATED",
        target_type="recruiter",
        target_id=recruiter_id,
        updated_value=updated.status,
    )
    return updated


# -------- Case Management & The Black Box --------

@router.get("/admin/intel/cases", response_model=List[InvestigationCaseSchema])
async def list_cases(
    status_filter: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    q: Optional[str] = Query(default=None, max_length=120),
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> List[InvestigationCaseSchema]:
    items = await container.admin_intel_repo.list_cases()
    if status_filter and status_filter != "all":
        items = [c for c in items if c.status.lower() == status_filter.lower()]
    if severity and severity != "all":
        items = [c for c in items if c.severity.lower() == severity.lower()]
    if q:
        ql = q.lower()
        items = [
            c
            for c in items
            if ql in c.case_id.lower()
            or ql in c.job_title.lower()
            or ql in c.company_name.lower()
            or ql in c.assigned_investigator.lower()
        ]
    return items


@router.post("/admin/intel/cases", response_model=InvestigationCaseSchema, status_code=status.HTTP_201_CREATED)
async def create_case(
    payload: CaseCreateRequest,
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> InvestigationCaseSchema:
    await enforce_permission(actor, "case_investigation", container)
    created = await container.admin_intel_repo.create_case(payload, actor.full_name)
    await container.admin_intel_repo.append_audit_log(
        actor_id=actor.id,
        actor_name=actor.full_name,
        action="CASE_CREATED",
        target_type="case",
        target_id=created.case_id,
        updated_value=f"{created.severity} - {created.job_title}",
    )
    return created


@router.patch("/admin/intel/cases/{case_id}", response_model=InvestigationCaseSchema)
async def update_case(
    case_id: str,
    payload: CaseUpdateRequest,
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> InvestigationCaseSchema:
    await enforce_permission(actor, "case_investigation", container)
    updated, prev = await container.admin_intel_repo.update_case(
        case_id, payload, actor.full_name
    )
    if updated is None:
        raise HTTPException(status_code=404, detail="Case not found.")
    await container.admin_intel_repo.append_audit_log(
        actor_id=actor.id,
        actor_name=actor.full_name,
        action="CASE_UPDATED",
        target_type="case",
        target_id=case_id,
        previous_value=prev,
        updated_value=f"status={updated.status}, severity={updated.severity}",
    )
    return updated


@router.post("/admin/intel/cases/{case_id}/notes", response_model=InvestigationCaseSchema)
async def add_case_note(
    case_id: str,
    payload: CaseNoteCreateRequest,
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> InvestigationCaseSchema:
    await enforce_permission(actor, "case_investigation", container)
    updated = await container.admin_intel_repo.add_case_note(
        case_id, payload, actor.full_name
    )
    if updated is None:
        raise HTTPException(status_code=404, detail="Case not found.")
    await container.admin_intel_repo.append_audit_log(
        actor_id=actor.id,
        actor_name=actor.full_name,
        action="CASE_NOTE_ADDED",
        target_type="case",
        target_id=case_id,
    )
    return updated


@router.post("/admin/intel/cases/{case_id}/evidence", response_model=InvestigationCaseSchema)
async def add_case_evidence(
    case_id: str,
    payload: CaseEvidenceCreateRequest,
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> InvestigationCaseSchema:
    await enforce_permission(actor, "case_investigation", container)
    updated = await container.admin_intel_repo.add_case_evidence(
        case_id, payload, actor.full_name
    )
    if updated is None:
        raise HTTPException(status_code=404, detail="Case not found.")
    await container.admin_intel_repo.append_audit_log(
        actor_id=actor.id,
        actor_name=actor.full_name,
        action="CASE_EVIDENCE_ATTACHED",
        target_type="case",
        target_id=case_id,
        updated_value=payload.label,
    )
    return updated


@router.get("/admin/intel/black-box/{item_id}", response_model=BlackBoxDossierResponse)
async def get_black_box_dossier(
    item_id: str,
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> BlackBoxDossierResponse:
    dossier = await container.admin_intel_service.get_black_box_dossier(item_id)
    if dossier is None:
        raise HTTPException(status_code=404, detail="Forensic target record not found.")
    return dossier


# -------- AI Decision Room, Salary Intelligence, Evaluation Studio, Forecasting, Rules --------

@router.get("/admin/intel/ai-decisions")
async def list_ai_decisions(
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> dict:
    return await container.admin_intel_service.get_ai_decisions()


@router.post("/admin/intel/ai-decisions/{analysis_id}/review")
async def review_ai_decision(
    analysis_id: str,
    payload: AiDecisionReviewRequest,
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> dict:
    await enforce_permission(actor, "ai_evaluation", container)
    return await container.admin_intel_service.review_ai_decision(
        analysis_id, payload, actor_id=actor.id, actor_name=actor.full_name
    )


@router.get("/admin/intel/salary-benchmarks", response_model=List[SalaryBenchmarkEntrySchema])
async def list_salary_benchmarks(
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> List[SalaryBenchmarkEntrySchema]:
    return await container.admin_intel_service.list_salary_benchmarks()


@router.post("/admin/intel/salary-benchmarks", response_model=SalaryBenchmarkEntrySchema, status_code=status.HTTP_201_CREATED)
async def add_salary_benchmark(
    payload: SalaryBenchmarkUpsertRequest,
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> SalaryBenchmarkEntrySchema:
    await enforce_permission(actor, "salary_benchmarks", container)
    return await container.admin_intel_service.upsert_salary_benchmark(
        payload, actor_id=actor.id, actor_name=actor.full_name
    )


@router.delete("/admin/intel/salary-benchmarks/{benchmark_id}")
async def delete_salary_benchmark(
    benchmark_id: str,
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> dict:
    await enforce_permission(actor, "salary_benchmarks", container)
    ok = await container.admin_intel_repo.delete_custom_benchmark(benchmark_id)
    if not ok:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only custom added benchmarks can be deleted; built-in curated entries are read-only.",
        )
    await container.admin_intel_repo.append_audit_log(
        actor_id=actor.id,
        actor_name=actor.full_name,
        action="DELETED_SALARY_BENCHMARK",
        target_type="salary_benchmark",
        target_id=benchmark_id,
    )
    return {"deleted": True, "benchmark_id": benchmark_id}


@router.get("/admin/intel/salary-anomalies")
async def list_salary_anomalies(
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> dict:
    return await container.admin_intel_service.get_salary_anomalies()


@router.get("/admin/intel/evaluations", response_model=List[EvalSampleSchema])
async def list_eval_samples(
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> List[EvalSampleSchema]:
    return await container.admin_intel_repo.list_eval_samples()


@router.post("/admin/intel/evaluations", response_model=EvalSampleSchema, status_code=status.HTTP_201_CREATED)
async def add_eval_sample(
    payload: EvalSampleCreateRequest,
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> EvalSampleSchema:
    await enforce_permission(actor, "ai_evaluation", container)
    sample = await container.admin_intel_repo.add_eval_sample(payload, origin="live")
    await container.admin_intel_repo.append_audit_log(
        actor_id=actor.id,
        actor_name=actor.full_name,
        action="ADDED_EVAL_SAMPLE",
        target_type="ai_evaluation",
        target_id=sample.sample_id,
        updated_value=sample.expected_label,
    )
    return sample


@router.post("/admin/intel/evaluations/run")
async def run_evaluation_suite(
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> dict:
    await enforce_permission(actor, "ai_evaluation", container)
    return await container.admin_intel_service.run_evaluation(
        actor_id=actor.id, actor_name=actor.full_name
    )


@router.get("/admin/intel/forecasting")
async def get_threat_forecasting(
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> dict:
    return await container.admin_intel_service.get_threat_forecasting()


@router.get("/admin/intel/rules", response_model=List[DetectionRuleSchema])
async def list_detection_rules(
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> List[DetectionRuleSchema]:
    return await container.admin_intel_repo.list_rules()


@router.post("/admin/intel/rules", response_model=DetectionRuleSchema, status_code=status.HTTP_201_CREATED)
async def create_detection_rule(
    payload: DetectionRuleCreateRequest,
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> DetectionRuleSchema:
    await enforce_permission(actor, "system_configuration", container)
    created = await container.admin_intel_repo.create_rule(payload, actor.full_name)
    await container.admin_intel_repo.append_audit_log(
        actor_id=actor.id,
        actor_name=actor.full_name,
        action="CREATED_DETECTION_RULE",
        target_type="detection_rule",
        target_id=created.rule_id,
        updated_value=created.name,
    )
    return created


@router.patch("/admin/intel/rules/{rule_id}", response_model=DetectionRuleSchema)
async def update_detection_rule(
    rule_id: str,
    payload: DetectionRuleUpdateRequest,
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> DetectionRuleSchema:
    await enforce_permission(actor, "system_configuration", container)
    updated = await container.admin_intel_repo.update_rule(
        rule_id, payload, actor.full_name
    )
    if updated is None:
        raise HTTPException(status_code=404, detail="Detection rule not found.")
    await container.admin_intel_repo.append_audit_log(
        actor_id=actor.id,
        actor_name=actor.full_name,
        action="UPDATED_DETECTION_RULE",
        target_type="detection_rule",
        target_id=rule_id,
        updated_value=f"enabled={updated.enabled}, severity={updated.severity}, weight={updated.score_weight}",
    )
    return updated


# -------- Student Protection: Community Moderation, Incidents, Safety Alerts --------

@router.post("/admin/intel/community-reports/{report_id}/moderate")
async def moderate_community_report(
    report_id: str,
    payload: CommunityReportModerationRequest,
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> dict:
    await enforce_permission(actor, "community_moderation", container)
    try:
        return await container.admin_intel_service.moderate_community_report(
            report_id, payload, actor_id=actor.id, actor_name=actor.full_name
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/admin/intel/incidents", response_model=List[StudentIncidentSchema])
async def list_student_incidents(
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> List[StudentIncidentSchema]:
    return await container.admin_intel_repo.list_incidents()


@router.patch("/admin/intel/incidents/{incident_id}", response_model=StudentIncidentSchema)
async def update_student_incident(
    incident_id: str,
    payload: StudentIncidentUpdateRequest,
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> StudentIncidentSchema:
    await enforce_permission(actor, "community_moderation", container)
    updated = await container.admin_intel_repo.update_incident(incident_id, payload)
    if updated is None:
        raise HTTPException(status_code=404, detail="Incident record not found.")
    await container.admin_intel_repo.append_audit_log(
        actor_id=actor.id,
        actor_name=actor.full_name,
        action="INCIDENT_UPDATED",
        target_type="student_incident",
        target_id=incident_id,
        updated_value=f"{updated.status} ({updated.priority})",
    )
    return updated


@router.get("/admin/intel/alerts", response_model=List[SafetyAlertSchema])
async def list_admin_alerts(
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> List[SafetyAlertSchema]:
    return await container.admin_intel_repo.list_alerts(only_published=False)


@router.post("/admin/intel/alerts", response_model=SafetyAlertSchema, status_code=status.HTTP_201_CREATED)
async def create_safety_alert(
    payload: SafetyAlertCreateRequest,
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> SafetyAlertSchema:
    await enforce_permission(actor, "safety_alerts", container)
    created = await container.admin_intel_repo.create_alert(
        payload, actor.full_name, origin="live"
    )
    await container.admin_intel_repo.append_audit_log(
        actor_id=actor.id,
        actor_name=actor.full_name,
        action="PUBLISHED_SAFETY_ALERT",
        target_type="safety_alert",
        target_id=created.alert_id,
        updated_value=created.severity,
    )
    return created


@router.patch("/admin/intel/alerts/{alert_id}", response_model=SafetyAlertSchema)
async def update_safety_alert(
    alert_id: str,
    payload: SafetyAlertUpdateRequest,
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> SafetyAlertSchema:
    await enforce_permission(actor, "safety_alerts", container)
    updated = await container.admin_intel_repo.update_alert(alert_id, payload)
    if updated is None:
        raise HTTPException(status_code=404, detail="Safety alert not found.")
    await container.admin_intel_repo.append_audit_log(
        actor_id=actor.id,
        actor_name=actor.full_name,
        action="UPDATED_SAFETY_ALERT",
        target_type="safety_alert",
        target_id=alert_id,
        updated_value=updated.status,
    )
    return updated


# -------- System Control: Security & Permissions, Immutable Audit Logs, System Health --------

@router.get("/admin/intel/security")
async def get_security_overview(
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> dict:
    policies = await container.admin_intel_repo.list_role_policies()
    events = await container.admin_intel_repo.list_security_events()
    return {
        "policies": [p.model_dump(mode="json") for p in policies],
        "events": [e.model_dump(mode="json") for e in events],
        "active_actor": {"id": actor.id, "role_tier": actor.role_tier},
    }


@router.patch("/admin/intel/security/policies/{role_tier}", response_model=RolePolicySchema)
async def update_security_policy(
    role_tier: str,
    payload: PermissionRoleUpdateRequest,
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> RolePolicySchema:
    if actor.role_tier != "super_admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Super Admin accounts can modify RBAC permission matrices.",
        )
    if role_tier == "super_admin":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Super Admin permissions cannot be locked out.",
        )
    updated = await container.admin_intel_repo.update_role_policy(role_tier, payload)
    if updated is None:
        raise HTTPException(status_code=404, detail="Role policy not found.")
    await container.admin_intel_repo.append_audit_log(
        actor_id=actor.id,
        actor_name=actor.full_name,
        action="UPDATED_ROLE_POLICY",
        target_type="rbac_policy",
        target_id=role_tier,
        updated_value=str(updated.permissions),
    )
    return updated


@router.get("/admin/intel/audit-logs", response_model=List[AuditLogSchema])
async def list_audit_logs(
    q: Optional[str] = Query(default=None, max_length=120),
    action: Optional[str] = Query(default=None, max_length=80),
    limit: int = Query(default=100, ge=1, le=500),
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> List[AuditLogSchema]:
    return await container.admin_intel_repo.list_audit_logs(q=q, action=action, limit=limit)


@router.get("/admin/intel/system-health")
async def get_system_health_telemetry(
    actor: UserPublicProfile = Depends(require_admin_actor),
    container: AppContainer = Depends(get_container),
) -> dict:
    artifact = container.model_loader.get_artifact()
    db_status = container.db_manager.get_status()
    req_metrics = runtime_metrics.snapshot()
    return {
        "api": {
            "status": "online",
            "version": container.settings.APP_VERSION,
            "environment": container.settings.ENVIRONMENT,
            **req_metrics,
        },
        "database": db_status,
        "ml_runtime": {
            "model_name": artifact.model_name,
            "model_status": artifact.model_status,
            "is_demo_fallback": artifact.is_demo_fallback,
            "supports_predict_proba": artifact.supports_predict_proba,
        },
        "external_services": {
            "url_fetch_enabled": container.settings.ALLOW_URL_FETCH,
            "external_verification_enabled": container.settings.ENABLE_EXTERNAL_VERIFICATION,
            "adzuna_configured": bool(container.settings.ADZUNA_APP_ID and container.settings.ADZUNA_APP_KEY),
            "opencorporates_configured": bool(container.settings.OPENCORPORATES_API_TOKEN),
            "clearbit_configured": bool(container.settings.CLEARBIT_API_KEY),
        },
    }
