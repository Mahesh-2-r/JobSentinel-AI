"""API package and FastAPI dependency providers."""

from dataclasses import dataclass
from typing import Optional

from fastapi import FastAPI, Request

from app.core.config import Settings, get_settings
from app.database.connection import DatabaseManager
from app.database.models import AnalysisRepository, ReportRepository
from app.ml.model_loader import ModelLoader
from app.ml.predictor import MLPredictor
from app.services.analysis_service import AnalysisService
from app.services.explanation_service import ExplanationService
from app.services.risk_service import RiskService


@dataclass
class AppContainer:
    """Dependency container attached to FastAPI app.state."""

    settings: Settings
    db_manager: DatabaseManager
    model_loader: ModelLoader
    analysis_repo: AnalysisRepository
    report_repo: ReportRepository
    analysis_service: AnalysisService


def create_container(settings: Optional[Settings] = None) -> AppContainer:
    """Construct application services and repositories."""
    cfg = settings or get_settings()
    db_manager = DatabaseManager(cfg)
    model_loader = ModelLoader(cfg)
    model_loader.load()

    analysis_repo = AnalysisRepository(db_manager)
    report_repo = ReportRepository(db_manager)
    predictor = MLPredictor(model_loader)
    risk_service = RiskService()
    explanation_service = ExplanationService(cfg)

    analysis_service = AnalysisService(
        settings=cfg,
        model_loader=model_loader,
        predictor=predictor,
        risk_service=risk_service,
        explanation_service=explanation_service,
        analysis_repo=analysis_repo,
        report_repo=report_repo,
    )

    return AppContainer(
        settings=cfg,
        db_manager=db_manager,
        model_loader=model_loader,
        analysis_repo=analysis_repo,
        report_repo=report_repo,
        analysis_service=analysis_service,
    )


def ensure_container(app: FastAPI) -> AppContainer:
    """Return existing AppContainer or initialize lazily if lifespan has not run."""
    container: Optional[AppContainer] = getattr(app.state, "container", None)
    if container is None:
        container = create_container()
        app.state.container = container
    return container


def get_container(request: Request) -> AppContainer:
    """FastAPI dependency returning the active AppContainer."""
    return ensure_container(request.app)


def get_analysis_service(request: Request) -> AnalysisService:
    """FastAPI dependency returning the configured AnalysisService."""
    return ensure_container(request.app).analysis_service

