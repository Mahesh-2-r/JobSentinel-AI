"""Dashboard analytics and analysis history endpoints."""

from typing import Optional

from fastapi import APIRouter, Depends, Query

from app.api import get_analysis_service
from app.schemas.analysis import (
    DashboardHistoryResponse,
    DashboardStatsResponse,
    RiskLevel,
)
from app.services.analysis_service import AnalysisService

router = APIRouter(prefix="/api/v1/dashboard", tags=["Dashboard"])


@router.get(
    "/stats",
    response_model=DashboardStatsResponse,
    summary="Get dashboard statistics",
    description=(
        "Returns aggregated fraud detection metrics derived strictly from actual stored "
        "analysis and report records."
    ),
)
async def get_dashboard_stats(
    service: AnalysisService = Depends(get_analysis_service),
) -> DashboardStatsResponse:
    return await service.get_dashboard_stats()


@router.get(
    "/history",
    response_model=DashboardHistoryResponse,
    summary="Get analysis history",
    description="Returns paginated history of analyzed job postings ordered newest-first.",
)
async def get_dashboard_history(
    limit: int = Query(default=20, ge=1, le=100, description="Max items per page."),
    offset: int = Query(default=0, ge=0, description="Pagination offset."),
    risk_level: Optional[RiskLevel] = Query(
        default=None, description="Optional filter by risk level (Low, Medium, High)."
    ),
    service: AnalysisService = Depends(get_analysis_service),
) -> DashboardHistoryResponse:
    return await service.get_dashboard_history(
        limit=limit, offset=offset, risk_level=risk_level
    )

