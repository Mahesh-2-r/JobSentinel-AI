"""Business service powering all 21 ScamShield / JobSentinel Admin Intelligence Command Center modules."""

import json
import re
from collections import Counter
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple
from urllib.parse import urlparse

from app.core.config import Settings
from app.core.security import runtime_metrics
from app.db.repositories.admin_intel_repo import AdminIntelRepository
from app.db.repositories.analysis_repo import AnalysisRepository
from app.db.repositories.platform_repo import PlatformRepository
from app.db.repositories.report_repo import ReportRepository
from app.ml.model_loader import ModelLoader
from app.ml.predictor import MLPredictor
from app.schemas.admin_intel import (
    AiDecisionReviewRequest,
    BlackBoxDossierResponse,
    CaseTimelineEventSchema,
    CommunityReportModerationRequest,
    DnaComparisonItemSchema,
    DnaComparisonResponse,
    DnaMatchSchema,
    EvalSampleCreateRequest,
    NetworkEdgeSchema,
    NetworkEdgeUpdateRequest,
    NetworkNodeSchema,
    SafetyAlertCreateRequest,
    SalaryBenchmarkEntrySchema,
    SalaryBenchmarkUpsertRequest,
    ScamNetworkResponse,
    ThreatPulseEventSchema,
    ThreatPulseResponse,
)
from app.schemas.job import JobAnalysisRequest
from app.services.risk_service import RiskService
from app.services.salary_reality import _BENCHMARK_FILE

_PHRASE_STOPWORDS = {
    "the", "and", "for", "with", "you", "your", "are", "this", "that", "from", "will",
    "have", "not", "all", "can", "per", "job", "work", "role", "our", "team", "apply",
}


def _now_utc() -> datetime:
    return datetime.now(timezone.utc)


def _extract_domain(raw_url_or_email: Optional[str]) -> Optional[str]:
    val = (raw_url_or_email or "").strip().lower()
    if not val:
        return None
    if "@" in val:
        return val.split("@", 1)[1].strip() or None
    candidate = val if val.startswith(("http://", "https://")) else f"https://{val}"
    try:
        host = urlparse(candidate).hostname or ""
        return host.removeprefix("www.") or None
    except Exception:
        return None


def _tokenize_text(text: str) -> Set[str]:
    tokens = re.findall(r"[a-z0-9]{4,}", (text or "").lower())
    return {t for t in tokens if t not in _PHRASE_STOPWORDS}


class AdminIntelService:
    """Unified intelligence computation & orchestration for the Admin Command Center."""

    def __init__(
        self,
        *,
        settings: Settings,
        model_loader: ModelLoader,
        predictor: MLPredictor,
        risk_service: RiskService,
        analysis_repo: AnalysisRepository,
        report_repo: ReportRepository,
        platform_repo: PlatformRepository,
        intel_repo: AdminIntelRepository,
    ) -> None:
        self.settings = settings
        self.model_loader = model_loader
        self.predictor = predictor
        self.risk_service = risk_service
        self.analysis_repo = analysis_repo
        self.report_repo = report_repo
        self.platform_repo = platform_repo
        self.intel_repo = intel_repo

    async def _all_live_analyses(self, limit: int = 120) -> List[Dict[str, Any]]:
        _, items, _ = await self.analysis_repo.list_analyses_filtered(limit=limit, offset=0)
        full_records: List[Dict[str, Any]] = []
        for item in items:
            full = await self.analysis_repo.get_analysis_by_id(item.analysis_id)
            rec = full.model_dump(mode="python") if full is not None else item.model_dump(mode="python")
            if hasattr(rec.get("risk_level"), "value"):
                rec["risk_level"] = rec["risk_level"].value
            if hasattr(rec.get("prediction"), "value"):
                rec["prediction"] = rec["prediction"].value
            full_records.append(rec)
        return full_records

    async def get_global_overview(
        self, *, category: Optional[str] = None, days: int = 30
    ) -> Dict[str, Any]:
        users, _ = await self.platform_repo.list_users_for_admin()
        stats = await self.analysis_repo.get_aggregated_stats()
        live_analyses = await self._all_live_analyses(limit=150)
        _, reports, _ = await self.report_repo.list_reports(limit=100, offset=0)
        cases = await self.intel_repo.list_cases()
        alerts = await self.intel_repo.list_alerts(only_published=True)
        incidents = await self.intel_repo.list_incidents()
        metrics = runtime_metrics.snapshot()

        cutoff = _now_utc() - timedelta(days=max(1, days))
        filtered_analyses = []
        for rec in live_analyses:
            dt = rec.get("created_at")
            if isinstance(dt, datetime) and dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
            if isinstance(dt, datetime) and dt < cutoff:
                continue
            if category and category != "all":
                cats = [str(ind.get("category", "")).lower() for ind in rec.get("suspicious_indicators", [])]
                if not any(category.lower() in c for c in cats):
                    continue
            filtered_analyses.append(rec)

        suspicious_live = sum(
            1 for r in filtered_analyses if str(r.get("risk_level", "")) in ("High", "Medium")
        )
        genuine_live = sum(1 for r in filtered_analyses if str(r.get("risk_level", "")) == "Low")
        pending_cases = [
            c for c in cases if c.status in ("New", "Under investigation", "Awaiting evidence")
        ]

        # Build time-series buckets across scans + demo cases
        day_buckets: Dict[str, Dict[str, Any]] = {}
        for idx in range(6, -1, -1):
            d = (_now_utc() - timedelta(days=idx)).strftime("%b %d")
            day_buckets[d] = {"day": d, "suspicious": 0, "genuine": 0, "reports": 0}

        for r in filtered_analyses:
            dt = r.get("created_at")
            if isinstance(dt, datetime):
                key = dt.strftime("%b %d")
                if key in day_buckets:
                    if str(r.get("risk_level")) == "Low":
                        day_buckets[key]["genuine"] += 1
                    else:
                        day_buckets[key]["suspicious"] += 1

        for c in cases:
            key = c.created_at.strftime("%b %d")
            if key in day_buckets:
                if c.severity in ("Critical", "High"):
                    day_buckets[key]["suspicious"] += 1
                else:
                    day_buckets[key]["genuine"] += 1

        for rep in reports:
            key = rep.created_at.strftime("%b %d")
            if key in day_buckets:
                day_buckets[key]["reports"] += 1

        # Scam category distribution + red flags
        cat_counts: Counter[str] = Counter()
        flag_counts: Counter[str] = Counter()
        for r in filtered_analyses:
            for ind in r.get("suspicious_indicators", []):
                cat_counts[str(ind.get("category", "Other"))] += 1
                flag_counts[str(ind.get("title", "Indicator"))] += 1
        for c in cases:
            for f in c.ai_findings:
                flag_counts[f[:72]] += 1
        if not cat_counts:
            # Explicitly labelled demo distribution when zero live scans have run yet
            cat_counts.update({"Payment Demand (DEMO)": 2, "Off-Platform Chat (DEMO)": 2, "PII Collection (DEMO)": 1})

        return {
            "kpis": {
                "total_users": len(users),
                "total_scans": stats["total_analyses"],
                "suspicious_detected": suspicious_live,
                "genuine_identified": genuine_live,
                "pending_investigations": len(pending_cases),
                "community_reports": len(reports),
                "critical_alerts": sum(1 for a in alerts if a.severity == "Critical")
                + sum(1 for i in incidents if i.priority == "Critical"),
                "system_health": "Healthy" if metrics["error_rate_pct"] < 15.0 else "Degraded",
            },
            "data_attribution": {
                "live_scans": stats["total_analyses"],
                "live_reports": len(reports),
                "demo_seed_cases": sum(1 for c in cases if c.data_origin == "demo_seed"),
                "note": "User, scan, and report counts reflect live runtime data; baseline cases and advisories are labelled DEMO.",
            },
            "threat_activity_series": list(day_buckets.values()),
            "category_distribution": [
                {"category": k, "count": v} for k, v in cat_counts.most_common(6)
            ],
            "top_red_flags": [{"flag": k, "count": v} for k, v in flag_counts.most_common(6)],
            "recent_investigations": [c.model_dump(mode="json") for c in cases[:5]],
            "latest_reports": [rep.model_dump(mode="json") for rep in reports[:5]],
            "high_priority_alerts": [a.model_dump(mode="json") for a in alerts[:4]],
            "recent_activity": [l.model_dump(mode="json") for l in await self.intel_repo.list_audit_logs(limit=6)],
            "runtime_health": metrics,
        }

    async def get_threat_pulse(
        self,
        *,
        severity: Optional[str] = None,
        category: Optional[str] = None,
        q: Optional[str] = None,
    ) -> ThreatPulseResponse:
        live_analyses = await self._all_live_analyses(limit=60)
        _, reports, _ = await self.report_repo.list_reports(limit=40, offset=0)
        cases = await self.intel_repo.list_cases()
        recruiters = await self.intel_repo.list_recruiters()
        reviews = await self.intel_repo.get_pulse_reviews()

        events: List[ThreatPulseEventSchema] = []
        live_count = 0
        demo_count = 0

        for rec in live_analyses:
            aid = str(rec.get("analysis_id", ""))
            rl = str(rec.get("risk_level", "Low"))
            sev = "Critical" if rec.get("fraud_risk_score", 0) >= 80 else ("High" if rl == "High" else ("Medium" if rl == "Medium" else "Low"))
            eid = f"PULSE-ANA-{aid}"
            dt = rec.get("created_at") or _now_utc()
            events.append(
                ThreatPulseEventSchema(
                    event_id=eid,
                    title=f"Scan Completed: {rec.get('job_title', 'Job Posting')}",
                    summary=f"Risk Score {rec.get('fraud_risk_score', 0)}/100 ({rec.get('prediction', rl)}) — {rec.get('company_name') or 'Company unspecified'}.",
                    category="Suspicious Job Scan" if rl != "Low" else "Clean Job Scan",
                    severity=sev,  # type: ignore[arg-type]
                    timestamp=dt,
                    source_type="analysis",
                    reference_id=aid,
                    reviewed=reviews.get(eid, False),
                    data_origin="live",
                )
            )
            live_count += 1

        for rep in reports:
            eid = f"PULSE-REP-{rep.report_id}"
            events.append(
                ThreatPulseEventSchema(
                    event_id=eid,
                    title=f"Community Report: {rep.job_title}",
                    summary=f"Reason: {rep.report_reason.replace('_', ' ')} ({rep.status}).",
                    category="Community Report",
                    severity="High",
                    timestamp=rep.created_at,
                    source_type="report",
                    reference_id=rep.analysis_id or rep.report_id,
                    reviewed=reviews.get(eid, False),
                    data_origin="live",
                )
            )
            live_count += 1

        for rec_id in recruiters:
            if rec_id.status == "Mismatch detected":
                eid = f"PULSE-REC-{rec_id.recruiter_id}"
                events.append(
                    ThreatPulseEventSchema(
                        event_id=eid,
                        title=f"Recruiter Domain Mismatch: {rec_id.claimed_company}",
                        summary=rec_id.consistency_summary,
                        category="Recruiter Identity",
                        severity="High",
                        timestamp=rec_id.updated_at,
                        source_type="recruiter",
                        reference_id=rec_id.recruiter_id,
                        reviewed=reviews.get(eid, False),
                        data_origin=rec_id.data_origin,
                    )
                )
                demo_count += 1 if rec_id.data_origin == "demo_seed" else 0

        for c in cases:
            eid = f"PULSE-CASE-{c.case_id}"
            events.append(
                ThreatPulseEventSchema(
                    event_id=eid,
                    title=f"Case {c.case_id}: {c.job_title}",
                    summary=f"Status: {c.status} — {c.ai_findings[0] if c.ai_findings else c.report_source}",
                    category="Case Escalation",
                    severity=c.severity,
                    timestamp=c.updated_at,
                    source_type="case",
                    reference_id=c.case_id,
                    reviewed=reviews.get(eid, False),
                    data_origin=c.data_origin,
                )
            )
            demo_count += 1 if c.data_origin == "demo_seed" else 0

        if severity and severity != "all":
            events = [e for e in events if e.severity.lower() == severity.lower()]
        if category and category != "all":
            events = [e for e in events if category.lower() in e.category.lower()]
        if q:
            ql = q.lower()
            events = [
                e for e in events if ql in e.title.lower() or ql in e.summary.lower()
            ]

        events.sort(key=lambda e: e.timestamp, reverse=True)
        return ThreatPulseResponse(
            events=events[:80],
            live_count=live_count,
            demo_count=demo_count,
            note="Snapshot feed assembled from stored scans/reports (LIVE) and demonstration investigation clusters (DEMO DATA). Not a fake live WebSocket stream.",
        )

    async def get_scam_network(
        self, *, relationship_type: Optional[str] = None
    ) -> ScamNetworkResponse:
        live_analyses = await self._all_live_analyses(limit=40)
        cases = await self.intel_repo.list_cases()
        overrides = await self.intel_repo.get_edge_overrides()

        nodes: Dict[str, NetworkNodeSchema] = {}
        edges: Dict[str, NetworkEdgeSchema] = {}
        now = _now_utc()

        def ensure_node(
            nid: str,
            ntype: str,
            label: str,
            *,
            sublabel: Optional[str] = None,
            risk_level: str = "Medium",
            ref_id: Optional[str] = None,
            origin: str = "live",
            details: Optional[Dict[str, Any]] = None,
        ) -> None:
            if nid not in nodes:
                nodes[nid] = NetworkNodeSchema(
                    id=nid,
                    node_type=ntype,  # type: ignore[arg-type]
                    label=label,
                    sublabel=sublabel,
                    risk_level=risk_level,  # type: ignore[arg-type]
                    reference_id=ref_id,
                    data_origin=origin,  # type: ignore[arg-type]
                    details=details or {},
                )

        def ensure_edge(src: str, tgt: str, rtype: str) -> None:
            if relationship_type and relationship_type != "all" and rtype != relationship_type:
                return
            eid = f"edge::{src}::{tgt}::{rtype}"
            ov = overrides.get(eid)
            edges[eid] = NetworkEdgeSchema(
                id=eid,
                source=src,
                target=tgt,
                relationship_type=rtype,
                verification_status=(ov or {}).get("verification_status", "unverified"),
                notes=(ov or {}).get("notes", ""),
                updated_at=(ov or {}).get("updated_at", now),
            )

        for c in cases:
            jid = f"job::{c.case_id}"
            ensure_node(
                jid,
                "job_posting",
                c.job_title,
                sublabel=f"Risk {c.risk_score}/100 ({c.case_id})",
                risk_level="High" if c.risk_score >= 65 else ("Medium" if c.risk_score >= 30 else "Low"),
                ref_id=c.case_id,
                origin=c.data_origin,
                details={"company": c.company_name, "status": c.status},
            )
            if c.company_name:
                cid = f"comp::{c.company_name.lower()}"
                ensure_node(cid, "company_name", c.company_name, risk_level="Medium", origin=c.data_origin)
                ensure_edge(jid, cid, "claimed_company")
            if c.recruiter_email:
                mid = f"mail::{c.recruiter_email.lower()}"
                ensure_node(mid, "recruiter_email", c.recruiter_email, risk_level="High" if "gmail" in c.recruiter_email.lower() else "Low", origin=c.data_origin)
                ensure_edge(jid, mid, "recruiter_contact")
                dom = _extract_domain(c.recruiter_email)
                if dom:
                    did = f"dom::{dom}"
                    ensure_node(did, "website_domain", dom, risk_level="Medium", origin=c.data_origin)
                    ensure_edge(mid, did, "email_domain")
            for f in c.ai_findings:
                if "upi" in f.lower() or "fee" in f.lower() or "deposit" in f.lower():
                    pid = "pay::upfront-upi-fee"
                    ensure_node(pid, "payment_indicator", "Upfront Registration / UPI Fee", risk_level="High", origin=c.data_origin)
                    ensure_edge(jid, pid, "payment_demand")

        for rec in live_analyses[:20]:
            aid = str(rec.get("analysis_id", ""))
            sub = rec.get("submitted_input") or {}
            rl = str(rec.get("risk_level", "Low"))
            jid = f"job::{aid}"
            ensure_node(
                jid,
                "job_posting",
                str(rec.get("job_title", "Scanned Job")),
                sublabel=f"Risk {rec.get('fraud_risk_score', 0)}/100 ({aid})",
                risk_level=rl,
                ref_id=aid,
                origin="live",
                details={"prediction": rec.get("prediction"), "company": rec.get("company_name") or "Unspecified"},
            )
            comp = (rec.get("company_name") or sub.get("companyName") or "").strip()
            if comp:
                cid = f"comp::{comp.lower()}"
                ensure_node(cid, "company_name", comp, risk_level=rl, origin="live")
                ensure_edge(jid, cid, "claimed_company")
            email = (sub.get("recruiterEmail") or "").strip()
            if email:
                mid = f"mail::{email.lower()}"
                ensure_node(mid, "recruiter_email", email, risk_level=rl, origin="live")
                ensure_edge(jid, mid, "recruiter_contact")
            url = (sub.get("jobUrl") or sub.get("companyWebsite") or "").strip()
            dom = _extract_domain(url)
            if dom:
                did = f"dom::{dom}"
                ensure_node(did, "website_domain", dom, risk_level=rl, origin="live")
                ensure_edge(jid, did, "application_domain")

        # Keep only nodes involved when filtering by relationship type
        if relationship_type and relationship_type != "all":
            used = {e.source for e in edges.values()} | {e.target for e in edges.values()}
            node_list = [n for nid, n in nodes.items() if nid in used]
        else:
            node_list = list(nodes.values())

        return ScamNetworkResponse(
            nodes=node_list,
            edges=list(edges.values()),
            disclaimer="Graph edges represent shared metadata attributes or co-occurring signals across postings. Connections indicate correlation for investigation — not automatic proof of a coordinated fraud ring.",
        )

    async def get_dna_clusters(self) -> Dict[str, Any]:
        docs = await self._collect_comparable_items()
        matches: List[DnaMatchSchema] = []
        for i in range(len(docs)):
            for j in range(i + 1, len(docs)):
                m = self._compute_pairwise_match(docs[i], docs[j])
                if m.similarity_score >= 15.0:
                    matches.append(m)
        matches.sort(key=lambda x: x.similarity_score, reverse=True)
        return {
            "items": [
                {
                    "id": d["id"],
                    "title": d["title"],
                    "company": d["company"],
                    "risk_score": d["risk_score"],
                    "data_origin": d["data_origin"],
                }
                for d in docs
            ],
            "matches": [m.model_dump(mode="json") for m in matches[:15]],
            "disclaimer": "Pattern similarity measures shared wording, salary/payment cues, and contact indicators. Similarity alone does not prove recruitment fraud.",
        }

    async def compare_dna(self, item_ids: List[str]) -> DnaComparisonResponse:
        docs = await self._collect_comparable_items()
        by_id = {d["id"]: d for d in docs}
        selected = [by_id[iid] for iid in item_ids if iid in by_id]
        pairwise: List[DnaMatchSchema] = []
        shared_counter: Counter[str] = Counter()
        for i in range(len(selected)):
            for j in range(i + 1, len(selected)):
                m = self._compute_pairwise_match(selected[i], selected[j])
                pairwise.append(m)
                for p in m.matching_characteristics:
                    shared_counter[p] += 1

        return DnaComparisonResponse(
            items=[
                DnaComparisonItemSchema(
                    id=d["id"],
                    title=d["title"],
                    company=d["company"],
                    recruiter_email=d.get("recruiter_email"),
                    salary=d.get("salary"),
                    risk_score=d["risk_score"],
                    signals=d["signals"],
                    description_excerpt=d["text"][:340],
                )
                for d in selected
            ],
            pairwise_similarity=pairwise,
            shared_phrases=[k for k, _ in shared_counter.most_common(12)],
            disclaimer="Similarity highlights overlapping phrases and attributes across listings. Similarity is not proof of fraud.",
        )

    async def _collect_comparable_items(self) -> List[Dict[str, Any]]:
        live = await self._all_live_analyses(limit=25)
        cases = await self.intel_repo.list_cases()
        items: List[Dict[str, Any]] = []
        for r in live:
            sub = r.get("submitted_input") or {}
            items.append(
                {
                    "id": str(r.get("analysis_id")),
                    "title": str(r.get("job_title", "Job Posting")),
                    "company": str(r.get("company_name") or "Unspecified"),
                    "recruiter_email": sub.get("recruiterEmail") or None,
                    "salary": sub.get("salaryOffered") or None,
                    "risk_score": int(r.get("fraud_risk_score", 0)),
                    "signals": [str(ind.get("title", "")) for ind in r.get("suspicious_indicators", [])],
                    "text": str(sub.get("jobDescription") or r.get("explanation") or ""),
                    "case_id": None,
                    "data_origin": "live",
                }
            )
        for c in cases:
            items.append(
                {
                    "id": c.case_id,
                    "title": c.job_title,
                    "company": c.company_name,
                    "recruiter_email": c.recruiter_email,
                    "salary": None,
                    "risk_score": c.risk_score,
                    "signals": list(c.ai_findings),
                    "text": " ".join(c.ai_findings),
                    "case_id": c.case_id,
                    "data_origin": c.data_origin,
                }
            )
        return items

    @staticmethod
    def _compute_pairwise_match(a: Dict[str, Any], b: Dict[str, Any]) -> DnaMatchSchema:
        t_a = _tokenize_text(f"{a['title']} {a['text']} {' '.join(a['signals'])}")
        t_b = _tokenize_text(f"{b['title']} {b['text']} {' '.join(b['signals'])}")
        inter = sorted(t_a & t_b)
        union = t_a | t_b
        jaccard = (len(inter) / len(union) * 100.0) if union else 0.0

        sig_overlap = sorted(set(a["signals"]) & set(b["signals"]))
        evidence: List[str] = []
        bonus = 0.0
        if a.get("recruiter_email") and a.get("recruiter_email") == b.get("recruiter_email"):
            evidence.append(f"Identical recruiter email: {a['recruiter_email']}")
            bonus += 25.0
        if _extract_domain(a.get("recruiter_email")) and _extract_domain(a.get("recruiter_email")) == _extract_domain(b.get("recruiter_email")):
            evidence.append(f"Shared email domain: {_extract_domain(a.get('recruiter_email'))}")
        if sig_overlap:
            evidence.append(f"Co-occurring red flags ({len(sig_overlap)})")
            bonus += min(20.0, len(sig_overlap) * 8.0)
        if inter:
            evidence.append(f"Shared narrative keywords: {', '.join(inter[:6])}")

        score = round(min(98.0, jaccard * 1.4 + bonus), 1)
        return DnaMatchSchema(
            pair_id=f"{a['id']}::{b['id']}",
            source_id=a["id"],
            source_title=a["title"],
            target_id=b["id"],
            target_title=b["title"],
            similarity_score=score,
            matching_characteristics=sig_overlap + inter[:6],
            supporting_evidence=evidence or ["Low textual overlap"],
            related_case_id=a.get("case_id") or b.get("case_id"),
            disclaimer="Similarity score highlights overlapping structure/text only and does not confirm fraud.",
            data_origin="live" if a["data_origin"] == "live" and b["data_origin"] == "live" else "demo_seed",
        )

    async def get_black_box_dossier(self, item_id: str) -> Optional[BlackBoxDossierResponse]:
        # Try analysis first, then case
        analysis = await self.analysis_repo.get_analysis_by_id(item_id)
        cases = await self.intel_repo.list_cases()
        linked_case = next(
            (c for c in cases if c.case_id == item_id or c.analysis_id == item_id), None
        )
        if analysis is None and linked_case is None:
            return None

        if analysis is not None:
            raw_ana = analysis.model_dump(mode="python")
            submitted = raw_ana.get("submitted_input") or {
                "jobTitle": analysis.job_title,
                "companyName": analysis.company_name or "",
            }
            job_title = analysis.job_title
            company_name = analysis.company_name or "Company unspecified"
            created_at = analysis.created_at
            ai_assessment = {
                "prediction": analysis.prediction.value,
                "risk_level": analysis.risk_level.value,
                "fraud_risk_score": analysis.fraud_risk_score,
                "model_name": analysis.model_name,
                "model_status": analysis.model_status,
                "is_demo_fallback": analysis.model_info.is_demo_fallback,
                "raw_model_score": analysis.model_info.raw_model_score,
                "explanation": analysis.explanation,
                "indicators": [ind.model_dump(mode="json") for ind in analysis.suspicious_indicators],
            }
            salary_reality = raw_ana.get("salary_reality")
            ext_checks = [d.model_dump(mode="json") for d in analysis.data_sources]
            origin = "live"
            rec_email = submitted.get("recruiterEmail")
        else:
            assert linked_case is not None
            job_title = linked_case.job_title
            company_name = linked_case.company_name
            created_at = linked_case.created_at
            rec_email = linked_case.recruiter_email
            submitted = {
                "jobTitle": linked_case.job_title,
                "companyName": linked_case.company_name,
                "recruiterName": linked_case.recruiter_name,
                "recruiterEmail": linked_case.recruiter_email,
                "reportSource": linked_case.report_source,
            }
            ai_assessment = {
                "prediction": "Potentially Fraudulent" if linked_case.risk_score >= 45 else "Genuine",
                "risk_level": linked_case.severity,
                "fraud_risk_score": linked_case.risk_score,
                "model_name": "heuristic-demo-fallback",
                "model_status": "demo_seed",
                "is_demo_fallback": True,
                "raw_model_score": None,
                "explanation": "; ".join(linked_case.ai_findings) or linked_case.report_source,
                "indicators": [
                    {"title": f, "severity": linked_case.severity.lower(), "description": f}
                    for f in linked_case.ai_findings
                ],
            }
            salary_reality = None
            ext_checks = []
            origin = linked_case.data_origin

        recruiters = await self.intel_repo.list_recruiters()
        matched_rec = next(
            (
                r
                for r in recruiters
                if (rec_email and r.email_address.lower() == str(rec_email).lower())
                or r.claimed_company.lower() == company_name.lower()
            ),
            None,
        )

        # DNA matches for this ID
        dna = await self.get_dna_clusters()
        dna_matches = [
            DnaMatchSchema.model_validate(m)
            for m in dna["matches"]
            if m["source_id"] == item_id or m["target_id"] == item_id
        ][:5]

        # Network entities connected to this item
        net = await self.get_scam_network()
        net_nodes = [
            n
            for n in net.nodes
            if n.reference_id == item_id or company_name.lower() in n.label.lower()
        ][:8]

        # Community reports mentioning same title or ID
        _, all_reps, _ = await self.report_repo.list_reports(limit=50, offset=0)
        rel_reports = [
            rep.model_dump(mode="json")
            for rep in all_reps
            if rep.analysis_id == item_id
            or company_name.lower() in (rep.company_name or "").lower()
            or job_title.lower() in rep.job_title.lower()
        ]

        timeline: List[CaseTimelineEventSchema] = []
        if linked_case:
            timeline.extend(linked_case.timeline)
        timeline.append(
            CaseTimelineEventSchema(
                timestamp=created_at,
                actor="Black Box Forensic Indexer",
                action="Record Indexed",
                details=f"Compiled submission, AI red flags, DNA matches, and trust checks for {item_id}.",
            )
        )
        timeline.sort(key=lambda t: t.timestamp, reverse=True)

        return BlackBoxDossierResponse(
            item_id=item_id,
            job_title=job_title,
            company_name=company_name,
            created_at=created_at,
            submitted_posting=submitted,
            extracted_details={
                "location": submitted.get("location") or "Not specified",
                "salary_offered": submitted.get("salaryOffered") or "Not specified",
                "employment_type": submitted.get("employmentType") or "Not specified",
                "recruiter_email": rec_email or "Not specified",
                "application_url": submitted.get("jobUrl") or "Not specified",
            },
            recruiter_dossier=matched_rec,
            salary_reality=salary_reality,
            ai_assessment=ai_assessment,
            dna_matches=dna_matches,
            network_entities=net_nodes,
            external_verification=ext_checks,
            community_reports=rel_reports,
            case_record=linked_case,
            audit_timeline=timeline,
            data_origin=origin,  # type: ignore[arg-type]
        )

    async def get_ai_decisions(self) -> Dict[str, Any]:
        live = await self._all_live_analyses(limit=80)
        reviews = await self.intel_repo.get_ai_reviews()
        records = []
        mistake_candidates = []

        for r in live:
            aid = str(r.get("analysis_id"))
            score = int(r.get("fraud_risk_score", 0))
            inds = r.get("suspicious_indicators", [])
            rev = reviews.get(aid, {"human_review_status": "pending_review", "reviewer_note": None})

            mistake_reason = None
            if 35 <= score <= 65:
                mistake_reason = "Borderline risk score (35–65) requiring human adjudication."
            elif score >= 65 and len(inds) <= 1:
                mistake_reason = "High score with limited indicator breadth — verify for false positive."
            elif score < 35 and r.get("submitted_input", {}).get("askedForFee") == "yes":
                mistake_reason = "Fee flag reported while overall score stayed low — verify for false negative."
            if rev.get("human_review_status") in ("false_positive", "false_negative", "needs_more_evidence"):
                mistake_reason = f"Human Reviewer Flagged: {rev['human_review_status'].replace('_', ' ')}"

            entry = {
                "analysis_id": aid,
                "job_title": r.get("job_title"),
                "company_name": r.get("company_name") or "Unspecified",
                "prediction": r.get("prediction"),
                "risk_score": score,
                "risk_level": r.get("risk_level"),
                "confidence_note": "Derived rule score (demo fallback)" if r.get("model_status") != "loaded" else "ML model prediction + rules",
                "model_name": r.get("model_name"),
                "created_at": r.get("created_at"),
                "explanation": r.get("explanation"),
                "indicators": inds[:6],
                "human_review_status": rev["human_review_status"],
                "reviewer_note": rev.get("reviewer_note"),
                "mistake_flag": mistake_reason,
            }
            records.append(entry)
            if mistake_reason:
                mistake_candidates.append(entry)

        return {
            "records": records,
            "mistake_hunter": mistake_candidates,
            "approval_policy": "Reviewed cases added to the evaluation dataset require manual admin approval and offline evaluation before any model update.",
        }

    async def review_ai_decision(
        self,
        analysis_id: str,
        payload: AiDecisionReviewRequest,
        *,
        actor_id: str,
        actor_name: str,
    ) -> Dict[str, Any]:
        rec = await self.intel_repo.set_ai_review(
            analysis_id, payload.human_review_status, payload.reviewer_note, actor_name
        )
        added_eval = None
        if payload.submit_to_eval_dataset:
            ana = await self.analysis_repo.get_analysis_by_id(analysis_id)
            if ana is not None:
                raw = ana.model_dump(mode="python")
                desc = (raw.get("submitted_input") or {}).get("jobDescription") or ana.explanation
                exp_label = payload.expected_label or (
                    "fraudulent" if ana.risk_level.value == "High" else "genuine"
                )
                added_eval = await self.intel_repo.add_eval_sample(
                    EvalSampleCreateRequest(
                        job_title=ana.job_title,
                        company_name=ana.company_name or "Scanned Company",
                        job_description=str(desc)[:9000],
                        expected_label=exp_label,
                    ),
                    source_analysis_id=analysis_id,
                    origin="live",
                )

        await self.intel_repo.append_audit_log(
            actor_id=actor_id,
            actor_name=actor_name,
            action="AI_DECISION_REVIEWED",
            target_type="analysis",
            target_id=analysis_id,
            updated_value=payload.human_review_status,
        )
        return {"review": rec, "eval_sample": added_eval.model_dump(mode="json") if added_eval else None}

    async def list_salary_benchmarks(self) -> List[SalaryBenchmarkEntrySchema]:
        entries: List[SalaryBenchmarkEntrySchema] = []
        raw = json.loads(_BENCHMARK_FILE.read_text(encoding="utf-8"))
        for idx, b in enumerate(raw.get("benchmarks", [])):
            cdate = str(b.get("collection_date", "2026-01-01"))
            entries.append(
                SalaryBenchmarkEntrySchema(
                    benchmark_id=f"BM-BUILTIN-{idx+1}",
                    role_category=str(b.get("role_keywords", [b.get("role_matched", "General")])[0]).title(),
                    location=str(b.get("geography", "India")),
                    currency=str(b.get("currency", "INR")),
                    period=str(b.get("period", "monthly")),
                    experience_level=str(b.get("experience_tier", "fresher")),
                    min_expected=float(b.get("min_expected", 0)),
                    median_expected=float(b.get("median_expected", 0)),
                    max_expected=float(b.get("max_expected", 0)),
                    upper_plausible=float(b.get("upper_plausible", 0)),
                    source_name=str(b.get("source_name", "Curated Benchmark")),
                    collection_date=cdate,
                    is_outdated=cdate < "2025-10-01",
                    data_origin="live",
                )
            )
        custom = await self.intel_repo.list_custom_benchmarks()
        for bid, doc in custom.items():
            entries.insert(0, SalaryBenchmarkEntrySchema.model_validate({**doc, "benchmark_id": bid}))
        return entries

    async def upsert_salary_benchmark(
        self, payload: SalaryBenchmarkUpsertRequest, *, actor_id: str, actor_name: str
    ) -> SalaryBenchmarkEntrySchema:
        import uuid

        bid = f"BM-CST-{uuid.uuid4().hex[:5].upper()}"
        doc = {
            "benchmark_id": bid,
            "role_category": payload.role_category.strip(),
            "location": payload.location.strip(),
            "currency": payload.currency.upper(),
            "period": payload.period,
            "experience_level": payload.experience_level,
            "min_expected": payload.min_expected,
            "median_expected": payload.median_expected,
            "max_expected": payload.max_expected,
            "upper_plausible": payload.upper_plausible,
            "source_name": payload.source_name.strip(),
            "collection_date": _now_utc().strftime("%Y-%m-%d"),
            "is_outdated": False,
            "data_origin": "live",
        }
        await self.intel_repo.upsert_custom_benchmark(bid, doc)
        await self.intel_repo.append_audit_log(
            actor_id=actor_id,
            actor_name=actor_name,
            action="ADDED_SALARY_BENCHMARK",
            target_type="salary_benchmark",
            target_id=bid,
            updated_value=f"{payload.role_category} ({payload.location})",
        )
        return SalaryBenchmarkEntrySchema.model_validate(doc)

    async def get_salary_anomalies(self) -> Dict[str, Any]:
        live = await self._all_live_analyses(limit=80)
        anomalies = []
        for r in live:
            sr = r.get("salary_reality")
            if not sr:
                continue
            status = str(sr.get("status", ""))
            if status in ("Unusually High", "Above Typical Range", "Below Typical Range"):
                bm = sr.get("benchmark") or {}
                anomalies.append(
                    {
                        "analysis_id": r.get("analysis_id"),
                        "job_title": r.get("job_title"),
                        "company_name": r.get("company_name") or "Unspecified",
                        "advertised_salary": sr.get("advertised_salary_raw") or "Unknown",
                        "status": status,
                        "benchmark_median": bm.get("median_expected"),
                        "benchmark_currency": bm.get("currency"),
                        "role_category": bm.get("role_matched") or r.get("job_title"),
                        "location": bm.get("geography") or "Unspecified",
                        "experience_level": bm.get("experience_tier") or "Unspecified",
                        "associated_flags": [str(ind.get("title", "")) for ind in r.get("suspicious_indicators", [])[:3]],
                    }
                )
        return {
            "anomalies": anomalies,
            "policy_note": "High or unusual compensation alone never classifies an opportunity as fraudulent; corroborate with fee, channel, or domain evidence.",
        }

    async def run_evaluation(self, *, actor_id: str, actor_name: str) -> Dict[str, Any]:
        samples = await self.intel_repo.list_eval_samples()
        artifact = self.model_loader.get_artifact()
        thresh = (await self.platform_repo.get_admin_settings()).fraud_prediction_threshold

        tp = fp = tn = fn = 0
        updates: Dict[str, Tuple[str, int, bool]] = {}
        for sample in samples:
            req = JobAnalysisRequest(
                job_title=sample.job_title,
                company_name=sample.company_name,
                job_description=sample.job_description,
            )
            risk_res = self.risk_service.analyze(req)
            pred_res = self.predictor.predict(req)
            score = risk_res.risk_score
            if not pred_res.is_demo_fallback and pred_res.raw_score is not None:
                score = max(score, int(round(0.6 * pred_res.raw_score * 100 + 0.4 * score)))
            pred_label = "fraudulent" if score >= thresh else "genuine"
            correct = pred_label == sample.expected_label
            updates[sample.sample_id] = (pred_label, score, correct)
            if sample.expected_label == "fraudulent":
                if pred_label == "fraudulent":
                    tp += 1
                else:
                    fn += 1
            else:
                if pred_label == "fraudulent":
                    fp += 1
                else:
                    tn += 1

        updated_samples = await self.intel_repo.update_eval_predictions(updates)
        precision = round(tp / (tp + fp), 3) if (tp + fp) > 0 else 0.0
        recall = round(tp / (tp + fn), 3) if (tp + fn) > 0 else 0.0
        f1 = (
            round(2 * precision * recall / (precision + recall), 3)
            if (precision + recall) > 0
            else 0.0
        )

        await self.intel_repo.append_audit_log(
            actor_id=actor_id,
            actor_name=actor_name,
            action="RAN_EVALUATION_SUITE",
            target_type="ai_evaluation",
            target_id=artifact.model_name,
            updated_value=f"n={len(updated_samples)} P={precision} R={recall} F1={f1}",
        )

        return {
            "model_name": artifact.model_name,
            "model_status": artifact.model_status,
            "is_demo_workspace": artifact.is_demo_fallback,
            "workspace_note": (
                "Evaluation executed against the deterministic heuristic rules engine (Demo Evaluation Workspace) because no trained ML model file is loaded."
                if artifact.is_demo_fallback
                else f"Evaluation executed against loaded model '{artifact.model_name}' over admin-curated benchmark samples."
            ),
            "sample_count": len(updated_samples),
            "metrics": {
                "precision": precision,
                "recall": recall,
                "f1_score": f1,
                "true_positives": tp,
                "false_positives": fp,
                "true_negatives": tn,
                "false_negatives": fn,
            },
            "samples": [s.model_dump(mode="json") for s in updated_samples],
        }

    async def get_threat_forecasting(self) -> Dict[str, Any]:
        live = await self._all_live_analyses(limit=100)
        cases = await self.intel_repo.list_cases()
        cat_counts: Counter[str] = Counter()
        domain_counts: Counter[str] = Counter()
        technique_counts: Counter[str] = Counter()

        for r in live:
            sub = r.get("submitted_input") or {}
            dom = _extract_domain(sub.get("recruiterEmail") or sub.get("jobUrl"))
            if dom:
                domain_counts[dom] += 1
            for ind in r.get("suspicious_indicators", []):
                cat_counts[str(ind.get("category", "other"))] += 1
                technique_counts[str(ind.get("title", "pattern"))] += 1

        for c in cases:
            dom = _extract_domain(c.recruiter_email)
            if dom:
                domain_counts[dom] += 1
            for f in c.ai_findings:
                technique_counts[f[:54]] += 1

        return {
            "emerging_patterns": [
                {"pattern": k, "occurrences": v} for k, v in technique_counts.most_common(6)
            ],
            "repeated_domains": [
                {"domain": d, "occurrences": c} for d, c in domain_counts.most_common(6)
            ],
            "category_momentum": [
                {"category": k, "count": v} for k, v in cat_counts.most_common(6)
            ],
            "forecast_caveat": "Trend indicators summarize historical frequency across stored platform scans and demo case clusters. They describe observed pattern momentum and do not guarantee future scam volumes.",
        }

    async def moderate_community_report(
        self,
        report_id: str,
        payload: CommunityReportModerationRequest,
        *,
        actor_id: str,
        actor_name: str,
    ) -> Dict[str, Any]:
        status_map = {
            "approve": "Resolved",
            "reject": "Rejected",
            "flag_spam": "Rejected (Spam)",
            "merge_duplicate": "Resolved (Merged)",
            "mark_verified": "Under Review",
            "mark_unverified": "Pending",
            "mark_under_investigation": "Under Review",
            "publish_alert": "Resolved",
        }
        next_status = status_map[payload.action]
        updated = await self.report_repo.update_report_status(report_id, next_status)
        if updated is None:
            raise KeyError(f"Report '{report_id}' not found.")

        await self.intel_repo.set_report_moderation_meta(
            report_id,
            {
                "verification_badge": payload.action.replace("mark_", ""),
                "moderator_note": payload.note,
                "merged_into": payload.merge_target_id,
                "updated_by": actor_name,
            },
        )
        created_alert = None
        if payload.action == "publish_alert":
            created_alert = await self.intel_repo.create_alert(
                SafetyAlertCreateRequest(
                    title=f"Community Warning: {updated.job_title}",
                    summary=updated.details[:600],
                    severity="High",
                    affected_categories=[updated.report_reason.replace("_", " ").title()],
                    supporting_evidence=f"Published from moderated community report {report_id} (reporter anonymized).",
                ),
                actor_name=actor_name,
                origin="live",
            )

        await self.intel_repo.append_audit_log(
            actor_id=actor_id,
            actor_name=actor_name,
            action=f"REPORT_{payload.action.upper()}",
            target_type="scam_report",
            target_id=report_id,
            updated_value=next_status,
        )
        return {
            "report": updated.model_dump(mode="json"),
            "published_alert": created_alert.model_dump(mode="json") if created_alert else None,
        }
