"""Database client management, document models, and repository layer."""

from app.db.client import DatabaseManager
from app.db.documents import (
    COLLECTION_ANALYSIS_HISTORY,
    COLLECTION_JOB_ANALYSES,
    COLLECTION_USER_REPORTS,
    AnalysisHistoryDocument,
    JobAnalysisDocument,
    UserReportDocument,
)
from app.db.repositories import AnalysisRepository, ReportRepository

__all__ = [
    "AnalysisHistoryDocument",
    "AnalysisRepository",
    "COLLECTION_ANALYSIS_HISTORY",
    "COLLECTION_JOB_ANALYSES",
    "COLLECTION_USER_REPORTS",
    "DatabaseManager",
    "JobAnalysisDocument",
    "ReportRepository",
    "UserReportDocument",
]
