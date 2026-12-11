"""FastAPI dependency providers resolved from the application container."""

from fastapi import Request

from app.core.container import AppContainer, ensure_container
from app.db.repositories.platform_repo import PlatformRepository
from app.services.analysis_service import AnalysisService
from app.services.dashboard_service import DashboardService
from app.services.report_service import ReportService


def get_container(request: Request) -> AppContainer:
    """Return the active AppContainer attached to FastAPI app.state."""
    return ensure_container(request.app)


def get_analysis_service(request: Request) -> AnalysisService:
    """Return the configured AnalysisService."""
    return ensure_container(request.app).analysis_service


def get_dashboard_service(request: Request) -> DashboardService:
    """Return the configured DashboardService."""
    return ensure_container(request.app).dashboard_service


def get_report_service(request: Request) -> ReportService:
    """Return the configured ReportService."""
    return ensure_container(request.app).report_service


def get_platform_repo(request: Request) -> PlatformRepository:
    """Return the configured PlatformRepository."""
    return ensure_container(request.app).platform_repo
