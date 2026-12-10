"""Core orchestration service for job fraud analysis, history, dashboard, and reports."""

import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from app.core.config import Settings
from app.database.models import AnalysisRepository, ReportRepository
from app.ml.model_loader import ModelLoader
from app.ml.predictor import MLPredictor, PredictionResult
from app.ml.preprocessing import parse_raw_text_to_job_request
from app.schemas.analysis import (
    DashboardHistoryResponse,
    DashboardStatsResponse,
    JobAnalysisResponse,
    ModelStatusInfo,
    PredictionLabel,
    RiskLevel,
    SuspiciousIndicator,
)
from app.schemas.job import JobAnalysisRequest, RawTextAnalysisRequest
from app.schemas.report import (
    ReportCreateRequest,
    ReportListResponse,
    ReportResponse,
)
from app.services.explanation_service import ExplanationService
from app.services.risk_service import RiskService

VERIFICATION_BOUNDARY_NOTE = (
    "Detected indicators are automated pattern-based risk signals and/or uncalibrated "
    "model outputs. They are not independently verified facts about the company, "
    "recruiter identity, or external application URLs."
)


class AnalysisService:
    """Coordinates ML prediction, heuristic risk analysis, explainability, and storage."""

    def __init__(
        self,
        *,
        settings: Settings,
        model_loader: ModelLoader,
        predictor: MLPredictor,
        risk_service: RiskService,
        explanation_service: ExplanationService,
        analysis_repo: AnalysisRepository,
        report_repo: ReportRepository,
    ) -> None:
        self.settings = settings
        self.model_loader = model_loader
        self.predictor = predictor
        self.risk_service = risk_service
        self.explanation_service = explanation_service
        self.analysis_repo = analysis_repo
        self.report_repo = report_repo

    @staticmethod
    def _determine_risk_level(score: int) -> RiskLevel:
        if score >= 65:
            return RiskLevel.HIGH
        if score >= 30:
            return RiskLevel.MEDIUM
        return RiskLevel.LOW

    def _combine_risk_score(
        self,
        *,
        heuristic_score: int,
        prediction_result: PredictionResult,
    ) -> int:
        """Compute bounded 0-100 risk index without representing raw score as calibrated probability."""
        if prediction_result.is_demo_fallback or prediction_result.raw_score is None:
            return int(max(0, min(100, heuristic_score)))

        ml_score_100 = int(round(prediction_result.raw_score * 100.0))
        # Blend ML signal with deterministic heuristic warning signs
        blended = int(round(0.6 * ml_score_100 + 0.4 * heuristic_score))
        # Ensure high-severity heuristic signals (e.g., fee demands) are never masked
        combined = max(blended, heuristic_score)
        return int(max(0, min(100, combined)))

    @staticmethod
    def _generate_recommendations(
        indicators: List[SuspiciousIndicator],
        risk_level: RiskLevel,
        job: JobAnalysisRequest,
    ) -> List[str]:
        recommendations: List[str] = []
        categories = {ind.category for ind in indicators}

        if categories & {"registration_fee", "security_deposit", "upfront_payment"}:
            recommendations.append(
                "Do not pay any registration fee, security deposit, training charge, or "
                "equipment advance—legitimate employers do not charge candidates to apply or onboard."
            )
        if "unusual_application_requirements" in categories:
            recommendations.append(
                "Never share bank details, OTPs, Aadhaar/PAN, SSN, or passport copies "
                "before verifying an official offer through trusted corporate channels."
            )
        if "unusual_application_channel" in categories:
            recommendations.append(
                "Avoid sharing personal documents or completing interviews exclusively via "
                "WhatsApp, Telegram, or shortened links."
            )
        if "recruiter_email" in categories or "missing_company_info" in categories:
            recommendations.append(
                "Verify the recruiter's identity by cross-checking the role on the employer's "
                "official website careers page or contacting their official corporate domain."
            )
        if "salary_anomaly" in categories or "unrealistic_wfh_promise" in categories:
            recommendations.append(
                "Compare the offered compensation and working hours against typical industry "
                "benchmarks for similar roles."
            )
        if job.application_url and job.application_url.lower().startswith("http://"):
            recommendations.append(
                "Be cautious submitting data on non-HTTPS links; look for an official HTTPS "
                "application portal."
            )

        if risk_level == RiskLevel.LOW and not recommendations:
            recommendations.append(
                "No obvious fraud patterns were detected, but always confirm the job listing "
                "on the company's official website before sharing sensitive personal documents."
            )
        else:
            recommendations.append(
                "If this posting asked for money or sensitive credentials, consider submitting "
                "a report via /api/v1/reports to warn other job seekers."
            )
        return recommendations

    async def analyze_job(self, job: JobAnalysisRequest) -> JobAnalysisResponse:
        """Execute full fraud analysis pipeline for a structured job posting."""
        artifact = self.model_loader.get_artifact()
        prediction_result = self.predictor.predict(job)
        risk_assessment = self.risk_service.analyze(job)

        fraud_risk_score = self._combine_risk_score(
            heuristic_score=risk_assessment.risk_score,
            prediction_result=prediction_result,
        )
        risk_level = self._determine_risk_level(fraud_risk_score)
        final_prediction = (
            PredictionLabel.POTENTIALLY_FRAUDULENT
            if fraud_risk_score >= self.settings.FRAUD_PREDICTION_THRESHOLD
            else PredictionLabel.GENUINE
        )

        explanation_text, explainability = self.explanation_service.explain(
            prediction_result=prediction_result,
            artifact=artifact,
            indicators=risk_assessment.indicators,
            final_prediction=final_prediction,
            fraud_risk_score=fraud_risk_score,
        )
        recommendations = self._generate_recommendations(
            risk_assessment.indicators, risk_level, job
        )

        calibration_note = (
            "Demo fallback mode active: score is derived strictly from heuristic risk rules "
            "and is not an ML probability."
            if prediction_result.is_demo_fallback
            else (
                "Raw ML score is an uncalibrated model output combined with heuristic checks; "
                "it does not represent a verified fraud probability."
            )
        )

        analysis_id = f"ana_{uuid.uuid4().hex[:16]}"
        created_at = datetime.now(timezone.utc)

        response = JobAnalysisResponse(
            analysis_id=analysis_id,
            created_at=created_at,
            job_title=job.job_title,
            company_name=job.company_name,
            prediction=final_prediction,
            fraud_risk_score=fraud_risk_score,
            risk_level=risk_level,
            suspicious_indicators=risk_assessment.indicators,
            verification_boundary_note=VERIFICATION_BOUNDARY_NOTE,
            explanation=explanation_text,
            explainability=explainability,
            recommendations=recommendations,
            model_name=prediction_result.model_name,
            model_status=prediction_result.model_status,
            model_info=ModelStatusInfo(
                model_name=prediction_result.model_name,
                model_status=prediction_result.model_status,
                is_demo_fallback=prediction_result.is_demo_fallback,
                raw_model_score=prediction_result.raw_score,
                score_calibration_note=calibration_note,
            ),
            storage_mode=self.analysis_repo.db_manager.storage_mode,
        )

        storage_mode = await self.analysis_repo.save_analysis(
            response,
            input_summary={
                "has_company_name": bool(job.company_name),
                "has_recruiter_email": bool(job.recruiter_email),
                "has_application_url": bool(job.application_url),
                "employment_type": job.employment_type,
                "location": job.location,
            },
        )
        response.storage_mode = storage_mode
        return response

    async def analyze_raw_text(
        self, payload: RawTextAnalysisRequest
    ) -> JobAnalysisResponse:
        """Parse unstructured job posting text and run the full analysis pipeline."""
        structured_request = parse_raw_text_to_job_request(
            payload.raw_text, source_hint=payload.source_hint
        )
        return await self.analyze_job(structured_request)

    async def get_analysis(self, analysis_id: str) -> Optional[JobAnalysisResponse]:
        """Retrieve a previously stored job analysis by ID."""
        return await self.analysis_repo.get_analysis_by_id(analysis_id)

    async def get_dashboard_stats(self) -> DashboardStatsResponse:
        """Return aggregated dashboard statistics strictly from stored records."""
        stats = await self.analysis_repo.get_aggregated_stats()
        total_reports = await self.report_repo.count_reports()

        data_note = (
            "No analyses recorded yet; counts reflect actual empty storage."
            if stats["total_analyses"] == 0
            else f"Computed from {stats['total_analyses']} stored analysis record(s)."
        )

        return DashboardStatsResponse(
            total_analyses=stats["total_analyses"],
            fraudulent_count=stats["fraudulent_count"],
            genuine_count=stats["genuine_count"],
            risk_level_distribution=stats["risk_level_distribution"],
            average_risk_score=stats["average_risk_score"],
            top_indicator_categories=stats["top_indicator_categories"],
            total_reports=total_reports,
            storage_mode=stats["storage_mode"],
            data_note=data_note,
        )

    async def get_dashboard_history(
        self,
        *,
        limit: int = 20,
        offset: int = 0,
        risk_level: Optional[RiskLevel] = None,
    ) -> DashboardHistoryResponse:
        """Return paginated analysis history records."""
        total, items, storage_mode = await self.analysis_repo.get_history(
            limit=limit, offset=offset, risk_level=risk_level
        )
        return DashboardHistoryResponse(
            total=total,
            limit=limit,
            offset=offset,
            storage_mode=storage_mode,
            items=items,
        )

    async def submit_report(self, payload: ReportCreateRequest) -> ReportResponse:
        """Persist a user-submitted fraudulent job report."""
        report_id = f"rep_{uuid.uuid4().hex[:16]}"
        created_at = datetime.now(timezone.utc)
        storage_mode = self.report_repo.db_manager.storage_mode

        report = ReportResponse(
            report_id=report_id,
            analysis_id=payload.analysis_id,
            job_title=payload.job_title,
            company_name=payload.company_name,
            recruiter_email=payload.recruiter_email,
            application_url=payload.application_url,
            report_reason=payload.report_reason,
            details=payload.details,
            reporter_role=payload.reporter_role,
            status="submitted",
            created_at=created_at,
            storage_mode=storage_mode,
        )
        actual_mode = await self.report_repo.save_report(report)
        report.storage_mode = actual_mode
        return report

    async def list_reports(
        self,
        *,
        limit: int = 20,
        offset: int = 0,
        report_reason: Optional[str] = None,
    ) -> ReportListResponse:
        """Return paginated user-submitted fraud reports."""
        total, reports, storage_mode = await self.report_repo.list_reports(
            limit=limit, offset=offset, report_reason=report_reason
        )
        return ReportListResponse(
            total=total,
            limit=limit,
            offset=offset,
            storage_mode=storage_mode,
            reports=reports,
        )

