"""Core analysis service delegating to the modular AnalysisOrchestrator."""

from typing import Optional

from app.core.config import Settings
from app.db.repositories.analysis_repo import AnalysisRepository
from app.db.repositories.platform_repo import PlatformRepository
from app.db.repositories.report_repo import ReportRepository
from app.ml.model_loader import ModelLoader
from app.ml.predictor import MLPredictor
from app.schemas.analysis import JobAnalysisResponse
from app.schemas.job import JobAnalysisRequest, RawTextAnalysisRequest
from app.services.analysis_orchestrator import AnalysisOrchestrator, VERIFICATION_BOUNDARY_NOTE
from app.services.explanation_service import ExplanationService
from app.services.intelligence_cache import IntelligenceVerificationClient
from app.services.model_inference import ModelInferenceService
from app.services.recruiter_trust_graph import RecruiterTrustGraphService
from app.services.risk_service import RiskService
from app.services.salary_reality import SalaryRealityService
from app.services.scam_evidence import ScamEvidenceService

__all__ = ["AnalysisService", "VERIFICATION_BOUNDARY_NOTE"]


class AnalysisService:
    """Facade preserving existing route dependencies while orchestrating all intelligence modules."""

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
        report_repo: Optional[ReportRepository] = None,
        orchestrator: Optional[AnalysisOrchestrator] = None,
    ) -> None:
        self.settings = settings
        self.analysis_repo = analysis_repo

        if orchestrator is not None:
            self.orchestrator = orchestrator
        else:
            effective_report_repo = report_repo or ReportRepository(analysis_repo.db_manager)
            verification_client = IntelligenceVerificationClient(settings)
            model_inference = ModelInferenceService(
                model_loader=model_loader,
                predictor=predictor,
                explanation_service=explanation_service,
            )
            salary_service = SalaryRealityService()
            trust_graph_service = RecruiterTrustGraphService(
                settings=settings,
                verification_client=verification_client,
                report_repo=effective_report_repo,
            )
            scam_evidence_service = ScamEvidenceService()
            self.orchestrator = AnalysisOrchestrator(
                settings=settings,
                model_inference=model_inference,
                risk_service=risk_service,
                salary_service=salary_service,
                trust_graph_service=trust_graph_service,
                scam_evidence_service=scam_evidence_service,
                analysis_repo=analysis_repo,
                platform_repo=platform_repo,
            )

    async def analyze_job(
        self,
        job: JobAnalysisRequest,
        *,
        owner_user_id: Optional[str] = None,
    ) -> JobAnalysisResponse:
        """Execute full intelligence analysis pipeline for a structured job posting."""
        return await self.orchestrator.analyze_job(job, owner_user_id=owner_user_id)

    async def analyze_raw_text(
        self,
        payload: RawTextAnalysisRequest,
        *,
        owner_user_id: Optional[str] = None,
    ) -> JobAnalysisResponse:
        """Parse unstructured job posting text and run full intelligence analysis pipeline."""
        return await self.orchestrator.analyze_raw_text(payload, owner_user_id=owner_user_id)

    async def get_analysis(self, analysis_id: str) -> Optional[JobAnalysisResponse]:
        """Retrieve a previously stored job analysis by ID."""
        return await self.orchestrator.get_analysis(analysis_id)

    async def delete_analysis(self, analysis_id: str) -> bool:
        """Delete a previously stored job analysis by ID."""
        return await self.orchestrator.delete_analysis(analysis_id)
