"""MongoDB document schemas and repository pattern with in-memory fallback."""

import asyncio
from collections import Counter
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple

from pydantic import BaseModel, ConfigDict, Field

from app.database.connection import DatabaseManager
from app.schemas.analysis import (
    DashboardHistoryItem,
    JobAnalysisResponse,
    PredictionLabel,
    RiskLevel,
)
from app.schemas.report import ReportResponse

COLLECTION_JOB_ANALYSES = "job_analyses"
COLLECTION_ANALYSIS_HISTORY = "analysis_history"
COLLECTION_USER_REPORTS = "user_reports"


class JobAnalysisDocument(BaseModel):
    """Document schema for the `job_analyses` MongoDB collection."""

    model_config = ConfigDict(extra="ignore")

    analysis_id: str
    created_at: datetime
    job_title: str
    company_name: Optional[str] = None
    prediction: PredictionLabel
    fraud_risk_score: int = Field(..., ge=0, le=100)
    risk_level: RiskLevel
    suspicious_indicators: List[Dict[str, Any]] = Field(default_factory=list)
    verification_boundary_note: str
    explanation: str
    explainability: Dict[str, Any]
    recommendations: List[str] = Field(default_factory=list)
    model_name: str
    model_status: str
    model_info: Dict[str, Any]
    input_summary: Dict[str, Any] = Field(default_factory=dict)


class AnalysisHistoryDocument(BaseModel):
    """Lightweight summary document schema for `analysis_history` collection."""

    model_config = ConfigDict(extra="ignore")

    analysis_id: str
    created_at: datetime
    job_title: str
    company_name: Optional[str] = None
    prediction: PredictionLabel
    fraud_risk_score: int = Field(..., ge=0, le=100)
    risk_level: RiskLevel
    indicator_count: int = Field(..., ge=0)
    indicator_categories: List[str] = Field(default_factory=list)
    model_name: str
    model_status: str


class UserReportDocument(BaseModel):
    """Document schema for the `user_reports` MongoDB collection."""

    model_config = ConfigDict(extra="ignore")

    report_id: str
    analysis_id: Optional[str] = None
    job_title: str
    company_name: Optional[str] = None
    recruiter_email: Optional[str] = None
    application_url: Optional[str] = None
    report_reason: str
    details: str
    reporter_role: Optional[str] = None
    status: str = "submitted"
    created_at: datetime


class AnalysisRepository:
    """Repository abstracting job analysis and history persistence."""

    def __init__(self, db_manager: DatabaseManager) -> None:
        self.db_manager = db_manager
        self._lock = asyncio.Lock()
        self._analyses: Dict[str, Dict[str, Any]] = {}
        self._history: List[Dict[str, Any]] = []

    async def save_analysis(
        self,
        response: JobAnalysisResponse,
        input_summary: Optional[Dict[str, Any]] = None,
    ) -> str:
        """Persist full analysis and history summary; return active storage mode."""
        full_doc = JobAnalysisDocument(
            analysis_id=response.analysis_id,
            created_at=response.created_at,
            job_title=response.job_title,
            company_name=response.company_name,
            prediction=response.prediction,
            fraud_risk_score=response.fraud_risk_score,
            risk_level=response.risk_level,
            suspicious_indicators=[
                ind.model_dump(mode="json") for ind in response.suspicious_indicators
            ],
            verification_boundary_note=response.verification_boundary_note,
            explanation=response.explanation,
            explainability=response.explainability.model_dump(mode="json"),
            recommendations=list(response.recommendations),
            model_name=response.model_name,
            model_status=response.model_status,
            model_info=response.model_info.model_dump(mode="json"),
            input_summary=input_summary or {},
        ).model_dump(mode="python")

        history_doc = AnalysisHistoryDocument(
            analysis_id=response.analysis_id,
            created_at=response.created_at,
            job_title=response.job_title,
            company_name=response.company_name,
            prediction=response.prediction,
            fraud_risk_score=response.fraud_risk_score,
            risk_level=response.risk_level,
            indicator_count=len(response.suspicious_indicators),
            indicator_categories=sorted(
                {ind.category for ind in response.suspicious_indicators}
            ),
            model_name=response.model_name,
            model_status=response.model_status,
        ).model_dump(mode="python")

        db = self.db_manager.database
        if db is not None:
            await db[COLLECTION_JOB_ANALYSES].insert_one(dict(full_doc))
            await db[COLLECTION_ANALYSIS_HISTORY].insert_one(dict(history_doc))
            return "mongodb"

        async with self._lock:
            self._analyses[response.analysis_id] = full_doc
            self._history.insert(0, history_doc)
        return "in_memory"

    async def get_analysis_by_id(
        self, analysis_id: str
    ) -> Optional[JobAnalysisResponse]:
        """Retrieve a stored JobAnalysisResponse by analysis_id."""
        db = self.db_manager.database
        if db is not None:
            doc = await db[COLLECTION_JOB_ANALYSES].find_one(
                {"analysis_id": analysis_id}, {"_id": 0}
            )
            storage_mode = "mongodb"
        else:
            async with self._lock:
                doc = self._analyses.get(analysis_id)
            storage_mode = "in_memory"

        if not doc:
            return None

        payload = dict(doc)
        payload.pop("input_summary", None)
        payload["storage_mode"] = storage_mode
        return JobAnalysisResponse.model_validate(payload)

    async def get_history(
        self,
        *,
        limit: int = 20,
        offset: int = 0,
        risk_level: Optional[RiskLevel] = None,
    ) -> Tuple[int, List[DashboardHistoryItem], str]:
        """Return paginated analysis history ordered newest-first."""
        db = self.db_manager.database
        if db is not None:
            query: Dict[str, Any] = {}
            if risk_level is not None:
                query["risk_level"] = risk_level.value
            total = await db[COLLECTION_ANALYSIS_HISTORY].count_documents(query)
            cursor = (
                db[COLLECTION_ANALYSIS_HISTORY]
                .find(query, {"_id": 0})
                .sort("created_at", -1)
                .skip(offset)
                .limit(limit)
            )
            docs = await cursor.to_list(length=limit)
            items = [DashboardHistoryItem.model_validate(d) for d in docs]
            return int(total), items, "mongodb"

        async with self._lock:
            filtered = self._history
            if risk_level is not None:
                filtered = [
                    item
                    for item in self._history
                    if item["risk_level"] == risk_level.value
                    or item["risk_level"] == risk_level
                ]
            total = len(filtered)
            sliced = filtered[offset : offset + limit]
            items = [DashboardHistoryItem.model_validate(d) for d in sliced]
        return total, items, "in_memory"

    async def get_aggregated_stats(self) -> Dict[str, Any]:
        """Compute genuine dashboard metrics strictly from stored analysis records."""
        db = self.db_manager.database
        if db is not None:
            docs = await (
                db[COLLECTION_ANALYSIS_HISTORY]
                .find({}, {"_id": 0})
                .to_list(length=10000)
            )
            storage_mode = "mongodb"
        else:
            async with self._lock:
                docs = list(self._history)
            storage_mode = "in_memory"

        total_analyses = len(docs)
        risk_dist = {"Low": 0, "Medium": 0, "High": 0}
        fraudulent_count = 0
        genuine_count = 0
        score_sum = 0
        category_counter: Counter[str] = Counter()

        for item in docs:
            pred = item.get("prediction")
            pred_val = pred.value if hasattr(pred, "value") else str(pred)
            if pred_val == PredictionLabel.POTENTIALLY_FRAUDULENT.value:
                fraudulent_count += 1
            else:
                genuine_count += 1

            r_level = item.get("risk_level")
            r_val = r_level.value if hasattr(r_level, "value") else str(r_level)
            if r_val in risk_dist:
                risk_dist[r_val] += 1

            score_sum += int(item.get("fraud_risk_score", 0))
            for cat in item.get("indicator_categories", []):
                category_counter[str(cat)] += 1

        avg_score = (
            round(score_sum / total_analyses, 2) if total_analyses > 0 else None
        )
        top_categories = [
            {"category": cat, "count": count}
            for cat, count in category_counter.most_common(5)
        ]

        return {
            "total_analyses": total_analyses,
            "fraudulent_count": fraudulent_count,
            "genuine_count": genuine_count,
            "risk_level_distribution": risk_dist,
            "average_risk_score": avg_score,
            "top_indicator_categories": top_categories,
            "storage_mode": storage_mode,
        }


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

