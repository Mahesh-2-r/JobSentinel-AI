"""Core orchestration service for job fraud analysis."""

import uuid
from datetime import datetime, timezone
from typing import List, Optional

from app.core.config import Settings
from app.db.repositories.analysis_repo import AnalysisRepository
from app.db.repositories.platform_repo import PlatformRepository
from app.ml.model_loader import ModelLoader
from app.ml.predictor import MLPredictor, PredictionResult
from app.ml.preprocessing import parse_raw_text_to_job_request
from app.schemas.analysis import (
    JobAnalysisResponse,
    ModelStatusInfo,
    PredictionLabel,
    RiskLevel,
    SuspiciousIndicator,
)
from app.schemas.job import JobAnalysisRequest, RawTextAnalysisRequest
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
        platform_repo: Optional[PlatformRepository] = None,
    ) -> None:
        self.settings = settings
        self.model_loader = model_loader
        self.predictor = predictor
        self.risk_service = risk_service
        self.explanation_service = explanation_service
        self.analysis_repo = analysis_repo
        self.platform_repo = platform_repo

    @staticmethod
    def _determine_risk_level(score: int, high_thresh: int = 65, med_thresh: int = 30) -> RiskLevel:
        if score >= high_thresh:
            return RiskLevel.HIGH
        if score >= med_thresh:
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
        blended = int(round(0.6 * ml_score_100 + 0.4 * heuristic_score))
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
        runtime_cfg = self.platform_repo.get_admin_settings_sync() if self.platform_repo is not None else None
        high_thresh = runtime_cfg.high_risk_threshold if runtime_cfg is not None else 65
        med_thresh = runtime_cfg.medium_risk_threshold if runtime_cfg is not None else 30
        pred_thresh = runtime_cfg.fraud_prediction_threshold if runtime_cfg is not None else self.settings.FRAUD_PREDICTION_THRESHOLD
        risk_level = self._determine_risk_level(fraud_risk_score, high_thresh, med_thresh)
        final_prediction = (
            PredictionLabel.POTENTIALLY_FRAUDULENT
            if fraud_risk_score >= pred_thresh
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
    async def get_analysis(self, analysis_id: str) -> Optional[JobAnalysisResponse]:
        """Retrieve a previously stored job analysis by ID."""
        return await self.analysis_repo.get_analysis_by_id(analysis_id)

    async def delete_analysis(self, analysis_id: str) -> bool:
        """Delete a previously stored job analysis by ID."""
        return await self.analysis_repo.delete_analysis(analysis_id)
