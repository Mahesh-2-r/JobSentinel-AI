"""Application dependency injection container."""

from dataclasses import dataclass
from typing import Optional

from fastapi import FastAPI

from app.core.config import Settings, get_settings
from app.db.client import DatabaseManager
from app.db.repositories import AnalysisRepository, PlatformRepository, ReportRepository
from app.db.repositories.admin_intel_repo import AdminIntelRepository
from app.services.admin_intel_service import AdminIntelService
from app.ml.model_loader import ModelLoader
from app.ml.predictor import MLPredictor
from app.services.analysis_orchestrator import AnalysisOrchestrator
from app.services.analysis_service import AnalysisService
from app.services.dashboard_service import DashboardService
from app.services.explanation_service import ExplanationService
from app.services.intelligence_cache import IntelligenceVerificationClient
from app.services.model_inference import ModelInferenceService
from app.services.recruiter_trust_graph import RecruiterTrustGraphService
from app.services.report_service import ReportService
from app.services.risk_service import RiskService
from app.services.salary_reality import SalaryRealityService
from app.services.scam_evidence import ScamEvidenceService


@dataclass
class AppContainer:
    """Dependency container attached to FastAPI app.state."""

    settings: Settings
    db_manager: DatabaseManager
    model_loader: ModelLoader
    analysis_repo: AnalysisRepository
    report_repo: ReportRepository
    platform_repo: PlatformRepository
    analysis_service: AnalysisService
    dashboard_service: DashboardService
    dashboard_service: DashboardService
    report_service: ReportService
    admin_intel_repo: AdminIntelRepository
    admin_intel_service: AdminIntelService


def create_container(settings: Optional[Settings] = None) -> AppContainer:
    """Construct application services and repositories."""
    cfg = settings or get_settings()
    db_manager = DatabaseManager(cfg)
    model_loader = ModelLoader(cfg)
    model_loader.load()

    analysis_repo = AnalysisRepository(db_manager)
    report_repo = ReportRepository(db_manager)
    platform_repo = PlatformRepository(db_manager)
    predictor = MLPredictor(model_loader)
    risk_service = RiskService()
    explanation_service = ExplanationService(cfg)

    verification_client = IntelligenceVerificationClient(cfg)
    model_inference = ModelInferenceService(
        model_loader=model_loader,
        predictor=predictor,
        explanation_service=explanation_service,
    )
    salary_service = SalaryRealityService()
    trust_graph_service = RecruiterTrustGraphService(
        settings=cfg,
        verification_client=verification_client,
        report_repo=report_repo,
    )
    scam_evidence_service = ScamEvidenceService()
    orchestrator = AnalysisOrchestrator(
        settings=cfg,
        model_inference=model_inference,
        risk_service=risk_service,
        salary_service=salary_service,
        trust_graph_service=trust_graph_service,
        scam_evidence_service=scam_evidence_service,
        analysis_repo=analysis_repo,
        platform_repo=platform_repo,
    )

    analysis_service = AnalysisService(
        settings=cfg,
        model_loader=model_loader,
        predictor=predictor,
        risk_service=risk_service,
        explanation_service=explanation_service,
        analysis_repo=analysis_repo,
        platform_repo=platform_repo,
        report_repo=report_repo,
        orchestrator=orchestrator,
    )
    dashboard_service = DashboardService(
        analysis_repo=analysis_repo,
        report_repo=report_repo,
    )
    report_service = ReportService(report_repo=report_repo)
    admin_intel_repo = AdminIntelRepository(db_manager)
    admin_intel_service = AdminIntelService(
        settings=cfg,
        model_loader=model_loader,
        predictor=predictor,
        risk_service=risk_service,
        analysis_repo=analysis_repo,
        report_repo=report_repo,
        platform_repo=platform_repo,
        intel_repo=admin_intel_repo,
    )

    return AppContainer(
        settings=cfg,
        db_manager=db_manager,
        model_loader=model_loader,
        analysis_repo=analysis_repo,
        report_repo=report_repo,
        platform_repo=platform_repo,
        analysis_service=analysis_service,
        dashboard_service=dashboard_service,
        report_service=report_service, admin_intel_repo=admin_intel_repo, admin_intel_service=admin_intel_service,
    )


def ensure_container(app: FastAPI) -> AppContainer:
    """Return existing AppContainer or initialize lazily if lifespan has not run."""
    container: Optional[AppContainer] = getattr(app.state, "container", None)
    if container is None:
        container = create_container()
        app.state.container = container
    return container
