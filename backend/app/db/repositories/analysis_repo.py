"""Repository abstracting job analysis and history persistence."""

import asyncio
from collections import Counter
from typing import Any, Dict, List, Optional, Tuple

from app.db.client import DatabaseManager
from app.db.documents import (
    COLLECTION_ANALYSIS_HISTORY,
    COLLECTION_JOB_ANALYSES,
    AnalysisHistoryDocument,
    JobAnalysisDocument,
)
from app.schemas.analysis import (
    DashboardHistoryItem,
    JobAnalysisResponse,
    PredictionLabel,
    RiskLevel,
)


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
            model_assessment=(
                response.model_assessment.model_dump(mode="json")
                if response.model_assessment is not None
                else None
            ),
            salary_reality=(
                response.salary_reality.model_dump(mode="json")
                if response.salary_reality is not None
                else None
            ),
            trust_graph=(
                response.trust_graph.model_dump(mode="json")
                if response.trust_graph is not None
                else None
            ),
            scam_evidence=(
                response.scam_evidence.model_dump(mode="json")
                if response.scam_evidence is not None
                else None
            ),
            recommended_actions=(
                response.recommended_actions.model_dump(mode="json")
                if response.recommended_actions is not None
                else None
            ),
            data_sources=[src.model_dump(mode="json") for src in response.data_sources],
            owner_user_id=response.owner_user_id,
            parent_analysis_id=response.parent_analysis_id,
            submitted_input=response.submitted_input,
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
            owner_user_id=response.owner_user_id,
            parent_analysis_id=response.parent_analysis_id,
            submitted_input=response.submitted_input,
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
        owner_user_id: Optional[str] = None,
    ) -> Tuple[int, List[DashboardHistoryItem], str]:
        """Return paginated analysis history ordered newest-first."""
        db = self.db_manager.database
        if db is not None:
            query: Dict[str, Any] = {}
            if risk_level is not None:
                query["risk_level"] = risk_level.value
            if owner_user_id is not None:
                query["owner_user_id"] = owner_user_id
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
                    for item in filtered
                    if item["risk_level"] == risk_level.value
                    or item["risk_level"] == risk_level
                ]
            if owner_user_id is not None:
                filtered = [
                    item
                    for item in filtered
                    if item.get("owner_user_id") == owner_user_id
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

    # FIXED: Persist scan deletions across MongoDB and in-memory storage.
    async def delete_analysis(self, analysis_id: str) -> bool:
        """Delete a stored job analysis and its history entry; return True if removed."""
        db = self.db_manager.database
        if db is not None:
            res = await db[COLLECTION_JOB_ANALYSES].delete_one(
                {"analysis_id": analysis_id}
            )
            await db[COLLECTION_ANALYSIS_HISTORY].delete_one(
                {"analysis_id": analysis_id}
            )
            return bool(res.deleted_count)

        async with self._lock:
            removed = self._analyses.pop(analysis_id, None) is not None
            before = len(self._history)
            self._history = [
                h for h in self._history if h.get("analysis_id") != analysis_id
            ]
            return removed or len(self._history) < before

    async def list_analyses_filtered(
        self,
        *,
        limit: int = 50,
        offset: int = 0,
        risk_level: Optional[RiskLevel] = None,
        q: Optional[str] = None,
    ) -> Tuple[int, List[DashboardHistoryItem], str]:
        """Search and filter analysis history records for admin job monitoring."""
        search = (q or "").strip().lower()
        db = self.db_manager.database
        if db is not None:
            query: Dict[str, Any] = {}
            if risk_level is not None:
                query["risk_level"] = risk_level.value
            if search:
                escaped = search.replace(".", "\\.")
                query["$or"] = [
                    {"job_title": {"$regex": escaped, "$options": "i"}},
                    {"company_name": {"$regex": escaped, "$options": "i"}},
                    {"analysis_id": {"$regex": escaped, "$options": "i"}},
                ]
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
            filtered = list(self._history)
            if risk_level is not None:
                filtered = [
                    item
                    for item in filtered
                    if item["risk_level"] == risk_level.value
                    or item["risk_level"] == risk_level
                ]
            if search:
                filtered = [
                    item
                    for item in filtered
                    if search in str(item.get("job_title", "")).lower()
                    or search in str(item.get("company_name") or "").lower()
                    or search in str(item.get("analysis_id", "")).lower()
                ]
            total = len(filtered)
            sliced = filtered[offset : offset + limit]
            items = [DashboardHistoryItem.model_validate(d) for d in sliced]
        return total, items, "in_memory"

    async def get_score_distribution(self) -> List[Dict[str, Any]]:
        """Bucket stored analysis risk scores into 5 ranges for model monitoring."""
        db = self.db_manager.database
        if db is not None:
            docs = await (
                db[COLLECTION_ANALYSIS_HISTORY]
                .find({}, {"_id": 0, "fraud_risk_score": 1})
                .to_list(length=10000)
            )
        else:
            async with self._lock:
                docs = list(self._history)

        buckets = [
            {"range": "0-19", "min": 0, "max": 19, "count": 0},
            {"range": "20-39", "min": 20, "max": 39, "count": 0},
            {"range": "40-59", "min": 40, "max": 59, "count": 0},
            {"range": "60-79", "min": 60, "max": 79, "count": 0},
            {"range": "80-100", "min": 80, "max": 100, "count": 0},
        ]
        for doc in docs:
            score = int(doc.get("fraud_risk_score", 0))
            for bucket in buckets:
                if bucket["min"] <= score <= bucket["max"]:
                    bucket["count"] += 1
                    break
        return [{"range": b["range"], "count": b["count"]} for b in buckets]
