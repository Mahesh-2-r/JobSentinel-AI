"""Module 5: Modular orchestrator coordinating ML inference, salary check, trust graph, and scam evidence."""

import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from app.core.config import Settings
from app.db.repositories.analysis_repo import AnalysisRepository
from app.db.repositories.platform_repo import PlatformRepository
from app.schemas.analysis import (
    DataSourceRecord,
    JobAnalysisResponse,
    ModelAssessmentSummary,
    OverallAssessmentTier,
    PredictionLabel,
    RiskLevel,
    SuspiciousIndicator,
)
from app.schemas.job import JobAnalysisRequest, RawTextAnalysisRequest
from app.ml.preprocessing import parse_raw_text_to_job_request
from app.services.model_inference import ModelInferenceService
from app.services.recruiter_trust_graph import RecruiterTrustGraphService
from app.services.risk_service import RiskService, _GENERIC_COMPANY_NAMES
from app.services.salary_reality import SalaryRealityService
from app.services.scam_evidence import ScamEvidenceService

VERIFICATION_BOUNDARY_NOTE = (
    "Detected indicators are automated pattern-based risk signals and/or uncalibrated "
    "model outputs. They are not independently verified facts about the company, "
    "recruiter identity, or external application URLs."
)


class AnalysisOrchestrator:
    """Executes all JobSentinel AI intelligence modules cleanly and transparently."""

    def __init__(
        self,
        *,
        settings: Settings,
        model_inference: ModelInferenceService,
        risk_service: RiskService,
        salary_service: SalaryRealityService,
        trust_graph_service: RecruiterTrustGraphService,
        scam_evidence_service: ScamEvidenceService,
        analysis_repo: AnalysisRepository,
        platform_repo: Optional[PlatformRepository] = None,
    ) -> None:
        self.settings = settings
        self.model_inference = model_inference
        self.risk_service = risk_service
        self.salary_service = salary_service
        self.trust_graph_service = trust_graph_service
        self.scam_evidence_service = scam_evidence_service
        self.analysis_repo = analysis_repo
        self.platform_repo = platform_repo

    @staticmethod
    def _determine_risk_level(score: int, high_thresh: int = 65, med_thresh: int = 30) -> RiskLevel:
        if score >= high_thresh:
            return RiskLevel.HIGH
        if score >= med_thresh:
            return RiskLevel.MEDIUM
        return RiskLevel.LOW

    @staticmethod
    def _combine_risk_score(*, heuristic_score: int, raw_ml_score: Optional[float], is_demo_fallback: bool) -> int:
        """Preserve meaningful risk score without averaging unrelated salary/missing-info numbers."""
        if is_demo_fallback or raw_ml_score is None:
            return int(max(0, min(100, heuristic_score)))
        ml_score_100 = int(round(raw_ml_score * 100.0))
        blended = int(round(0.6 * ml_score_100 + 0.4 * heuristic_score))
        combined = max(blended, heuristic_score)
        return int(max(0, min(100, combined)))

    @staticmethod
    def _build_sanitized_submitted_input(job: JobAnalysisRequest) -> Dict[str, Any]:
        """Return safe posting metadata snapshot for re-scan workflows (no credentials/secrets)."""
        return {
            "jobTitle": job.job_title,
            "companyName": job.company_name or "",
            "jobDescription": job.job_description,
            "jobUrl": job.application_url or "",
            "companyWebsite": job.company_website or "",
            "location": job.location or "",
            "employmentType": job.employment_type or "",
            "salaryOffered": job.salary or "",
            "salaryPeriod": job.salary_period or "",
            "workingHoursPerWeek": job.working_hours_per_week,
            "recruiterName": job.recruiter_name or "",
            "recruiterEmail": job.recruiter_email or "",
            "recruiterPhone": job.recruiter_phone or "",
            "industry": job.industry or "",
            "workMode": job.work_mode or "",
            "experienceRequired": job.experience_required or "",
            "requiredSkills": job.required_skills or [],
            "educationRequired": job.education_required or "",
            "companySize": job.company_size or "",
            "benefits": job.benefits or "",
            "askedForFee": job.asked_for_fee or "unknown",
            "identityDocsRequested": job.identity_docs_requested or "unknown",
            "communicationChannel": job.communication_channel or "unknown",
            "interviewConducted": job.interview_conducted or "unknown",
            "guaranteedEmployment": job.guaranteed_employment or "unknown",
            "submissionMode": job.submission_mode or "paste",
        }

    async def analyze_job(
        self,
        job: JobAnalysisRequest,
        *,
        owner_user_id: Optional[str] = None,
    ) -> JobAnalysisResponse:
        # 1-2. Run Adaption / AutoScientist ML model separately without modifying or bypassing it
        ml_bundle = self.model_inference.run_inference(job)

        # 3. Core rule risk signals (missing info / personal email remain bounded below fraud threshold)
        risk_assessment = self.risk_service.analyze(job)

        # 4. Module 1: Salary Reality Check
        salary_reality = self.salary_service.analyze(job)

        # 5. Module 2: Recruitment Trust Graph
        trust_graph = await self.trust_graph_service.analyze(job)

        # 6. Module 3: Scam Evidence Breakdown
        scam_evidence = self.scam_evidence_service.analyze(
            job=job,
            indicators=risk_assessment.indicators,
            salary_reality=salary_reality,
            trust_graph=trust_graph,
        )

        # Incorporate matched community fraud reports strictly when corroborated (never from missing info or high salary alone)
        report_boost = 22 if any(e.relationship == "matches_report" for e in trust_graph.edges) else 0
        # Incorporate direct fee or ID-theft triggers discovered by ScamEvidenceService if not already counted in RiskService
        extra_direct_boost = 0
        if any(i.incident_key == "fee_request" for i in scam_evidence.items) and not any(
            ind.code in {
                "REGISTRATION_FEE_MENTION",
                "SECURITY_DEPOSIT_MENTION",
                "UPFRONT_PAYMENT_REQUEST",
                "APPLICANT_REPORTED_FEE",
            }
            for ind in risk_assessment.indicators
        ):
            extra_direct_boost += 45
        if any(i.incident_key == "identity_documents" for i in scam_evidence.items) and not any(
            ind.code in {"SENSITIVE_PII_UPFRONT", "APPLICANT_REPORTED_ID_DOCS"}
            for ind in risk_assessment.indicators
        ):
            extra_direct_boost += 25

        effective_heuristic_score = int(
            min(100, risk_assessment.risk_score + report_boost + extra_direct_boost)
        )

        # Composite score strictly respects ML inference + genuine risk evidence
        fraud_risk_score = self._combine_risk_score(
            heuristic_score=effective_heuristic_score,
            raw_ml_score=ml_bundle.prediction_result.raw_score,
            is_demo_fallback=ml_bundle.prediction_result.is_demo_fallback,
        )

        runtime_cfg = (
            self.platform_repo.get_admin_settings_sync()
            if self.platform_repo is not None
            else None
        )
        high_thresh = runtime_cfg.high_risk_threshold if runtime_cfg is not None else 65
        med_thresh = runtime_cfg.medium_risk_threshold if runtime_cfg is not None else 30
        pred_thresh = (
            runtime_cfg.fraud_prediction_threshold
            if runtime_cfg is not None
            else self.settings.FRAUD_PREDICTION_THRESHOLD
        )

        risk_level = self._determine_risk_level(fraud_risk_score, high_thresh, med_thresh)
        final_prediction = (
            PredictionLabel.POTENTIALLY_FRAUDULENT
            if fraud_risk_score >= pred_thresh
            else PredictionLabel.GENUINE
        )

        # Determine plain-language concern tier & uncertainty communication
        company_clean = (job.company_name or "").strip()
        missing_company = not company_clean or company_clean.lower() in _GENERIC_COMPANY_NAMES
        missing_salary = (salary_reality.status == "Insufficient Benchmark Data") and not (job.salary or "").strip()
        missing_contact = not (job.recruiter_email or "").strip() and not (job.company_website or "").strip() and not (job.application_url or "").strip()
        no_warning_signals = (
            scam_evidence.direct_evidence_count == 0
            and scam_evidence.suspicious_indicator_count == 0
        )
        short_desc = len((job.job_description or "").strip()) < 160
        is_insufficient_evidence = bool(
            no_warning_signals
            and (
                (missing_company and missing_salary)
                or (missing_company and missing_contact and short_desc)
                or (missing_salary and missing_contact and short_desc)
            )
        )

        if is_insufficient_evidence:
            assessment_tier: OverallAssessmentTier = "Insufficient information"
            uncertainty_note: Optional[str] = (
                "Not enough verifiable employer or compensation details were supplied to assess this opportunity reliably. "
                "Missing information lowers certainty rather than indicating fraud."
            )
        elif risk_level == RiskLevel.HIGH or fraud_risk_score >= high_thresh:
            assessment_tier = "High concern"
            uncertainty_note = None
        elif risk_level == RiskLevel.MEDIUM or fraud_risk_score >= med_thresh:
            assessment_tier = "Moderate concern"
            uncertainty_note = None
        else:
            assessment_tier = "Low concern"
            uncertainty_note = (
                "No major fraud signals were detected, though some employer or recruiter details could not be independently confirmed."
                if trust_graph.unverified_count > 0
                else None
            )

        explanation_text, explainability = self.model_inference.build_explanation(
            bundle=ml_bundle,
            indicators=risk_assessment.indicators,
            final_prediction=final_prediction,
            fraud_risk_score=fraud_risk_score,
        )

        recommended_actions = self.scam_evidence_service.build_recommended_actions(
            job=job,
            risk_level=risk_level,
            evidence=scam_evidence,
            salary_reality=salary_reality,
            trust_graph=trust_graph,
        )

        # Backwards-compatible flat recommendations list combining Section E insights
        flat_recommendations: List[str] = [recommended_actions.payment_guidance]
        flat_recommendations.extend(recommended_actions.verify_items[:2])
        flat_recommendations.extend(recommended_actions.do_not_share[:1])
        if risk_level != RiskLevel.LOW:
            flat_recommendations.append(
                "If this posting asked for money or sensitive credentials, consider submitting a report via /api/v1/reports."
            )

        # Combined provenance list across all modules
        data_sources: List[DataSourceRecord] = []
        data_sources.extend(salary_reality.sources)
        data_sources.extend(trust_graph.verification_checks)

        model_assessment = ModelAssessmentSummary(
            classification=final_prediction,
            assessment_tier=assessment_tier,
            is_insufficient_evidence=is_insufficient_evidence,
            uncertainty_note=uncertainty_note,
            model_name=ml_bundle.model_info.model_name,
            model_status=ml_bundle.model_info.model_status,
            is_demo_fallback=ml_bundle.model_info.is_demo_fallback,
            raw_ml_score=ml_bundle.model_info.raw_model_score,
            heuristic_risk_score=effective_heuristic_score,
            composite_risk_score=fraud_risk_score,
            risk_score_meaningful=True,
            attribution_note=(
                "Heuristic fallback active (no trained AutoScientist .pkl loaded). The 0-100 indicator index summarizes deterministic fraud rules—not a calibrated fraud probability."
                if ml_bundle.model_info.is_demo_fallback
                else (
                    "Loaded Adaption/AutoScientist ML classifier executed separately from Salary Benchmarking and Trust Graph checks; scores are uncalibrated indicator indices, not probabilities."
                )
            ),
        )

        analysis_id = f"ana_{uuid.uuid4().hex[:16]}"
        created_at = datetime.now(timezone.utc)

        submitted_input = self._build_sanitized_submitted_input(job)

        response = JobAnalysisResponse(
            analysis_id=analysis_id,
            created_at=created_at,
            owner_user_id=owner_user_id,
            parent_analysis_id=job.parent_analysis_id,
            job_title=job.job_title,
            company_name=job.company_name,
            prediction=final_prediction,
            fraud_risk_score=fraud_risk_score,
            risk_level=risk_level,
            suspicious_indicators=risk_assessment.indicators,
            verification_boundary_note=VERIFICATION_BOUNDARY_NOTE,
            explanation=explanation_text,
            explainability=explainability,
            recommendations=flat_recommendations,
            model_name=ml_bundle.model_info.model_name,
            model_status=ml_bundle.model_info.model_status,
            model_info=ml_bundle.model_info,
            storage_mode=self.analysis_repo.db_manager.storage_mode,
            model_assessment=model_assessment,
            salary_reality=salary_reality,
            trust_graph=trust_graph,
            scam_evidence=scam_evidence,
            recommended_actions=recommended_actions,
            data_sources=data_sources,
            submitted_input=submitted_input,
        )

        storage_mode = await self.analysis_repo.save_analysis(
            response,
            input_summary={
                "has_company_name": bool(job.company_name),
                "has_recruiter_email": bool(job.recruiter_email),
                "has_application_url": bool(job.application_url),
                "has_company_website": bool(job.company_website),
                "employment_type": job.employment_type,
                "location": job.location,
                "industry": job.industry,
                "work_mode": job.work_mode,
                "salary_status": salary_reality.status,
            },
        )
        if owner_user_id and self.platform_repo is not None:
            await self.platform_repo.increment_user_scan_count(owner_user_id)
        response.storage_mode = storage_mode
        return response

    async def analyze_raw_text(
        self,
        payload: RawTextAnalysisRequest,
        *,
        owner_user_id: Optional[str] = None,
    ) -> JobAnalysisResponse:
        structured_request = parse_raw_text_to_job_request(
            payload.raw_text, source_hint=payload.source_hint
        )
        return await self.analyze_job(structured_request, owner_user_id=owner_user_id)

    async def get_analysis(self, analysis_id: str) -> Optional[JobAnalysisResponse]:
        return await self.analysis_repo.get_analysis_by_id(analysis_id)

    async def delete_analysis(self, analysis_id: str) -> bool:
        return await self.analysis_repo.delete_analysis(analysis_id)

