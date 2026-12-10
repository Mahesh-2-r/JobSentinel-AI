"""Persistence repositories for analyses and user reports."""

from app.db.repositories.analysis_repo import AnalysisRepository
from app.db.repositories.report_repo import ReportRepository

__all__ = ["AnalysisRepository", "ReportRepository"]
