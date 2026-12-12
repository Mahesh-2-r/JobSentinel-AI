"""Heuristic recruitment fraud risk analyzer.

Clearly distinguishes detected pattern-based warning signs from independently
verified facts (no external company registry lookups or URL crawling are performed).
"""

import re
from dataclasses import dataclass
from typing import List, Optional, Pattern, Tuple

from app.schemas.analysis import RiskSeverity, SuspiciousIndicator
from app.schemas.job import JobAnalysisRequest
from app.utils.validators import extract_email_domain, extract_url_domain

_FREE_EMAIL_DOMAINS = {
    "gmail.com",
    "googlemail.com",
    "yahoo.com",
    "yahoo.co.in",
    "ymail.com",
    "hotmail.com",
    "outlook.com",
    "live.com",
    "msn.com",
    "icloud.com",
    "aol.com",
    "protonmail.com",
    "proton.me",
    "rediffmail.com",
    "mail.com",
    "zoho.com",
    "gmx.com",
}

_DISPOSABLE_EMAIL_DOMAINS = {
    "mailinator.com",
    "guerrillamail.com",
    "tempmail.com",
    "10minutemail.com",
    "yopmail.com",
    "trashmail.com",
    "sharklasers.com",
}

_GENERIC_COMPANY_NAMES = {
    "confidential",
    "n/a",
    "na",
    "none",
    "unknown",
    "tbd",
    "hiring",
    "hiring team",
    "hr",
    "recruitment",
    "self",
    "freelance",
    "private",
    "anonymous",
}

_URL_SHORTENER_DOMAINS = {
    "bit.ly",
    "tinyurl.com",
    "t.co",
    "goo.gl",
    "ow.ly",
    "is.gd",
    "buff.ly",
    "rb.gy",
    "shorturl.at",
    "cutt.ly",
}

_COMMON_CORP_STOPWORDS = {
    "inc",
    "llc",
    "ltd",
    "limited",
    "corp",
    "corporation",
    "pvt",
    "private",
    "co",
    "company",
    "technologies",
    "technology",
    "tech",
    "solutions",
    "systems",
    "services",
    "group",
    "global",
    "india",
    "labs",
    "studio",
}

_ATS_EMAIL_DOMAINS = {
    "greenhouse.io",
    "lever.co",
    "workday.com",
    "myworkdayjobs.com",
    "ashbyhq.com",
    "smartrecruiters.com",
    "icims.com",
    "bamboohr.com",
    "jobvite.com",
}


@dataclass(frozen=True)
class _PatternRule:
    code: str
    category: str
    severity: RiskSeverity
    title: str
    description: str
    score_impact: float
    pattern: Pattern[str]


_TEXT_RULES: Tuple[_PatternRule, ...] = (
    _PatternRule(
        code="REGISTRATION_FEE_MENTION",
        category="registration_fee",
        severity=RiskSeverity.HIGH,
        title="Registration or application fee requested",
        description=(
            "Legitimate employers and internship providers do not charge candidates "
            "registration, processing, training, or onboarding fees to apply or join."
        ),
        score_impact=55.0,
        pattern=re.compile(
            r"\b(?:registration|application|processing|onboarding|training|certification|"
            r"verification|id\s*card|kit|joining)\s+(?:fee|fees|charge|charges|payment)\b"
            r"|\bpay\s+(?:a\s+)?(?:small\s+)?fee\s+to\s+(?:apply|register|join|confirm)\b",
            re.IGNORECASE,
        ),
    ),
    _PatternRule(
        code="SECURITY_DEPOSIT_MENTION",
        category="security_deposit",
        severity=RiskSeverity.HIGH,
        title="Security or equipment deposit requested",
        description=(
            "Requests for a refundable security deposit, caution deposit, or laptop "
            "deposit prior to employment are a strong hallmark of recruitment scams."
        ),
        score_impact=55.0,
        pattern=re.compile(
            r"\b(?:security|refundable|caution|equipment|laptop|asset)\s+deposit\b"
            r"|\bdeposit\s+(?:money|amount|fee)\s+(?:before|prior|for)\b",
            re.IGNORECASE,
        ),
    ),
    _PatternRule(
        code="UPFRONT_PAYMENT_REQUEST",
        category="upfront_payment",
        severity=RiskSeverity.HIGH,
        title="Upfront payment or suspicious transfer method mentioned",
        description=(
            "Demanding upfront payments, wire transfers, gift cards, cryptocurrency, "
            "or purchasing equipment from a designated vendor is a common advance-fee scam."
        ),
        score_impact=55.0,
        pattern=re.compile(
            r"\b(?:upfront\s+(?:payment|fee)|pay\s+in\s+advance|send\s+money|wire\s+transfer|"
            r"western\s+union|moneygram|gift\s*card|google\s+play\s+card|itunes\s+card|"
            r"pay\s+(?:via|through)\s+(?:upi|crypto|bitcoin|usdt)|"
            r"buy\s+(?:your\s+)?(?:laptop|equipment|software)\s+from\s+our\s+(?:approved\s+)?vendor)\b",
            re.IGNORECASE,
        ),
    ),
    _PatternRule(
        code="UNUSUAL_MESSAGING_CHANNEL",
        category="unusual_application_channel",
        severity=RiskSeverity.MEDIUM,
        title="Off-platform messaging channel requested for hiring",
        description=(
            "Conducting interviews or onboarding solely over WhatsApp, Telegram, or Signal "
            "instead of an official corporate portal is frequently used to evade oversight."
        ),
        score_impact=18.0,
        pattern=re.compile(
            r"\b(?:contact|message|dm|apply|interview|ping|chat|connect|send|submit|share|"
            r"reach\s+out|reply)\b[^.\n]{0,80}\b(?:on|via|through|at)\s+"
            r"(?:whatsapp|telegram|signal|hangouts)\b"
            r"|\b(?:whatsapp|telegram)\s*(?:me|us|number|id|only|group|channel)\b",
            re.IGNORECASE,
        ),
    ),
    _PatternRule(
        code="SENSITIVE_PII_UPFRONT",
        category="unusual_application_requirements",
        severity=RiskSeverity.HIGH,
        title="Sensitive identity or banking information requested early",
        description=(
            "Asking for bank account credentials, OTPs, credit card details, SSN, "
            "Aadhaar, PAN, or passport copies at the application stage poses identity-theft risk."
        ),
        score_impact=30.0,
        pattern=re.compile(
            r"\b(?:share|send|submit|provide|enter)\s+(?:your\s+)?(?:bank\s+account|"
            r"routing\s+number|credit\s+card|debit\s+card|cvv|otp|pin|"
            r"aadhaar|aadhar|pan\s+card|ssn|social\s+security\s+number|passport\s+copy)\b",
            re.IGNORECASE,
        ),
    ),
    _PatternRule(
        code="SUSPICIOUS_RECRUITMENT_LANGUAGE",
        category="suspicious_language",
        severity=RiskSeverity.MEDIUM,
        title="High-pressure or implausible recruitment phrasing",
        description=(
            "Claims such as guaranteed placement, zero interview, or extreme urgency "
            "are common social-engineering tactics in fraudulent job listings."
        ),
        score_impact=18.0,
        pattern=re.compile(
            r"\b(?:no\s+interview\s+(?:required|needed)|selected\s+without\s+interview|"
            r"direct\s+(?:selection|joining)\s+without\s+interview|"
            r"100%\s*(?:job\s+)?guarantee[d]?|guaranteed\s+(?:job|placement|offer)|"
            r"urgent\s+hiring\s+immediate\s+joining|limited\s+(?:slots|seats)\s+act\s+fast|"
            r"kindly\s+revert\s+urgently)\b",
            re.IGNORECASE,
        ),
    ),
    _PatternRule(
        code="UNREALISTIC_WFH_PROMISE",
        category="unrealistic_wfh_promise",
        severity=RiskSeverity.MEDIUM,
        title="Unrealistic work-from-home or easy-money claim",
        description=(
            "Promises of effortless daily income from a smartphone or simple copy-paste/typing "
            "tasks with minimal hours are strongly correlated with task and fee scams."
        ),
        score_impact=22.0,
        pattern=re.compile(
            r"\b(?:work\s+from\s+(?:home|phone|mobile)\s+(?:and\s+)?earn\s+(?:daily|weekly)|"
            r"earn\s+(?:daily|weekly)\s+from\s+(?:home|phone)|"
            r"(?:easy|simple)\s+(?:typing|copy[\s-]+paste|form\s+filling|data\s+entry)\s+(?:job|work)|"
            r"(?:just|only)\s+1[\s-]*2\s+hours?\s+(?:a|per)\s+day)\b",
            re.IGNORECASE,
        ),
    ),
)

_HIGH_PAY_AMOUNT_RE = re.compile(
    r"(?:\$|usd\s*|₹|inr\s*|rs\.?\s*)(\d[\d,]*(?:\.\d+)?)\s*"
    r"(?:/|\s+per\s+|\s+a\s+)(day|daily|hr|hour|week|wk|weekly|month|mo|monthly)\b",
    re.IGNORECASE,
)


@dataclass
class RiskAssessmentResult:
    """Output of heuristic fraud risk evaluation."""

    risk_score: int
    indicators: List[SuspiciousIndicator]


class RiskService:
    """Evaluates job postings for recruitment fraud warning signs."""

    def analyze(self, job: JobAnalysisRequest) -> RiskAssessmentResult:
        """Detect suspicious patterns across posting metadata and description text."""
        indicators: List[SuspiciousIndicator] = []

        combined_text = "\n".join(
            part
            for part in (
                job.job_title,
                job.salary or "",
                job.experience_required or "",
                job.job_description,
            )
            if part
        )

        # 1. Text-based fraud pattern checks
        for rule in _TEXT_RULES:
            match = rule.pattern.search(combined_text)
            if match:
                indicators.append(
                    SuspiciousIndicator(
                        code=rule.code,
                        category=rule.category,
                        severity=rule.severity,
                        title=rule.title,
                        description=rule.description,
                        evidence=match.group(0).strip(),
                        is_verified_fact=False,
                        score_impact=rule.score_impact,
                    )
                )

        # 2. Missing or obscured company information (caution only, never proof of fraud)
        company_clean = (job.company_name or "").strip()
        if not company_clean or company_clean.lower() in _GENERIC_COMPANY_NAMES:
            indicators.append(
                SuspiciousIndicator(
                    code="MISSING_COMPANY_INFO",
                    category="missing_company_info",
                    severity=RiskSeverity.LOW,
                    title="Missing or generic company name",
                    description=(
                        "The posting omits a verifiable employer name or uses a generic placeholder. "
                        "Missing information alone is not proof of fraud, but lowers verifiability."
                    ),
                    evidence=company_clean or "company_name not provided",
                    is_verified_fact=False,
                    score_impact=0.0,
                )
            )

        # 3. Recruiter email pattern checks
        self._evaluate_recruiter_email(job, indicators)

        # 4. Unrealistic salary promises
        self._evaluate_salary_claims(job, combined_text, indicators)

        # 5. Application URL anomalies (offline structural inspection only)
        self._evaluate_application_url(job, indicators)

        # 5b. Applicant-provided additional recruitment answers (structured checks)
        self._evaluate_structured_answers(job, indicators)

        # 6. Informational low-transparency signal (does not add risk score)
        if not company_clean and not job.recruiter_email and not job.application_url:
            indicators.append(
                SuspiciousIndicator(
                    code="LOW_VERIFIABILITY_METADATA",
                    category="missing_company_info",
                    severity=RiskSeverity.LOW,
                    title="Minimal verifiable contact or organization metadata",
                    description=(
                        "Company name, official recruiter email, and application URL are all "
                        "absent, reducing transparency for independent verification."
                    ),
                    evidence="company_name, recruiter_email, and application_url all omitted",
                    is_verified_fact=False,
                    score_impact=0.0,
                )
            )

        bounded_score = self._aggregate_clustered_score(indicators)
        return RiskAssessmentResult(risk_score=bounded_score, indicators=indicators)

    @staticmethod
    def _aggregate_clustered_score(indicators: List[SuspiciousIndicator]) -> int:
        """Aggregate heuristic risk across distinct signal clusters without double-counting."""
        clusters: dict[str, List[float]] = {}
        for ind in indicators:
            if ind.score_impact <= 0:
                continue
            code = ind.code
            if code in {
                "REGISTRATION_FEE_MENTION",
                "SECURITY_DEPOSIT_MENTION",
                "UPFRONT_PAYMENT_REQUEST",
                "APPLICANT_REPORTED_FEE",
            }:
                cluster = "financial_fraud"
            elif code in {"SENSITIVE_PII_UPFRONT", "APPLICANT_REPORTED_ID_DOCS"}:
                cluster = "identity_theft"
            elif code in {"SUSPICIOUS_RECRUITMENT_LANGUAGE", "APPLICANT_REPORTED_BYPASSED_SELECTION"}:
                cluster = "selection_process"
            elif code in {
                "UNUSUAL_MESSAGING_CHANNEL",
                "APPLICANT_REPORTED_MESSAGING_CHANNEL",
                "INSECURE_HTTP_APPLICATION_URL",
                "SHORTENED_APPLICATION_URL",
            }:
                cluster = "communication_and_links"
            elif code in {"UNREALISTIC_SALARY_PROMISE", "UNREALISTIC_WFH_PROMISE"}:
                cluster = "salary_claims"
            elif code in {
                "DISPOSABLE_RECRUITER_EMAIL",
                "FREEMAIL_RECRUITER_EMAIL",
                "EMAIL_COMPANY_DOMAIN_MISMATCH",
            }:
                cluster = "recruiter_email"
            else:
                cluster = f"other:{ind.category}"
            clusters.setdefault(cluster, []).append(float(ind.score_impact))

        total = 0.0
        for impacts in clusters.values():
            ordered = sorted(impacts, reverse=True)
            primary = ordered[0]
            secondary_total = sum(ordered[1:])
            total += primary + min(12.0, secondary_total * 0.25)
        return int(min(100, round(total)))

    @staticmethod
    def _evaluate_structured_answers(
        job: JobAnalysisRequest, indicators: List[SuspiciousIndicator]
    ) -> None:
        existing_codes = {ind.code for ind in indicators}
        fee_val = (job.asked_for_fee or "").strip().lower()
        if fee_val == "yes" and not (
            existing_codes
            & {
                "REGISTRATION_FEE_MENTION",
                "SECURITY_DEPOSIT_MENTION",
                "UPFRONT_PAYMENT_REQUEST",
            }
        ):
            indicators.append(
                SuspiciousIndicator(
                    code="APPLICANT_REPORTED_FEE",
                    category="upfront_payment",
                    severity=RiskSeverity.HIGH,
                    title="Applicant indicated an upfront fee or deposit request",
                    description=(
                        "Applicant reported being asked for a registration fee, training charge, or deposit. "
                        "Legitimate employers cover hiring expenses themselves."
                    ),
                    evidence="asked_for_fee=yes",
                    is_verified_fact=False,
                    score_impact=42.0,
                )
            )

        id_val = (job.identity_docs_requested or "").strip().lower()
        if id_val == "yes" and "SENSITIVE_PII_UPFRONT" not in existing_codes:
            indicators.append(
                SuspiciousIndicator(
                    code="APPLICANT_REPORTED_ID_DOCS",
                    category="unusual_application_requirements",
                    severity=RiskSeverity.HIGH,
                    title="Premature identity or bank documents reported",
                    description=(
                        "Applicant reported premature requests for sensitive identity or banking details prior to verification."
                    ),
                    evidence="identity_docs_requested=yes",
                    is_verified_fact=False,
                    score_impact=28.0,
                )
            )

        channel_val = (job.communication_channel or "").strip().lower()
        if (
            channel_val in {"whatsapp", "telegram", "signal", "whatsapp_telegram"}
            and "UNUSUAL_MESSAGING_CHANNEL" not in existing_codes
        ):
            indicators.append(
                SuspiciousIndicator(
                    code="APPLICANT_REPORTED_MESSAGING_CHANNEL",
                    category="unusual_application_channel",
                    severity=RiskSeverity.MEDIUM,
                    title="Informal messaging channel reported for recruiting",
                    description=(
                        "Recruitment handled primarily on messaging apps instead of verified employer portals "
                        "reduces auditability."
                    ),
                    evidence=f"communication_channel={channel_val}",
                    is_verified_fact=False,
                    score_impact=16.0,
                )
            )

        interview_val = (job.interview_conducted or "").strip().lower()
        guaranteed_val = (job.guaranteed_employment or "").strip().lower()
        if (
            interview_val == "no_interview" or guaranteed_val == "yes"
        ) and "SUSPICIOUS_RECRUITMENT_LANGUAGE" not in existing_codes:
            evidence_parts = []
            if interview_val == "no_interview":
                evidence_parts.append("interview_conducted=no_interview")
            if guaranteed_val == "yes":
                evidence_parts.append("guaranteed_employment=yes")
            indicators.append(
                SuspiciousIndicator(
                    code="APPLICANT_REPORTED_BYPASSED_SELECTION",
                    category="suspicious_language",
                    severity=RiskSeverity.MEDIUM,
                    title="Selection process bypassed or guaranteed offer claimed",
                    description=(
                        "Bypassing standard screening interviews or promising guaranteed placement is a common recruitment scam signal."
                    ),
                    evidence=", ".join(evidence_parts),
                    is_verified_fact=False,
                    score_impact=18.0,
                )
            )

    @staticmethod
    def _evaluate_recruiter_email(
        job: JobAnalysisRequest, indicators: List[SuspiciousIndicator]
    ) -> None:
        if not job.recruiter_email:
            return
        domain = extract_email_domain(job.recruiter_email)
        if not domain:
            return

        if domain in _DISPOSABLE_EMAIL_DOMAINS:
            indicators.append(
                SuspiciousIndicator(
                    code="DISPOSABLE_RECRUITER_EMAIL",
                    category="recruiter_email",
                    severity=RiskSeverity.HIGH,
                    title="Disposable email domain used by recruiter",
                    description=(
                        "The recruiter email uses a temporary/disposable email provider, "
                        "which is incompatible with legitimate corporate hiring."
                    ),
                    evidence=job.recruiter_email,
                    is_verified_fact=False,
                    score_impact=32.0,
                )
            )
            return

        if domain in _FREE_EMAIL_DOMAINS:
            indicators.append(
                SuspiciousIndicator(
                    code="FREEMAIL_RECRUITER_EMAIL",
                    category="recruiter_email",
                    severity=RiskSeverity.LOW,
                    title="Personal webmail domain used for recruiting",
                    description=(
                        "Recruiting from a free personal email address does not prove fraud, "
                        "though corporate domain ownership remains unverified."
                    ),
                    evidence=job.recruiter_email,
                    is_verified_fact=False,
                    score_impact=8.0,
                )
            )
            return

        # Domain mismatch heuristic when company name is supplied and domain isn't a known ATS
        if job.company_name and domain not in _ATS_EMAIL_DOMAINS:
            company_tokens = [
                tok
                for tok in re.findall(r"[a-z0-9]+", job.company_name.lower())
                if len(tok) >= 3 and tok not in _COMMON_CORP_STOPWORDS
            ]
            domain_label = domain.split(".")[0]
            if company_tokens and not any(
                tok in domain_label or domain_label in tok for tok in company_tokens
            ):
                indicators.append(
                    SuspiciousIndicator(
                        code="EMAIL_COMPANY_DOMAIN_MISMATCH",
                        category="recruiter_email",
                        severity=RiskSeverity.LOW,
                        title="Recruiter email domain does not visibly match company name",
                        description=(
                            "The email domain differs from the stated company name. This can "
                            "happen with staffing agencies or subsidiaries, so verify independently."
                        ),
                        evidence=f"{job.recruiter_email} vs {job.company_name}",
                        is_verified_fact=False,
                        score_impact=8.0,
                    )
                )

    @staticmethod
    def _evaluate_salary_claims(
        job: JobAnalysisRequest,
        combined_text: str,
        indicators: List[SuspiciousIndicator],
    ) -> None:
        salary_source = f"{job.salary or ''} {combined_text}"
        lower_context = salary_source.lower()

        if re.search(
            r"\b(?:unlimited\s+earning|earn\s+lakhs\s+(?:weekly|daily)|"
            r"get\s+rich|passive\s+income\s+guaranteed)\b",
            lower_context,
        ):
            indicators.append(
                SuspiciousIndicator(
                    code="UNREALISTIC_SALARY_PROMISE",
                    category="salary_anomaly",
                    severity=RiskSeverity.HIGH,
                    title="Exaggerated or implausible income claims",
                    description=(
                        "Promises of unlimited or guaranteed high earnings are characteristic "
                        "of fraudulent task, MLM, or advance-fee recruitment schemes."
                    ),
                    evidence=job.salary or "Exaggerated income wording in description",
                    is_verified_fact=False,
                    score_impact=26.0,
                )
            )
            return

        for match in _HIGH_PAY_AMOUNT_RE.finditer(salary_source):
            amount_str = match.group(1).replace(",", "")
            unit = match.group(2).lower()
            try:
                amount = float(amount_str)
            except ValueError:
                continue

            snippet = match.group(0)
            is_inr = any(tok in snippet.lower() for tok in ("₹", "inr", "rs"))

            suspicious_rate = False
            if is_inr:
                if unit in {"hr", "hour"} and amount >= 5000:
                    suspicious_rate = True
                elif unit in {"day", "daily"} and amount >= 15000:
                    suspicious_rate = True
                elif unit in {"week", "wk", "weekly"} and amount >= 60000:
                    suspicious_rate = True
            else:
                if unit in {"hr", "hour"} and amount >= 200:
                    suspicious_rate = True
                elif unit in {"day", "daily"} and amount >= 800:
                    suspicious_rate = True
                elif unit in {"week", "wk", "weekly"} and amount >= 3500:
                    suspicious_rate = True

            is_entry_or_intern = bool(
                re.search(
                    r"\b(?:intern|internship|fresher|entry[\s-]*level|no\s+experience|0\s*years)\b",
                    f"{job.job_title} {job.employment_type or ''} {job.experience_required or ''} {combined_text}",
                    re.IGNORECASE,
                )
            )
            if suspicious_rate or (
                is_entry_or_intern
                and not is_inr
                and unit in {"week", "wk", "weekly"}
                and amount >= 2000
            ):
                indicators.append(
                    SuspiciousIndicator(
                        code="UNREALISTIC_SALARY_PROMISE",
                        category="salary_anomaly",
                        severity=RiskSeverity.MEDIUM,
                        title="Unusually high compensation promised for role profile",
                        description=(
                            "The stated pay rate appears disproportionately high relative to "
                            "typical market ranges or entry-level/internship requirements."
                        ),
                        evidence=snippet.strip(),
                        is_verified_fact=False,
                        score_impact=22.0,
                    )
                )
                break

    @staticmethod
    def _evaluate_application_url(
        job: JobAnalysisRequest, indicators: List[SuspiciousIndicator]
    ) -> None:
        if not job.application_url:
            return
        domain = extract_url_domain(job.application_url)
        if not domain:
            return

        if job.application_url.lower().startswith("http://"):
            indicators.append(
                SuspiciousIndicator(
                    code="INSECURE_HTTP_APPLICATION_URL",
                    category="unusual_application_requirements",
                    severity=RiskSeverity.MEDIUM,
                    title="Application link does not use HTTPS encryption",
                    description=(
                        "Submitting resumes or personal contact information over unencrypted "
                        "HTTP exposes applicant data to interception."
                    ),
                    evidence=job.application_url,
                    is_verified_fact=False,
                    score_impact=14.0,
                )
            )

        if domain in _URL_SHORTENER_DOMAINS:
            indicators.append(
                SuspiciousIndicator(
                    code="SHORTENED_APPLICATION_URL",
                    category="unusual_application_channel",
                    severity=RiskSeverity.MEDIUM,
                    title="Shortened URL hides final application destination",
                    description=(
                        "URL shorteners obscure the actual destination domain, making it harder "
                        "to verify whether the form belongs to the stated employer."
                    ),
                    evidence=job.application_url,
                    is_verified_fact=False,
                    score_impact=16.0,
                )
            )

