"""Module 1: Salary Reality Check analysis grounded in curated regional benchmarks."""

import json
import re
from datetime import datetime, timezone
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from app.schemas.analysis import (
    DataSourceRecord,
    SalaryBenchmarkRange,
    SalaryComparisonLabel,
    SalaryRealityResult,
    WorkingHoursCompensation,
)
from app.schemas.job import JobAnalysisRequest

_BENCHMARK_FILE = Path(__file__).resolve().parents[1] / "data" / "salary_benchmarks.json"

_INDIA_LOCATION_HINTS = (
    "india",
    "bengaluru",
    "bangalore",
    "mumbai",
    "delhi",
    "hyderabad",
    "pune",
    "chennai",
    "noida",
    "gurgaon",
    "gurugram",
    "kolkata",
)

_US_LOCATION_HINTS = (
    "united states",
    "usa",
    "u.s.",
    "san francisco",
    "new york",
    "seattle",
    "austin",
    "boston",
    "chicago",
    "california",
    "texas",
    "washington",
)

_AMOUNT_PARSE_RE = re.compile(
    r"(?:(?P<curr_pre>₹|inr|rs\.?|\$|usd|€|eur|£|gbp)\s*)?"
    r"(?P<num1>\d[\d,]*(?:\.\d+)?)\s*(?P<suf1>k|lpa|lac|lakh|lakhs|m)?\s*"
    r"(?:(?:-|to|–)\s*(?:₹|inr|rs\.?|\$|usd|€|eur|£|gbp)?\s*(?P<num2>\d[\d,]*(?:\.\d+)?)\s*(?P<suf2>k|lpa|lac|lakh|lakhs|m)?)?"
    r"(?:\s*(?P<curr_post>usd|inr|rs\.?|lpa|eur|gbp))?"
    r"(?:\s*(?:/|\bper\b|\ba\b)\s*(?P<unit>hr|hour|day|daily|wk|week|weekly|mo|month|monthly|yr|year|annual|annually|annum|p\.?a\.?))?",
    re.IGNORECASE,
)

_HOURS_PER_DAY_RE = re.compile(
    r"\b(?:just\s+|only\s+)?(\d+(?:\.\d+)?)\s*(?:[-–to]+\s*(\d+(?:\.\d+)?)\s*)?"
    r"(?:hrs?|hours?)\s*(?:/|\bper\b|\ba\b)\s*day\b",
    re.IGNORECASE,
)

_HOURS_PER_WEEK_RE = re.compile(
    r"\b(\d+(?:\.\d+)?)\s*(?:[-–to]+\s*(\d+(?:\.\d+)?)\s*)?"
    r"(?:hrs?|hours?)\s*(?:/|\bper\b|\ba\b)\s*(?:wk|week)\b",
    re.IGNORECASE,
)

_SENIORITY_RE = re.compile(
    r"\b(staff|principal|senior|sr\.?|lead|architect|manager|director|head\s+of)\b",
    re.IGNORECASE,
)
_MID_EXPERIENCE_RE = re.compile(r"\b([2-5])\s*(?:\+|-|\sto\s)?\s*(?:years?|yrs?)\b", re.IGNORECASE)
_SENIOR_EXPERIENCE_RE = re.compile(
    r"\b([6-9]|1\d)\s*\+?\s*(?:years?|yrs?)\b", re.IGNORECASE
)
_INTERN_RE = re.compile(r"\b(intern|internship|trainee|apprentice)\b", re.IGNORECASE)
_ENTRY_RE = re.compile(
    r"\b(fresher|entry[\s-]*level|no\s+experience|0[\s-]*1\s*year|0\s*years?|junior|jr\.?)\b",
    re.IGNORECASE,
)

_PERIOD_TO_ANNUAL_FACTOR: Dict[str, float] = {
    "annually": 1.0,
    "monthly": 12.0,
    "weekly": 52.0,
    "daily": 260.0,
    "hourly": 2080.0,
}


@lru_cache(maxsize=1)
def load_benchmark_catalog() -> Dict[str, Any]:
    """Load curated salary benchmark JSON once and keep metadata intact."""
    raw = json.loads(_BENCHMARK_FILE.read_text(encoding="utf-8"))
    return raw


def get_benchmark_metadata_summary() -> Dict[str, Any]:
    """Return documented benchmark sources and count for transparency endpoints."""
    catalog = load_benchmark_catalog()
    return {
        "metadata": catalog.get("metadata", {}),
        "benchmark_count": len(catalog.get("benchmarks", [])),
    }


def _detect_currency(text: str, location_hint: str) -> Optional[str]:
    lower = text.lower()
    if any(tok in lower for tok in ("₹", "inr", "rs.", "rs ", "lpa", "lakh", "lac")):
        return "INR"
    if "$" in lower or "usd" in lower:
        return "USD"
    if "€" in lower or "eur" in lower:
        return "EUR"
    if "£" in lower or "gbp" in lower:
        return "GBP"

    loc_lower = location_hint.lower()
    if any(city in loc_lower for city in _INDIA_LOCATION_HINTS):
        return "INR"
    if any(city in loc_lower for city in _US_LOCATION_HINTS):
        return "USD"
    return None


def _normalize_period(raw_period: Optional[str], suffix_hint: str = "") -> Optional[str]:
    combined = f"{raw_period or ''} {suffix_hint}".lower().strip()
    if not combined:
        return None
    if any(tok in combined for tok in ("lpa", "yr", "year", "annual", "annum", "p.a")):
        return "annually"
    if any(tok in combined for tok in ("mo", "month", "stipend")):
        return "monthly"
    if any(tok in combined for tok in ("wk", "week")):
        return "weekly"
    if any(tok in combined for tok in ("day", "daily")):
        return "daily"
    if any(tok in combined for tok in ("hr", "hour")):
        return "hourly"
    return None


def _scale_amount(value: float, suffix: Optional[str]) -> float:
    if not suffix:
        return value
    s = suffix.lower()
    if s == "k":
        return value * 1000.0
    if s in {"lpa", "lac", "lakh", "lakhs"}:
        return value * 100000.0
    if s == "m":
        return value * 1000000.0
    return value


def _parse_salary_offer(
    salary_raw: Optional[str],
    explicit_period: Optional[str],
    location_hint: str,
) -> Optional[Tuple[Optional[str], Optional[str], float, float]]:
    if not salary_raw or not salary_raw.strip():
        return None

    text = salary_raw.strip()
    best_match = None
    for candidate in _AMOUNT_PARSE_RE.finditer(text):
        if candidate.group("num1"):
            best_match = candidate
            break
    if best_match is None:
        return None

    try:
        n1 = float(best_match.group("num1").replace(",", ""))
    except ValueError:
        return None

    suf1 = best_match.group("suf1")
    suf2 = best_match.group("suf2") or suf1
    # Handle cases like "12-18 LPA" where suffix attaches only to upper number
    if suf2 and not suf1 and suf2.lower() in {"k", "lpa", "lac", "lakh", "lakhs", "m"}:
        suf1 = suf2

    min_amt = _scale_amount(n1, suf1)
    if best_match.group("num2"):
        try:
            n2 = float(best_match.group("num2").replace(",", ""))
            max_amt = _scale_amount(n2, suf2)
        except ValueError:
            max_amt = min_amt
    else:
        max_amt = min_amt

    if max_amt < min_amt:
        min_amt, max_amt = max_amt, min_amt

    currency = _detect_currency(text, location_hint)
    unit_hint = " ".join(
        p for p in (best_match.group("unit"), suf1, suf2, best_match.group("curr_post"), text) if p
    )
    period = _normalize_period(explicit_period, unit_hint)

    # Heuristic guard: if LPA appeared anywhere in string, enforce annual
    if re.search(r"\blpa\b|\bper\s+annum\b", text, re.IGNORECASE):
        period = "annually"

    return currency, period, min_amt, max_amt


def _extract_working_hours(
    job: JobAnalysisRequest,
) -> Tuple[Optional[float], float, str]:
    if job.working_hours_per_week is not None:
        hrs = float(job.working_hours_per_week)
        return hrs, hrs, "stated_input"

    combined = f"{job.salary or ''} {job.job_description}"
    per_week = _HOURS_PER_WEEK_RE.search(combined)
    if per_week:
        low = float(per_week.group(1))
        high = float(per_week.group(2)) if per_week.group(2) else low
        hrs = (low + high) / 2.0
        if 1.0 <= hrs <= 100.0:
            return hrs, hrs, "extracted_from_text"

    per_day = _HOURS_PER_DAY_RE.search(combined)
    if per_day:
        low = float(per_day.group(1))
        high = float(per_day.group(2)) if per_day.group(2) else low
        weekly = ((low + high) / 2.0) * 5.0
        if 1.0 <= weekly <= 100.0:
            return weekly, weekly, "extracted_from_text"

    emp_lower = (job.employment_type or "").lower()
    if "part" in emp_lower:
        return None, 20.0, "standard_part_time_assumed"
    return None, 40.0, "standard_full_time_assumed"


def _infer_experience_tier(job: JobAnalysisRequest) -> str:
    title_type = f"{job.job_title} {job.employment_type or ''}"
    if _INTERN_RE.search(title_type):
        return "intern"

    exp_text = f"{job.job_title} {job.experience_required or ''} {job.job_description[:400]}"
    if _SENIORITY_RE.search(job.job_title) or _SENIOR_EXPERIENCE_RE.search(
        job.experience_required or ""
    ):
        return "senior"
    if _ENTRY_RE.search(exp_text):
        return "entry"
    if _MID_EXPERIENCE_RE.search(job.experience_required or ""):
        return "mid"
    if _MID_EXPERIENCE_RE.search(job.job_description[:500]):
        return "mid"
    return "entry"


def _infer_geography(job: JobAnalysisRequest, currency: Optional[str]) -> Optional[str]:
    loc = (job.location or "").lower()
    if any(hint in loc for hint in _INDIA_LOCATION_HINTS) or currency == "INR":
        return "India"
    if any(hint in loc for hint in _US_LOCATION_HINTS) or currency == "USD":
        return "United States"
    return None


def _match_benchmark(
    *,
    job: JobAnalysisRequest,
    currency: str,
    experience_tier: str,
    geography: str,
) -> Optional[Tuple[Dict[str, Any], Dict[str, Any]]]:
    catalog = load_benchmark_catalog()
    sources_map = {
        s["id"]: s for s in catalog.get("metadata", {}).get("sources", []) if "id" in s
    }

    title_and_skills = " ".join(
        [
            job.job_title.lower(),
            (job.industry or "").lower(),
            " ".join(job.required_skills or []).lower(),
        ]
    )

    best_score = 0
    best_entry: Optional[Dict[str, Any]] = None

    for entry in catalog.get("benchmarks", []):
        if entry.get("currency") != currency or entry.get("geography") != geography:
            continue

        keywords = [kw.lower() for kw in entry.get("keywords", [])]
        kw_hits = sum(2 if kw in job.job_title.lower() else 1 for kw in keywords if kw in title_and_skills)
        if kw_hits == 0:
            continue

        score = kw_hits * 10
        if entry.get("experience_tier") == experience_tier:
            score += 20
        elif entry.get("experience_tier") == "entry" and experience_tier == "mid":
            score += 4

        emp_lower = (job.employment_type or "").lower()
        if "intern" in emp_lower and entry.get("experience_tier") == "intern":
            score += 15

        if score > best_score:
            best_score = score
            best_entry = entry

    if best_entry is None or best_score < 15:
        return None

    source_meta = sources_map.get(best_entry.get("source_id", ""), {})
    return best_entry, source_meta


class SalaryRealityService:
    """Evaluates advertised compensation against documented market benchmarks."""

    def analyze(self, job: JobAnalysisRequest) -> SalaryRealityResult:
        now = datetime.now(timezone.utc)
        catalog = load_benchmark_catalog()
        catalog_sources = [
            DataSourceRecord(
                source_name=src["source_name"],
                source_url=src.get("source_url"),
                retrieved_at=now,
                verification_status="curated_dataset",
                freshness=f"Dataset v{catalog.get('metadata', {}).get('dataset_version', '2025.1')} ({src.get('collection_date', 'unknown')})",
            )
            for src in catalog.get("metadata", {}).get("sources", [])
        ]

        missing_inputs: List[str] = []
        if not job.industry:
            missing_inputs.append("industry")
        if not job.location:
            missing_inputs.append("location")
        if not job.work_mode:
            missing_inputs.append("work_mode")
        if not job.employment_type:
            missing_inputs.append("employment_type")
        if not job.experience_required:
            missing_inputs.append("required_experience")
        if not job.required_skills:
            missing_inputs.append("required_skills")
        if not job.education_required:
            missing_inputs.append("education_requirements")
        if not job.company_size:
            missing_inputs.append("company_size")
        if not job.benefits:
            missing_inputs.append("benefits_and_variable_comp")

        stated_hours, assumed_hours, hours_source = _extract_working_hours(job)
        if stated_hours is None:
            missing_inputs.append("working_hours")

        parsed = _parse_salary_offer(
            job.salary, job.salary_period, job.location or job.job_description[:200]
        )

        extracted_context = {
            "inferred_experience_tier": _infer_experience_tier(job),
            "work_mode": job.work_mode or ("remote" if "remote" in f"{job.location or ''} {job.job_title}".lower() else None),
            "stated_hours_per_week": stated_hours,
        }

        if not job.salary:
            missing_inputs.insert(0, "advertised_salary")
            return SalaryRealityResult(
                status="Insufficient Benchmark Data",
                advertised_salary_raw=None,
                missing_inputs=missing_inputs,
                extracted_context=extracted_context,
                explanation=(
                    "Advertised salary was not provided in this posting. Missing compensation data "
                    "does not indicate fraud on its own, though confirming pay expectations before "
                    "interviewing is recommended."
                ),
                sources=catalog_sources[:1],
            )

        if parsed is None:
            return SalaryRealityResult(
                status="Insufficient Benchmark Data",
                advertised_salary_raw=job.salary,
                missing_inputs=missing_inputs,
                extracted_context=extracted_context,
                explanation=(
                    f"Could not extract numeric compensation figures from '{job.salary}'. "
                    "Unable to perform a numeric benchmark comparison without fabricated assumptions."
                ),
                sources=catalog_sources[:1],
            )

        currency, period, amt_min, amt_max = parsed
        if currency is None:
            missing_inputs.append("currency")
        if period is None:
            missing_inputs.append("salary_period")

        if currency is None or period is None:
            return SalaryRealityResult(
                status="Insufficient Benchmark Data",
                advertised_salary_raw=job.salary,
                parsed_currency=currency,
                parsed_period=period,
                parsed_amount_min=amt_min,
                parsed_amount_max=amt_max,
                missing_inputs=missing_inputs,
                extracted_context=extracted_context,
                explanation=(
                    "The advertised compensation lacks an unambiguous currency or pay period "
                    "(hourly/monthly/annually), so market benchmark comparison cannot be completed reliably."
                ),
                sources=catalog_sources[:1],
            )

        factor = _PERIOD_TO_ANNUAL_FACTOR[period]
        raw_annual_min = amt_min * factor
        raw_annual_max = amt_max * factor

        # Hours-normalized compensation
        # Standard full-time comparison assumes 2080 hrs/year.
        # If stated working hours differ sharply from 40 hrs/week, compute true hourly & normalized 40hr-equivalent annualized value.
        if period == "hourly":
            eff_hourly_min = amt_min
            eff_hourly_max = amt_max
            annualized_min = amt_min * assumed_hours * 52.0
            annualized_max = amt_max * assumed_hours * 52.0
        else:
            weekly_min = raw_annual_min / 52.0
            weekly_max = raw_annual_max / 52.0
            eff_hourly_min = round(weekly_min / max(assumed_hours, 1.0), 2)
            eff_hourly_max = round(weekly_max / max(assumed_hours, 1.0), 2)
            annualized_min = round(raw_annual_min, 2)
            annualized_max = round(raw_annual_max, 2)

        # Full-time 40h equivalent rate for anomaly check on low-hour high-pay offers
        fte_equivalent_min = round(eff_hourly_min * 2080.0, 2)
        fte_equivalent_max = round(eff_hourly_max * 2080.0, 2)

        wh_comp = WorkingHoursCompensation(
            stated_hours_per_week=round(stated_hours, 1) if stated_hours is not None else None,
            assumed_hours_per_week=round(assumed_hours, 1),
            hours_source=hours_source,
            effective_hourly_min=round(eff_hourly_min, 2),
            effective_hourly_max=round(eff_hourly_max, 2),
            annualized_min=round(annualized_min, 2),
            annualized_max=round(annualized_max, 2),
            currency=currency,
        )

        exp_tier = _infer_experience_tier(job)
        geography = _infer_geography(job, currency)
        if geography is None:
            return SalaryRealityResult(
                status="Insufficient Benchmark Data",
                advertised_salary_raw=job.salary,
                parsed_currency=currency,
                parsed_period=period,
                parsed_amount_min=amt_min,
                parsed_amount_max=amt_max,
                working_hours_compensation=wh_comp,
                missing_inputs=missing_inputs,
                extracted_context=extracted_context,
                explanation=(
                    f"No documented salary benchmark dataset is configured for currency '{currency}' "
                    "and the supplied geography. Returning Insufficient Benchmark Data without inventing figures."
                ),
                sources=catalog_sources[:1],
            )

        matched = _match_benchmark(
            job=job,
            currency=currency,
            experience_tier=exp_tier,
            geography=geography,
        )
        if matched is None:
            return SalaryRealityResult(
                status="Insufficient Benchmark Data",
                advertised_salary_raw=job.salary,
                parsed_currency=currency,
                parsed_period=period,
                parsed_amount_min=amt_min,
                parsed_amount_max=amt_max,
                working_hours_compensation=wh_comp,
                missing_inputs=missing_inputs,
                extracted_context=extracted_context,
                explanation=(
                    f"No verified benchmark entry matched '{job.job_title}' ({exp_tier}, {currency}, {geography}) "
                    "in the curated salary catalog. Returning Insufficient Benchmark Data rather than fabricating a range."
                ),
                sources=catalog_sources[:1],
            )

        entry, source_meta = matched
        p25 = float(entry["annual_p25"])
        median = float(entry["annual_median"])
        p75 = float(entry["annual_p75"])
        p90 = float(entry["annual_p90"])

        benchmark = SalaryBenchmarkRange(
            currency=currency,
            period="annually",
            min_expected=p25,
            median_expected=median,
            max_expected=p75,
            upper_plausible=p90,
            geography=geography,
            role_matched=str(entry["display_role"]),
            experience_tier=str(entry["experience_tier"]),
            sample_size=entry.get("sample_size"),
            collection_date=str(source_meta.get("collection_date", "2024")),
            source_name=str(source_meta.get("source_name", "Curated Reference Benchmarks")),
            source_url=source_meta.get("source_url"),
        )

        # Evaluate nominal annualized salary AND hours-adjusted FTE rate if short hours were explicitly stated
        comparison_mid = (annualized_min + annualized_max) / 2.0
        fte_mid = (fte_equivalent_min + fte_equivalent_max) / 2.0
        anomalies: List[str] = []

        low_hours_extreme = (
            stated_hours is not None
            and stated_hours <= 20.0
            and fte_mid > p90 * 1.35
        )

        if low_hours_extreme:
            status: SalaryComparisonLabel = "Unusually High"
            anomalies.append(
                f"Hours-adjusted compensation (~{currency} {eff_hourly_max:,.0f}/hr across "
                f"{stated_hours:.0f} hrs/wk) scales to ~{currency} {fte_mid:,.0f}/yr full-time equivalent, "
                f"far exceeding the benchmark 90th percentile ({currency} {p90:,.0f}/yr)."
            )
        elif annualized_max < p25 * 0.85:
            status = "Below Typical Range"
            anomalies.append(
                f"Offered compensation sits below the 25th percentile ({currency} {p25:,.0f}/yr) "
                f"for {benchmark.role_matched}."
            )
        elif comparison_mid <= p75 * 1.15:
            status = "Within Expected Range"
        elif comparison_mid <= p90 * 1.25:
            status = "Above Typical Range"
            if exp_tier == "senior":
                anomalies.append(
                    "Compensation exceeds the median benchmark, which can occur for senior roles, "
                    "high-cost hubs, or variable equity/bonus packages."
                )
        else:
            # High compensation with senior credentials should still explain nuance rather than assuming fraud
            status = "Unusually High"
            anomalies.append(
                f"Advertised compensation (~{currency} {comparison_mid:,.0f}/yr) exceeds the 90th "
                f"percentile ({currency} {p90:,.0f}/yr) for {benchmark.role_matched} ({exp_tier})."
            )
            if exp_tier in {"intern", "entry"}:
                anomalies.append(
                    "Entry-level or internship roles promising above-90th-percentile pay warrant careful "
                    "verification of job duties and whether fees or sales quotas apply."
                )

        if period == "daily" and amt_max > 0:
            anomalies.append(
                "Daily-rate offers often indicate short-term contracting or commission work; verify "
                "whether payouts are fixed or quota-dependent."
            )

        explanation = (
            f"Compared '{job.salary}' (~{currency} {comparison_mid:,.0f}/yr; "
            f"~{currency} {eff_hourly_min:,.0f}/hr at {assumed_hours:.0f} hrs/wk) against "
            f"{benchmark.role_matched} ({geography}, P25–P75: {currency} {p25:,.0f}–{p75:,.0f}/yr). "
            f"Classification: {status}. A high salary alone never classifies a posting as fraudulent."
        )

        provenance_record = DataSourceRecord(
            source_name=benchmark.source_name,
            source_url=benchmark.source_url,
            retrieved_at=now,
            verification_status="curated_dataset",
            freshness=f"Collection date: {benchmark.collection_date}",
            notes=(
                f"Matched role='{benchmark.role_matched}', tier='{benchmark.experience_tier}', "
                f"sample_size={benchmark.sample_size}."
            ),
        )

        return SalaryRealityResult(
            status=status,
            advertised_salary_raw=job.salary,
            parsed_currency=currency,
            parsed_period=period,
            parsed_amount_min=amt_min,
            parsed_amount_max=amt_max,
            benchmark=benchmark,
            working_hours_compensation=wh_comp,
            anomaly_indicators=anomalies,
            missing_inputs=missing_inputs,
            extracted_context=extracted_context,
            explanation=explanation,
            sources=[provenance_record],
        )

