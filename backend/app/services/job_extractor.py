"""Backend job posting extraction and SSRF-safe public URL retrieval."""

import asyncio
import json
import re
from html.parser import HTMLParser
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlparse

import httpx
from pydantic import BaseModel, Field

from app.core.config import Settings
from app.services.salary_reality import _extract_working_hours, _infer_experience_tier, _parse_salary_offer
from app.utils.validators import (
    extract_url_domain,
    sanitize_text,
    validate_application_url,
    validate_email_format,
    verify_url_safety_for_future_fetch,
)

_LOGIN_PROTECTED_HOSTS = (
    "linkedin.com",
    "indeed.com",
    "naukri.com",
    "glassdoor.com",
    "monster.com",
    "wellfound.com",
    "angel.co",
    "foundit.in",
)

_SHORTENER_HOSTS = (
    "bit.ly",
    "tinyurl.com",
    "t.co",
    "goo.gl",
    "ow.ly",
    "rb.gy",
    "shorturl.at",
    "cutt.ly",
)

_TITLE_PREFIX_RE = re.compile(
    r"^(?:job\s*title|position|role|hiring\s*for|opening\s*for)\s*[:\-]\s*(.+)$",
    re.IGNORECASE,
)
_COMPANY_PREFIX_RE = re.compile(
    r"^(?:company(?:\s+name)?|organization|employer)\s*[:\-]\s*(.+)$",
    re.IGNORECASE,
)
_LOCATION_PREFIX_RE = re.compile(
    r"^(?:location|city|work\s*location|office)\s*[:\-]\s*(.+)$",
    re.IGNORECASE,
)
_EXPERIENCE_PREFIX_RE = re.compile(
    r"^(?:experience(?:\s+required)?|req\.?\s*experience|min\.?\s*experience)\s*[:\-]\s*(.+)$",
    re.IGNORECASE,
)
_EDUCATION_PREFIX_RE = re.compile(
    r"^(?:education(?:\s+requirements?)?|qualification)\s*[:\-]\s*(.+)$",
    re.IGNORECASE,
)
_RECRUITER_PREFIX_RE = re.compile(
    r"^(?:recruiter|contact\s*person|hiring\s*manager|hr\s*(?:name|contact))\s*[:\-]\s*(.+)$",
    re.IGNORECASE,
)
_EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
_URL_RE = re.compile(r"https?://[^\s<>\"')\]]+", re.IGNORECASE)
_PHONE_RE = re.compile(r"(?:\+\d{1,3}[\s-]?)?(?:\(?\d{3,5}\)?[\s-]?)\d{3,5}[\s-]?\d{4}")
_SALARY_RE = re.compile(
    r"(?:(?:\$|usd|inr|rs\.?|eur|gbp|₹|€|£)\s*\d[\d,]*(?:\.\d+)?(?:\s*(?:-|to|–)\s*(?:\$|usd|inr|rs\.?|₹|€|£)?\s*\d[\d,]*(?:\.\d+)?)?(?:\s*(?:k|lpa|lakh|lakhs|per\s+(?:hour|hr|day|week|month|year|annum)|/\s*(?:hr|hour|day|wk|week|mo|month|yr|year)))?|\b\d+(?:\.\d+)?\s*(?:[-–]\s*\d+(?:\.\d+)?)?\s*lpa\b)",
    re.IGNORECASE,
)
_EXP_INLINE_RE = re.compile(
    r"\b(?:no\s+experience\s+required|\d+\s*(?:\+|[-–to]+\s*\d+)?\s*(?:years?|yrs?)\s*(?:of\s+experience)?|freshers?\s+welcome)\b",
    re.IGNORECASE,
)
_EDU_INLINE_RE = re.compile(
    r"\b(?:b\.?tech|b\.?e\.?|m\.?tech|bachelor'?s(?:\s+degree)?|master'?s(?:\s+degree)?|bca|mca|mba|b\.?sc|any\s+graduate|12th\s+pass)\b",
    re.IGNORECASE,
)

_SKILL_KEYWORDS = (
    "Python",
    "TypeScript",
    "JavaScript",
    "React",
    "Node.js",
    "FastAPI",
    "Django",
    "Flask",
    "SQL",
    "PostgreSQL",
    "MongoDB",
    "AWS",
    "Docker",
    "Kubernetes",
    "Java",
    "C++",
    "PyTorch",
    "TensorFlow",
    "Machine Learning",
    "Data Analysis",
    "Excel",
    "Power BI",
    "Tableau",
    "Figma",
    "Git",
)


class JobExtractionResponse(BaseModel):
    """Structured inferred posting fields (never asserted as verified facts)."""

    job_title: Optional[str] = None
    company_name: Optional[str] = None
    salary_offered: Optional[str] = None
    salary_period: Optional[str] = None
    location: Optional[str] = None
    work_mode: Optional[str] = None
    employment_type: Optional[str] = None
    recruiter_name: Optional[str] = None
    recruiter_email: Optional[str] = None
    recruiter_phone: Optional[str] = None
    company_website: Optional[str] = None
    job_url: Optional[str] = None
    required_skills: List[str] = Field(default_factory=list)
    experience_required: Optional[str] = None
    education_required: Optional[str] = None
    working_hours_per_week: Optional[float] = None
    selection_process: Optional[str] = None
    application_instructions: Optional[str] = None
    payment_requirements_detected: bool = False
    identity_docs_detected: bool = False
    asked_for_fee_hint: Optional[str] = None
    identity_docs_hint: Optional[str] = None
    communication_channel_hint: Optional[str] = None
    interview_conducted_hint: Optional[str] = None
    guaranteed_employment_hint: Optional[str] = None
    extracted_fields: List[str] = Field(default_factory=list)
    inference_note: str = (
        "Extracted fields are inferred patterns from the job description for review. "
        "Edit any field as needed; inferred values are not independently verified."
    )


class UrlExtractionResponse(BaseModel):
    """Outcome of retrieving and parsing a user-supplied job posting URL."""

    success: bool
    status: str  # "extracted" | "login_protected" | "unsupported_site" | "unreachable" | "blocked_ssrf"
    source_url: str
    message: str
    raw_text: Optional[str] = None
    extracted: Optional[JobExtractionResponse] = None


class _JobHtmlParser(HTMLParser):
    """Lightweight HTML parser extracting visible text, <title>, meta, and JSON-LD."""

    def __init__(self) -> None:
        super().__init__()
        self._skip_depth = 0
        self._in_title = False
        self._in_ld_json = False
        self.title_parts: List[str] = []
        self.text_parts: List[str] = []
        self.ld_json_blocks: List[str] = []
        self._ld_buffer: List[str] = []

    def handle_starttag(self, tag: str, attrs: List[Tuple[str, Optional[str]]]) -> None:
        lower = tag.lower()
        attr_map = {k.lower(): (v or "") for k, v in attrs}
        if lower == "script" and attr_map.get("type", "").lower() == "application/ld+json":
            self._in_ld_json = True
            self._ld_buffer = []
            return
        if lower in {"script", "style", "noscript", "svg"}:
            self._skip_depth += 1
        elif lower == "title":
            self._in_title = True

    def handle_endtag(self, tag: str) -> None:
        lower = tag.lower()
        if lower == "script" and self._in_ld_json:
            self._in_ld_json = False
            self.ld_json_blocks.append("".join(self._ld_buffer))
            return
        if lower in {"script", "style", "noscript", "svg"} and self._skip_depth > 0:
            self._skip_depth -= 1
        elif lower == "title":
            self._in_title = False
        elif lower in {"p", "div", "li", "br", "h1", "h2", "h3", "tr"}:
            self.text_parts.append("\n")

    def handle_data(self, data: str) -> None:
        if self._in_ld_json:
            self._ld_buffer.append(data)
            return
        if self._skip_depth > 0:
            return
        stripped = data.strip()
        if not stripped:
            return
        if self._in_title:
            self.title_parts.append(stripped)
        self.text_parts.append(stripped + " ")


def extract_job_metadata_from_text(
    raw_text: str,
    *,
    source_url: Optional[str] = None,
) -> JobExtractionResponse:
    """Deterministically extract structured fields and screening hints from job text."""
    lines = [line.strip() for line in raw_text.splitlines() if line.strip()]
    extracted_fields: List[str] = []

    job_title: Optional[str] = None
    company_name: Optional[str] = None
    location: Optional[str] = None
    experience_required: Optional[str] = None
    education_required: Optional[str] = None
    recruiter_name: Optional[str] = None

    for line in lines[:12]:
        if not job_title:
            m = _TITLE_PREFIX_RE.match(line)
            if m:
                job_title = sanitize_text(m.group(1), max_length=200)
                continue
        if not company_name:
            m = _COMPANY_PREFIX_RE.match(line)
            if m:
                company_name = sanitize_text(m.group(1), max_length=200)
                continue
        if not location:
            m = _LOCATION_PREFIX_RE.match(line)
            if m:
                location = sanitize_text(m.group(1), max_length=200)
                continue
        if not experience_required:
            m = _EXPERIENCE_PREFIX_RE.match(line)
            if m:
                experience_required = sanitize_text(m.group(1), max_length=150)
                continue
        if not education_required:
            m = _EDUCATION_PREFIX_RE.match(line)
            if m:
                education_required = sanitize_text(m.group(1), max_length=150)
                continue
        if not recruiter_name:
            m = _RECRUITER_PREFIX_RE.match(line)
            if m:
                recruiter_name = sanitize_text(m.group(1), max_length=150)
                continue

    if not job_title and lines:
        first_candidate = sanitize_text(lines[0], max_length=100)
        if first_candidate and len(first_candidate) >= 3 and len(first_candidate.split()) <= 10:
            job_title = first_candidate

    if job_title:
        extracted_fields.append("job_title")
    if company_name:
        extracted_fields.append("company_name")

    # Salary & period inference
    sal_match = _SALARY_RE.search(raw_text)
    salary_offered = sanitize_text(sal_match.group(0), max_length=150) if sal_match else None
    salary_period: Optional[str] = None
    if salary_offered:
        extracted_fields.append("salary_offered")
        parsed_sal = _parse_salary_offer(salary_offered, None, raw_text[:300])
        if parsed_sal and parsed_sal[1]:
            salary_period = parsed_sal[1]
            extracted_fields.append("salary_period")

    # Location / work mode inference
    lower_text = raw_text.lower()
    work_mode: Optional[str] = None
    if re.search(r"\b(?:remote|work\s+from\s+home|wfh)\b", lower_text):
        work_mode = "remote"
        extracted_fields.append("work_mode")
    elif "hybrid" in lower_text:
        work_mode = "hybrid"
        extracted_fields.append("work_mode")
    elif re.search(r"\b(?:on[\s-]*site|in[\s-]*office)\b", lower_text):
        work_mode = "on-site"
        extracted_fields.append("work_mode")

    if not location:
        for city in (
            "Bengaluru, India",
            "Bangalore, India",
            "Hyderabad, India",
            "Mumbai, India",
            "Pune, India",
            "Delhi, India",
            "Chennai, India",
            "San Francisco, CA",
            "New York, NY",
            "Seattle, WA",
            "Austin, TX",
        ):
            if city.split(",")[0].lower() in lower_text:
                location = city
                break
        if not location and work_mode == "remote":
            location = "Remote"
    if location:
        extracted_fields.append("location")

    # Employment type
    employment_type: Optional[str] = None
    if re.search(r"\b(?:intern|internship|trainee)\b", lower_text):
        employment_type = "Internship"
    elif re.search(r"\bpart[\s-]*time\b", lower_text):
        employment_type = "Part-time"
    elif re.search(r"\bcontract(?:or)?\b", lower_text):
        employment_type = "Contract"
    elif re.search(r"\bfull[\s-]*time\b", lower_text):
        employment_type = "Full-time"
    if employment_type:
        extracted_fields.append("employment_type")

    # Recruiter Email & Phone & URL
    recruiter_email: Optional[str] = None
    em = _EMAIL_RE.search(raw_text)
    if em:
        try:
            recruiter_email = validate_email_format(em.group(0))
            if recruiter_email:
                extracted_fields.append("recruiter_email")
        except ValueError:
            recruiter_email = None

    recruiter_phone: Optional[str] = None
    for pm in _PHONE_RE.finditer(raw_text):
        digits = re.sub(r"\D", "", pm.group(0))
        if 10 <= len(digits) <= 13:
            recruiter_phone = sanitize_text(pm.group(0), max_length=40)
            if recruiter_phone:
                extracted_fields.append("recruiter_phone")
            break

    if recruiter_name:
        extracted_fields.append("recruiter_name")

    job_url: Optional[str] = source_url
    company_website: Optional[str] = None
    um = _URL_RE.search(raw_text)
    if um and not job_url:
        cand = um.group(0).rstrip(".,;:")
        try:
            job_url = validate_application_url(cand)
        except ValueError:
            job_url = None
    if job_url:
        extracted_fields.append("job_url")
        dom = extract_url_domain(job_url)
        if dom and dom not in _SHORTENER_HOSTS:
            company_website = f"https://{dom}"

    # Skills
    skills = [
        kw for kw in _SKILL_KEYWORDS if re.search(rf"\b{re.escape(kw.lower())}\b", lower_text)
    ][:12]
    if skills:
        extracted_fields.append("required_skills")

    # Experience & Education
    if not experience_required:
        exp_m = _EXP_INLINE_RE.search(raw_text)
        if exp_m:
            experience_required = sanitize_text(exp_m.group(0), max_length=150)
    if experience_required:
        extracted_fields.append("experience_required")

    if not education_required:
        edu_m = _EDU_INLINE_RE.search(raw_text)
        if edu_m:
            education_required = sanitize_text(edu_m.group(0), max_length=150)
    if education_required:
        extracted_fields.append("education_required")

    # Working hours
    working_hours: Optional[float] = None
    hours_m = re.search(
        r"\b(\d+(?:\.\d+)?)\s*(?:hours?|hrs?)\s*(?:/|\bper\b|\ba\b)\s*(day|week|wk)\b",
        raw_text,
        re.IGNORECASE,
    )
    if hours_m:
        val = float(hours_m.group(1))
        unit = hours_m.group(2).lower()
        weekly = val * 5.0 if unit == "day" else val
        if 1.0 <= weekly <= 120.0:
            working_hours = round(weekly, 1)
            extracted_fields.append("working_hours_per_week")

    # Selection process & application instructions
    selection_process: Optional[str] = None
    interview_hint: Optional[str] = None
    if re.search(r"\b(?:no\s+interview|direct\s+joining|without\s+interview)\b", lower_text):
        selection_process = "States no interview or direct joining."
        interview_hint = "no_interview"
    elif re.search(r"\b(?:technical\s+interview|coding\s+(?:test|assessment)|panel\s+interview|hr\s+interview)\b", lower_text):
        selection_process = "Mentions formal technical / HR screening interviews."
        interview_hint = "yes"

    app_inst: Optional[str] = None
    for line in lines:
        if any(tok in line.lower() for tok in ("apply ", "submit your", "send your resume", "email ", "whatsapp", "telegram")):
            app_inst = sanitize_text(line, max_length=240)
            break

    # Fraud red-flag screening hints (for additional section pre-fill; editable by user)
    payment_detected = bool(
        re.search(
            r"\b(?:registration|security|deposit|training|certification|onboarding|processing)\s+(?:fee|fees|deposit|charge|payment)\b|\bpay\s+(?:₹|rs\.?|\$)?\s*\d+",
            lower_text,
        )
    )
    id_detected = bool(
        re.search(
            r"\b(?:aadhaar|aadhar|pan\s+card|bank\s+passbook|cancelled\s+cheque|bank\s+account\s+details?|otp|ssn)\b",
            lower_text,
        )
    )
    comm_hint: Optional[str] = None
    if "whatsapp" in lower_text:
        comm_hint = "whatsapp"
    elif "telegram" in lower_text:
        comm_hint = "telegram"
    elif recruiter_email:
        comm_hint = "official_portal_email"

    guaranteed_hint = (
        "yes"
        if re.search(r"\b(?:100%\s*(?:job\s+)?guarantee[d]?|guaranteed\s+(?:job|placement|offer))\b", lower_text)
        else None
    )

    return JobExtractionResponse(
        job_title=job_title,
        company_name=company_name,
        salary_offered=salary_offered,
        salary_period=salary_period,
        location=location,
        work_mode=work_mode,
        employment_type=employment_type,
        recruiter_name=recruiter_name,
        recruiter_email=recruiter_email,
        recruiter_phone=recruiter_phone,
        company_website=company_website,
        job_url=job_url,
        required_skills=skills,
        experience_required=experience_required,
        education_required=education_required,
        working_hours_per_week=working_hours,
        selection_process=selection_process,
        application_instructions=app_inst,
        payment_requirements_detected=payment_detected,
        identity_docs_detected=id_detected,
        asked_for_fee_hint="yes" if payment_detected else None,
        identity_docs_hint="yes" if id_detected else None,
        communication_channel_hint=comm_hint,
        interview_conducted_hint=interview_hint,
        guaranteed_employment_hint=guaranteed_hint,
        extracted_fields=extracted_fields,
    )


def _extract_from_json_ld(blocks: List[str]) -> Optional[Dict[str, Any]]:
    for raw in blocks:
        try:
            data = json.loads(raw)
        except Exception:
            continue
        candidates = data if isinstance(data, list) else [data]
        for obj in candidates:
            if not isinstance(obj, dict):
                continue
            graph = obj.get("@graph")
            if isinstance(graph, list):
                candidates.extend(x for x in graph if isinstance(x, dict))
            if str(obj.get("@type", "")).lower() == "jobposting":
                return obj
    return None


async def fetch_and_extract_job_from_url(
    url: str,
    settings: Settings,
) -> UrlExtractionResponse:
    """Safely retrieve a public job URL and extract readable fields, failing honestly if gated."""
    if not settings.ALLOW_URL_FETCH:
        return UrlExtractionResponse(
            success=False,
            status="unsupported_site",
            source_url=url,
            message="Automated URL retrieval is disabled on this server. Switch to 'Paste Job Post' and paste the text directly.",
        )

    parsed = urlparse(url)
    host = (parsed.hostname or "").lower().rstrip(".")

    if any(host == blocked or host.endswith(f".{blocked}") for blocked in _LOGIN_PROTECTED_HOSTS):
        return UrlExtractionResponse(
            success=False,
            status="login_protected",
            source_url=url,
            message=(
                f"'{host}' restricts automated retrieval behind login or bot-protection walls. "
                "Open the link in your browser, copy the posting text, and use 'Paste Job Post'."
            ),
        )

    ssrf_check = await asyncio.to_thread(verify_url_safety_for_future_fetch, url)
    if not ssrf_check.get("safe"):
        return UrlExtractionResponse(
            success=False,
            status="blocked_ssrf",
            source_url=url,
            message=str(
                ssrf_check.get("reason")
                or "URL target is unreachable or points to a restricted network address."
            ),
        )

    try:
        async with httpx.AsyncClient(
            timeout=settings.URL_FETCH_TIMEOUT_SECONDS,
            follow_redirects=True,
            max_redirects=3,
            headers={
                "User-Agent": "Mozilla/5.0 (compatible; JobSentinelAI-Verifier/1.0)",
                "Accept": "text/html,application/xhtml+xml,text/plain",
            },
        ) as client:
            resp = await client.get(url)
    except Exception as exc:
        return UrlExtractionResponse(
            success=False,
            status="unreachable",
            source_url=url,
            message=(
                f"Could not connect to '{host}' ({type(exc).__name__}). "
                "Please copy and paste the job description directly."
            ),
        )

    final_host = (resp.url.host or host).lower()
    final_path = (resp.url.path or "").lower()
    if resp.status_code in {401, 403, 407, 429, 999} or any(
        tok in final_path for tok in ("/login", "/signin", "/auth", "/uas/login")
    ):
        return UrlExtractionResponse(
            success=False,
            status="login_protected",
            source_url=str(resp.url),
            message=(
                f"'{final_host}' returned status {resp.status_code} or redirected to a login gate. "
                "Copy the text from your browser and use 'Paste Job Post'."
            ),
        )

    if resp.status_code >= 400:
        return UrlExtractionResponse(
            success=False,
            status="unreachable",
            source_url=str(resp.url),
            message=f"Target URL returned HTTP {resp.status_code}. Paste the posting text directly instead.",
        )

    content_text = resp.text[:500_000]
    parser = _JobHtmlParser()
    parser.feed(content_text)

    ld_job = _extract_from_json_ld(parser.ld_json_blocks)
    if ld_job:
        ld_title = sanitize_text(str(ld_job.get("title") or ""), max_length=200)
        org = ld_job.get("hiringOrganization")
        ld_company = (
            sanitize_text(str(org.get("name") or ""), max_length=200)
            if isinstance(org, dict)
            else None
        )
        raw_desc_html = str(ld_job.get("description") or "")
        desc_parser = _JobHtmlParser()
        desc_parser.feed(raw_desc_html)
        clean_desc = sanitize_text(
            "".join(desc_parser.text_parts), preserve_newlines=True, max_length=15000
        ) or ""
        composed_parts = [
            f"Job Title: {ld_title}" if ld_title else "",
            f"Company: {ld_company}" if ld_company else "",
            clean_desc,
        ]
        combined_text = "\n".join(p for p in composed_parts if p).strip()
        if len(combined_text) >= 40:
            extracted = extract_job_metadata_from_text(combined_text, source_url=str(resp.url))
            return UrlExtractionResponse(
                success=True,
                status="extracted",
                source_url=str(resp.url),
                message=f"Extracted structured job details from '{final_host}'. Review fields before analysing.",
                raw_text=combined_text,
                extracted=extracted,
            )

    visible_text = sanitize_text("".join(parser.text_parts), preserve_newlines=True, max_length=15000) or ""
    lower_body = visible_text.lower()
    if any(
        gate in lower_body[:800]
        for gate in ("sign in to view", "log in to continue", "enable javascript", "verify you are human")
    ) or len(visible_text) < 80:
        return UrlExtractionResponse(
            success=False,
            status="unsupported_site",
            source_url=str(resp.url),
            message=(
                f"'{final_host}' appears to require login or client-side JavaScript rendering to display the job details. "
                "Switch to 'Paste Job Post' and paste the job text directly."
            ),
        )

    extracted = extract_job_metadata_from_text(visible_text, source_url=str(resp.url))
    if not extracted.job_title and parser.title_parts:
        extracted.job_title = sanitize_text(parser.title_parts[0], max_length=160)
        if extracted.job_title and "job_title" not in extracted.extracted_fields:
            extracted.extracted_fields.append("job_title")

    return UrlExtractionResponse(
        success=True,
        status="extracted",
        source_url=str(resp.url),
        message=f"Retrieved public text from '{final_host}'. Review extracted fields before analysing.",
        raw_text=visible_text,
        extracted=extracted,
    )

