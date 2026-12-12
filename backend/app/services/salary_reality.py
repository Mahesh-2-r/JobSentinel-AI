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
    SimpleSalaryAssessmentLabel,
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
) -> Tuple[Optional[float], str]:
    if job.working_hours_per_week is not None:
        hrs = float(job.working_hours_per_week)
        return hrs, "stated_input"

    combined = f"{job.salary or ''} {job.job_description}"
    per_week = _HOURS_PER_WEEK_RE.search(combined)
    if per_week:
        low = float(per_week.group(1))
        high = float(per_week.group(2)) if per_week.group(2) else low
        hrs = (low + high) / 2.0
        if 1.0 <= hrs <= 100.0:
            return hrs, "extracted_from_text"

    per_day = _HOURS_PER_DAY_RE.search(combined)
    if per_day:
        low = float(per_day.group(1))
        high = float(per_day.group(2)) if per_day.group(2) else low
        weekly = ((low + high) / 2.0) * 5.0
        if 1.0 <= weekly <= 100.0:
            return weekly, "extracted_from_text"

    return None, "not_stated"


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
        elif "intern" in emp_lower and entry.get("experience_tier") in {"mid", "senior"}:
            score -= 20

        entry_ind = str(entry.get("industry") or "").lower()
        job_ind = (job.industry or "").lower().strip()
        if job_ind and entry_ind:
            ind_tokens = [t for t in re.findall(r"[a-z]{3,}", job_ind)]
            if any(t in entry_ind for t in ind_tokens):
                score += 10

        if score > best_score:
            best_score = score
            best_entry = entry

    if best_entry is None or best_score < 15:
        return None

    source_meta = sources_map.get(best_entry.get("source_id", ""), {})
    return best_entry, source_meta


def _format_money_short(amount: float, currency: str) -> str:
    sym = {"INR": "₹", "USD": "$", "EUR": "€", "GBP": "£"}.get(currency, f"{currency} ")
    return f"{sym}{round(amount):,.0f}"


class SalaryRealityService:
    """Evaluates advertised compensation against documented market benchmarks."""

    def analyze(self, job: JobAnalysisRequest) -> SalaryRealityResult:
        now = datetime.now(timezone.utc)
        catalog = load_benchmark_catalog()
        meta = catalog.get("metadata", {})
        methodology = str(
            meta.get(
                "methodology",
                "Role, experience tier, employment type, industry, and regional pay normalized against curated OEWS and regional compensation bands.",
            )
        )
        catalog_sources = [
            DataSourceRecord(
                source_name=src["source_name"],
                source_url=src.get("source_url"),
                retrieved_at=now,
                verification_status="curated_dataset",
                freshness=f"Dataset v{meta.get('dataset_version', '2025.1')} ({src.get('collection_date', 'unknown')})",
            )
            for src in meta.get("sources", [])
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

        stated_hours, raw_hours_source = _extract_working_hours(job)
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
            msg = (
                "No salary or stipend was listed in the posting. Missing pay details do not imply fraud, "
                "though asking for written compensation terms before interviewing is good practice."
            )
            return SalaryRealityResult(
                status="Insufficient Benchmark Data",
                simple_assessment="Insufficient market data",
                certainty="low",
                short_explanation=msg,
                warning_signals=[],
                methodology=methodology,
                advertised_salary_raw=None,
                missing_inputs=missing_inputs,
                extracted_context=extracted_context,
                explanation=msg,
                sources=catalog_sources[:1],
            )

        if parsed is None:
            msg = (
                f"No numeric salary range could be extracted from '{job.salary}'. "
                "Comparison could not be completed without guessing missing pay numbers."
            )
            return SalaryRealityResult(
                status="Insufficient Benchmark Data",
                simple_assessment="Insufficient market data",
                certainty="low",
                short_explanation=msg,
                warning_signals=[],
                methodology=methodology,
                advertised_salary_raw=job.salary,
                missing_inputs=missing_inputs,
                extracted_context=extracted_context,
                explanation=msg,
                sources=catalog_sources[:1],
            )

        currency, period, amt_min, amt_max = parsed
        if currency is None:
            missing_inputs.append("currency")
        if period is None:
            missing_inputs.append("salary_period")

        if currency is None or period is None:
            msg = (
                "The stated compensation lacks a clear currency or pay period (hourly, monthly, or annual), "
                "so a reliable market benchmark comparison is not available."
            )
            return SalaryRealityResult(
                status="Insufficient Benchmark Data",
                simple_assessment="Insufficient market data",
                certainty="low",
                short_explanation=msg,
                warning_signals=[],
                methodology=methodology,
                advertised_salary_raw=job.salary,
                parsed_currency=currency,
                parsed_period=period,
                parsed_amount_min=amt_min,
                parsed_amount_max=amt_max,
                missing_inputs=missing_inputs,
                extracted_context=extracted_context,
                explanation=msg,
                sources=catalog_sources[:1],
            )

        factor = _PERIOD_TO_ANNUAL_FACTOR[period]

        # Normalize clearly without silently assuming 40h/week:
        # - If hourly AND hours omitted: do NOT fabricate guaranteed annual income; explicitly mark 40h FTE baseline as an assumption.
        # - If non-hourly AND hours omitted: compute nominal annualized pay directly from pay period without guessing weekly hours.
        eff_hourly_min: Optional[float] = None
        eff_hourly_max: Optional[float] = None
        advertised_annual_min: Optional[float] = None
        advertised_annual_max: Optional[float] = None
        fte_annual_min: Optional[float] = None
        fte_annual_max: Optional[float] = None
        assumed_hours_for_record: Optional[float] = stated_hours
        is_hours_assumed = False
        hours_assumption_note: Optional[str] = None
        effective_hours_source = raw_hours_source

        if period == "hourly":
            eff_hourly_min = round(amt_min, 2)
            eff_hourly_max = round(amt_max, 2)
            if stated_hours is not None:
                advertised_annual_min = round(amt_min * stated_hours * 52.0, 2)
                advertised_annual_max = round(amt_max * stated_hours * 52.0, 2)
                fte_annual_min = round(amt_min * 2080.0, 2)
                fte_annual_max = round(amt_max * 2080.0, 2)
            else:
                # Hourly offer with omitted weekly hours -> compare strictly via an explicitly labelled 40h FTE baseline
                assumed_hours_for_record = 40.0
                is_hours_assumed = True
                effective_hours_source = "explicit_40h_fte_assumption"
                hours_assumption_note = (
                    "Weekly hours were not stated; market comparison converts the hourly rate "
                    "to a standard 40 hrs/week full-time-equivalent baseline (2,080 hrs/yr)."
                )
                fte_annual_min = round(amt_min * 2080.0, 2)
                fte_annual_max = round(amt_max * 2080.0, 2)
        else:
            advertised_annual_min = round(amt_min * factor, 2)
            advertised_annual_max = round(amt_max * factor, 2)
            if stated_hours is not None:
                eff_hourly_min = round((advertised_annual_min / 52.0) / max(stated_hours, 1.0), 2)
                eff_hourly_max = round((advertised_annual_max / 52.0) / max(stated_hours, 1.0), 2)
                fte_annual_min = round(eff_hourly_min * 2080.0, 2)
                fte_annual_max = round(eff_hourly_max * 2080.0, 2)
            else:
                hours_assumption_note = (
                    "Weekly working hours were omitted; pay is compared directly by stated period without guessing hours."
                )

        wh_comp = WorkingHoursCompensation(
            stated_hours_per_week=round(stated_hours, 1) if stated_hours is not None else None,
            assumed_hours_per_week=round(assumed_hours_for_record, 1)
            if assumed_hours_for_record is not None
            else None,
            hours_source=effective_hours_source,
            is_hours_assumed=is_hours_assumed,
            hours_assumption_note=hours_assumption_note,
            effective_hourly_min=eff_hourly_min,
            effective_hourly_max=eff_hourly_max,
            annualized_min=advertised_annual_min,
            annualized_max=advertised_annual_max,
            fte_annualized_min=fte_annual_min,
            fte_annualized_max=fte_annual_max,
            currency=currency,
        )

        exp_tier = _infer_experience_tier(job)
        geography = _infer_geography(job, currency)
        if geography is None:
            msg = (
                f"No reference salary dataset is available for '{currency}' and this location. "
                "No market range was invented."
            )
            return SalaryRealityResult(
                status="Insufficient Benchmark Data",
                simple_assessment="Insufficient market data",
                certainty="low",
                short_explanation=msg,
                warning_signals=[],
                methodology=methodology,
                advertised_salary_raw=job.salary,
                parsed_currency=currency,
                parsed_period=period,
                parsed_amount_min=amt_min,
                parsed_amount_max=amt_max,
                working_hours_compensation=wh_comp,
                missing_inputs=missing_inputs,
                extracted_context=extracted_context,
                explanation=msg,
                sources=catalog_sources[:1],
            )

        matched = _match_benchmark(
            job=job,
            currency=currency,
            experience_tier=exp_tier,
            geography=geography,
        )
        if matched is None:
            msg = (
                f"Insufficient market benchmark data to match '{job.job_title}' ({exp_tier}, {geography}). "
                "Missing comparison data does not mean this posting is unsafe."
            )
            return SalaryRealityResult(
                status="Insufficient Benchmark Data",
                simple_assessment="Insufficient market data",
                certainty="low",
                short_explanation=msg,
                warning_signals=[],
                methodology=methodology,
                advertised_salary_raw=job.salary,
                parsed_currency=currency,
                parsed_period=period,
                parsed_amount_min=amt_min,
                parsed_amount_max=amt_max,
                working_hours_compensation=wh_comp,
                missing_inputs=missing_inputs,
                extracted_context=extracted_context,
                explanation=msg,
                sources=catalog_sources[:1],
            )

        entry, source_meta = matched
        p25 = float(entry["annual_p25"])
        median = float(entry["annual_median"])
        p75 = float(entry["annual_p75"])
        p90 = float(entry["annual_p90"])

        display_divisor = _PERIOD_TO_ANNUAL_FACTOR.get(period, 1.0)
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
            methodology=methodology,
            display_period_min=round(p25 / display_divisor, 2),
            display_period_max=round(p75 / display_divisor, 2),
            display_period_unit=period,
        )

        # Evaluate advertised annual pay (or FTE baseline for hourly / low-hour part-time roles)
        nominal_mid = (
            ((advertised_annual_min + advertised_annual_max) / 2.0)
            if advertised_annual_min is not None and advertised_annual_max is not None
            else ((fte_annual_min + fte_annual_max) / 2.0 if fte_annual_min and fte_annual_max else 0.0)
        )
        nominal_max = advertised_annual_max if advertised_annual_max is not None else (fte_annual_max or 0.0)
        fte_mid = ((fte_annual_min + fte_annual_max) / 2.0) if (fte_annual_min is not None and fte_annual_max is not None) else None

        anomalies: List[str] = []
        low_hours_extreme = (
            stated_hours is not None
            and stated_hours <= 20.0
            and fte_mid is not None
            and fte_mid > p90 * 1.35
        )

        if low_hours_extreme and fte_mid is not None:
            status: SalaryComparisonLabel = "Unusually High"
            anomalies.append(
                f"Short weekly schedule ({stated_hours:.0f} hrs/wk) implies roughly "
                f"{_format_money_short(eff_hourly_max or 0, currency)}/hr (~{_format_money_short(fte_mid, currency)}/yr FTE), "
                f"well above typical pay for {benchmark.role_matched}."
            )
        elif nominal_max < p25 * 0.85:
            status = "Below Typical Range"
            anomalies.append(
                f"Advertised compensation sits below typical market pay "
                f"({_format_money_short(benchmark.display_period_min or p25, currency)}–"
                f"{_format_money_short(benchmark.display_period_max or p75, currency)} / {period})."
            )
        elif nominal_mid <= p75 * 1.15:
            status = "Within Expected Range"
        elif nominal_mid <= p90 * 1.25:
            status = "Above Typical Range"
            if exp_tier == "senior":
                anomalies.append(
                    "Pay sits above typical base salary bands, which can occur for senior roles, "
                    "major hubs, or bonus/equity packages."
                )
        else:
            status = "Unusually High"
            anomalies.append(
                f"Stated pay is considerably higher than typical compensation for {benchmark.role_matched} ({exp_tier})."
            )
            if exp_tier in {"intern", "entry"}:
                anomalies.append(
                    "Entry-level or internship postings advertising very high pay warrant checking "
                    "actual duties and confirming no fees or quotas apply."
                )

        if period == "daily":
            anomalies.append(
                "Daily-rate pay is often short-term contract or target-based; check written payout terms."
            )
        if hours_assumption_note and period == "hourly":
            anomalies.append(hours_assumption_note)

        simple_map: Dict[SalaryComparisonLabel, SimpleSalaryAssessmentLabel] = {
            "Within Expected Range": "Within expected range",
            "Above Typical Range": "Above expected range",
            "Unusually High": "Above expected range",
            "Below Typical Range": "Below expected range",
            "Insufficient Benchmark Data": "Insufficient market data",
        }
        simple_assessment = simple_map[status]

        missing_core = sum(
            1
            for key in (
                "location",
                "working_hours",
                "required_experience",
                "employment_type",
                "industry",
            )
            if key in missing_inputs
        )
        certainty: str = (
            "low"
            if missing_core >= 4
            else ("moderate" if missing_core >= 2 or is_hours_assumed else "high")
        )

        range_text = (
            f"{_format_money_short(benchmark.display_period_min or p25, currency)}–"
            f"{_format_money_short(benchmark.display_period_max or p75, currency)} / {period}"
            if period != "annually"
            else f"{_format_money_short(p25, currency)}–{_format_money_short(p75, currency)} / yr"
        )
        short_explanation = (
            f"For {benchmark.role_matched} ({geography}), typical market compensation is around {range_text}. "
            + (
                "This offer aligns with market expectations."
                if simple_assessment == "Within expected range"
                else (
                    "This offer sits above the typical market range—verify role scope and hours, as high pay alone never proves fraud."
                    if simple_assessment == "Above expected range"
                    else "This offer falls below typical market pay for the stated role and region."
                )
            )
        )
        if missing_core >= 2:
            short_explanation += " Missing context such as location, experience, or hours lowers comparison certainty."

        explanation = (
            f"{short_explanation} Compared '{job.salary}' against {benchmark.role_matched} "
            f"({geography}, P25–P75: {currency} {p25:,.0f}–{p75:,.0f}/yr). "
            "A high salary alone never classifies a posting as fraudulent."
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
            simple_assessment=simple_assessment,
            certainty=certainty,  # type: ignore[arg-type]
            short_explanation=short_explanation,
            warning_signals=anomalies[:3],
            methodology=methodology,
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

