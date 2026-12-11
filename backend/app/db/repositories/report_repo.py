"""Repository abstracting user-submitted fraud report persistence."""

import asyncio
from typing import Any, Dict, List, Optional, Tuple

from app.db.client import DatabaseManager
from app.db.documents import COLLECTION_USER_REPORTS, UserReportDocument
from app.schemas.report import ReportResponse


class ReportRepository:
    """Repository abstracting user-submitted fraud report persistence."""

    def __init__(self, db_manager: DatabaseManager) -> None:
        self.db_manager = db_manager
        self._lock = asyncio.Lock()
        self._reports: List[Dict[str, Any]] = []

    async def save_report(self, report: ReportResponse) -> str:
        """Persist a user fraud report and return storage mode."""
        doc = UserReportDocument(
            report_id=report.report_id,
            analysis_id=report.analysis_id,
            job_title=report.job_title,
            company_name=report.company_name,
            recruiter_email=report.recruiter_email,
            application_url=report.application_url,
            report_reason=report.report_reason,
            details=report.details,
            reporter_role=report.reporter_role,
            status=report.status,
            created_at=report.created_at,
        ).model_dump(mode="python")

        db = self.db_manager.database
        if db is not None:
            await db[COLLECTION_USER_REPORTS].insert_one(dict(doc))
            return "mongodb"

        async with self._lock:
            self._reports.insert(0, doc)
        return "in_memory"

    async def list_reports(
        self,
        *,
        limit: int = 20,
        offset: int = 0,
        report_reason: Optional[str] = None,
    ) -> Tuple[int, List[ReportResponse], str]:
        """Return paginated list of user reports ordered newest-first."""
        db = self.db_manager.database
        if db is not None:
            query: Dict[str, Any] = {}
            if report_reason:
                query["report_reason"] = report_reason
            total = await db[COLLECTION_USER_REPORTS].count_documents(query)
            cursor = (
                db[COLLECTION_USER_REPORTS]
                .find(query, {"_id": 0})
                .sort("created_at", -1)
                .skip(offset)
                .limit(limit)
            )
            docs = await cursor.to_list(length=limit)
            reports = [
                ReportResponse.model_validate({**d, "storage_mode": "mongodb"})
                for d in docs
            ]
            return int(total), reports, "mongodb"

        async with self._lock:
            filtered = self._reports
            if report_reason:
                filtered = [
                    r for r in self._reports if r.get("report_reason") == report_reason
                ]
            total = len(filtered)
            sliced = filtered[offset : offset + limit]
            reports = [
                ReportResponse.model_validate({**d, "storage_mode": "in_memory"})
                for d in sliced
            ]
        return total, reports, "in_memory"

    async def count_reports(self) -> int:
        """Return total number of stored user reports."""
        db = self.db_manager.database
        if db is not None:
            return int(await db[COLLECTION_USER_REPORTS].count_documents({}))
        async with self._lock:
            return len(self._reports)

    # FIXED: Persist report moderation status changes cleanly across storage backends.
    async def update_report_status(
        self, report_id: str, next_status: str
    ) -> Optional[ReportResponse]:
        """Update moderation status for a report and return the updated record."""
        db = self.db_manager.database
        if db is not None:
            doc = await db[COLLECTION_USER_REPORTS].find_one_and_update(
                {"report_id": report_id},
                {"$set": {"status": next_status}},
                projection={"_id": 0},
                return_document=True,
            )
            return (
                ReportResponse.model_validate({**doc, "storage_mode": "mongodb"})
                if doc
                else None
            )

        async with self._lock:
            for item in self._reports:
                if item.get("report_id") == report_id:
                    item["status"] = next_status
                    return ReportResponse.model_validate(
                        {**item, "storage_mode": "in_memory"}
                    )
        return None

    # FIXED: Persist report deletion cleanly across storage backends.
    async def delete_report(self, report_id: str) -> bool:
        """Delete a stored user report by ID; return True if removed."""
        db = self.db_manager.database
        if db is not None:
            res = await db[COLLECTION_USER_REPORTS].delete_one(
                {"report_id": report_id}
            )
            return bool(res.deleted_count)

        async with self._lock:
            before = len(self._reports)
            self._reports = [
                r for r in self._reports if r.get("report_id") != report_id
            ]
            return len(self._reports) < before
