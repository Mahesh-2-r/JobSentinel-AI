"""User fraud reporting service."""

import uuid
from datetime import datetime, timezone
from typing import Optional

from app.db.repositories.report_repo import ReportRepository
from app.schemas.report import (
    ReportCreateRequest,
    ReportListResponse,
    ReportResponse,
)


class ReportService:
    """Handles submission, listing, moderation, and deletion of fraud reports."""

    def __init__(self, *, report_repo: ReportRepository) -> None:
        self.report_repo = report_repo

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

    async def update_status(
        self, report_id: str, next_status: str
    ) -> Optional[ReportResponse]:
        """Update moderation status for an existing report."""
        return await self.report_repo.update_report_status(report_id, next_status)

    async def delete_report(self, report_id: str) -> bool:
        """Delete a stored user report by ID."""
        return await self.report_repo.delete_report(report_id)
