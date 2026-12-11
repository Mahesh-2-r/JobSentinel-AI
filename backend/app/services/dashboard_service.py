"""Dashboard analytics and analysis history service."""

from typing import Optional

from app.db.repositories.analysis_repo import AnalysisRepository
from app.db.repositories.report_repo import ReportRepository
from app.schemas.analysis import (
    DashboardHistoryResponse,
    DashboardStatsResponse,
    RiskLevel,
)


class DashboardService:
    """Computes aggregated metrics and paginated analysis history."""

    def __init__(
        self,
        *,
        analysis_repo: AnalysisRepository,
        report_repo: ReportRepository,
    ) -> None:
        self.analysis_repo = analysis_repo
        self.report_repo = report_repo

    async def get_stats(self) -> DashboardStatsResponse:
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

    async def get_history(
        self,
        *,
        limit: int = 20,
        offset: int = 0,
        risk_level: Optional[RiskLevel] = None,
        owner_user_id: Optional[str] = None,
    ) -> DashboardHistoryResponse:
        """Return paginated analysis history records."""
        total, items, storage_mode = await self.analysis_repo.get_history(
            limit=limit,
            offset=offset,
            risk_level=risk_level,
            owner_user_id=owner_user_id,
        )
        return DashboardHistoryResponse(
            total=total,
            limit=limit,
            offset=offset,
            storage_mode=storage_mode,
            items=items,
        )
