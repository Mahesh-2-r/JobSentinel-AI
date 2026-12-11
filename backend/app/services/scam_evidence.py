"""Module 3 & Section E: Categorized Scam Evidence Breakdown and Recommended Action builder."""

import re
from typing import List, Set

from app.schemas.analysis import (
    EvidenceItem,
    EvidenceSeverity,
    RecommendedActionPlan,
    RecruitmentTrustGraphResult,
    RiskLevel,
    SalaryRealityResult,
    ScamEvidenceBreakdownResult,
    SuspiciousIndicator,
)
from app.schemas.job import JobAnalysisRequest
from app.services.risk_service import (
    _DISPOSABLE_EMAIL_DOMAINS,
    _FREE_EMAIL_DOMAINS,
    _GENERIC_COMPANY_NAMES,
)
from app.utils.validators import extract_email_domain

_PAY_TO_INTERN_RE = re.compile(
    r"\b(?:pay\s+to\s+intern|paid\s+(?:internship|training)\s+(?:certificate|certification|program|fee)|"
    r"internship\s+(?:registration|certification|training|enrollment)\s+fee|"
    r"pay\s+(?:₹|rs\.?|\$)?\s*\d[\d,]*\s*(?:for|to\s+get)\s+(?:internship|certificate|training))\b",
    re.IGNORECASE,
)

_INTERVIEW_FEE_RE = re.compile(
    r"\b(?:interview|assessment|slot\s+booking|shortlisting)\s+(?:fee|charges?)\b",
    re.IGNORECASE,
)

_INSTANT_OFFER_RE = re.compile(
    r"\b(?:instant\s+offer\s+letter|offer\s+letter\s+issued\s+(?:today|immediately)|"
    r"direct\s+(?:joining|offer)\s+without\s+interview|no\s+interview\s+(?:required|needed)|"
    r"100%\s*(?:job\s+)?guarantee[d]?|guaranteed\s+(?:job|placement|offer))\b",
    re.IGNORECASE,
)

_PASSBOOK_RE = re.compile(
    r"\b(?:bank\s+passbook|cancelled\s+cheque|cheque\s+copy|pan\s+card|aadhaar|aadhar|"
    r"otp|pin|cvv|routing\s+number|ssn|passport\s+copy|bank\s+account\s+details?)\b",
    re.IGNORECASE,
)

_MAP_LEGACY_CATEGORY = {
    "registration_fee": "Financial Recruitment Fraud",
    "security_deposit": "Financial Recruitment Fraud",
    "upfront_payment": "Financial Recruitment Fraud",
    "unusual_application_requirements": "Identity Theft",
    "unusual_application_channel": "Communication Manipulation",
    "suspicious_language": "Fake Recruitment",
    "unrealistic_wfh_promise": "Salary Deception",
    "salary_anomaly": "Salary Deception",
    "recruiter_email": "Recruiter Impersonation",
    "missing_company_info": "Recruiter Impersonation",
}


class ScamEvidenceService:
    """Produces explainable, categorized recruitment scam evidence across 7 fraud taxonomies."""

    def analyze(
        self,
        *,
        job: JobAnalysisRequest,
        indicators: List[SuspiciousIndicator],
        salary_reality: SalaryRealityResult,
        trust_graph: RecruitmentTrustGraphResult,
    ) -> ScamEvidenceBreakdownResult:
        items: List[EvidenceItem] = []
        seen_ids: Set[str] = set()

        def _add(item: EvidenceItem) -> None:
            if item.id not in seen_ids:
                seen_ids.add(item.id)
                items.append(item)

        combined_text = f"{job.job_title}\n{job.salary or ''}\n{job.job_description}"
        is_internship = bool(
            re.search(r"\b(?:intern|internship|trainee)\b", f"{job.job_title} {job.employment_type or ''}", re.IGNORECASE)
        )

        # 1. Applicant explicitly declared fee demand via field or context marker
        if (
            "applicant reported: recruiter asked to pay an upfront fee" in job.job_description.lower()
            or (job.asked_for_fee or "").strip().lower() == "yes"
        ):
            _add(
                EvidenceItem(
                    id="EV_APPLICANT_FEE_REPORT",
                    category="Financial Recruitment Fraud",
                    title="Applicant reported an upfront fee or deposit request",
                    matched_phrase="askedForFee = yes",
                    source_field="asked_for_fee",
                    explanation=(
                        "Applicant indicated the recruiter asked for an upfront payment or deposit. "
                        "Legitimate employers never require fees to apply, interview, or join."
                    ),
                    severity="Critical",
                    detection_source="applicant_declaration",
                    evidence_confidence="High",
                    verification_status="unverified",
                    signal_type="direct_evidence",
                    recommended_action="Do not transfer money, UPI payments, or gift cards; cease payment discussions.",
                )
            )

        # 2. Dedicated Fake Internship checks (Pay-to-intern, training/certification fee in internship)
        pay_intern_match = _PAY_TO_INTERN_RE.search(combined_text)
        if pay_intern_match or (
            is_internship
            and any(ind.code in {"REGISTRATION_FEE_MENTION", "SECURITY_DEPOSIT_MENTION", "UPFRONT_PAYMENT_REQUEST"} for ind in indicators)
        ):
            phrase = pay_intern_match.group(0) if pay_intern_match else (
                next(
                    (
                        ind.evidence
                        for ind in indicators
                        if ind.code in {"REGISTRATION_FEE_MENTION", "SECURITY_DEPOSIT_MENTION", "UPFRONT_PAYMENT_REQUEST"} and ind.evidence
                    ),
                    "Internship mentioning fee or training charge",
                )
            )
            _add(
                EvidenceItem(
                    id="EV_FAKE_INTERNSHIP_FEE",
                    category="Fake Internship",
                    title="Pay-to-intern or paid certification/training demand detected",
                    matched_phrase=phrase,
                    source_field="job_description",
                    explanation=(
                        "Internships requiring candidates to pay for training, certificates, portals, "
                        "or onboarding kits reverse genuine employment incentives and are a frequent student scam."
                    ),
                    severity="Critical",
                    detection_source="pattern_matcher",
                    evidence_confidence="High",
                    verification_status="unverified",
                    signal_type="direct_evidence",
                    recommended_action="Avoid unpaid internships that charge upfront training or certification fees.",
                )
            )

        # 3. Direct Interview Fee / Passbook / Instant Offer checks
        interview_fee_match = _INTERVIEW_FEE_RE.search(combined_text)
        if interview_fee_match:
            _add(
                EvidenceItem(
                    id="EV_INTERVIEW_FEE",
                    category="Financial Recruitment Fraud",
                    title="Interview or assessment slot booking fee requested",
                    matched_phrase=interview_fee_match.group(0),
                    source_field="job_description",
                    explanation="Legitimate employers absorb interview and technical assessment costs themselves.",
                    severity="Critical",
                    detection_source="pattern_matcher",
                    evidence_confidence="High",
                    verification_status="unverified",
                    signal_type="direct_evidence",
                    recommended_action="Refuse any interview or slot-booking payment.",
                )
            )

        passbook_match = _PASSBOOK_RE.search(combined_text)
        if passbook_match:
            _add(
                EvidenceItem(
                    id="EV_PREMATURE_IDENTITY_DOC",
                    category="Identity Theft",
                    title="Sensitive government ID or banking document mentioned early",
                    matched_phrase=passbook_match.group(0),
                    source_field="job_description",
                    explanation=(
                        "Requests for Aadhaar, PAN, bank passbook/cheque, SSN, or OTPs prior to verified "
                        "official onboarding create serious identity theft and financial fraud exposure."
                    ),
                    severity="High",
                    detection_source="pattern_matcher",
                    evidence_confidence="High",
                    verification_status="unverified",
                    signal_type="direct_evidence",
                    recommended_action="Do not share ID documents, passbook photos, OTPs, or banking credentials prior to verified employment.",
                )
            )

        instant_match = _INSTANT_OFFER_RE.search(combined_text)
        if instant_match:
            _add(
                EvidenceItem(
                    id="EV_INSTANT_OFFER",
                    category="Fake Recruitment",
                    title="Zero-interview or instant guaranteed offer claim",
                    matched_phrase=instant_match.group(0),
                    source_field="job_description",
                    explanation=(
                        "Legitimate hiring involves candidate screening and interviews; bypassing selection "
                        "while offering guaranteed placement is characteristic of recruitment fraud."
                    ),
                    severity="High",
                    detection_source="pattern_matcher",
                    evidence_confidence="High",
                    verification_status="unverified",
                    signal_type="suspicious_indicator",
                    recommended_action="Verify whether a real multi-step screening process and official employer portal exist.",
                )
            )

        # 3b. Additional explicit recruitment questionnaire flags
        indicator_codes = {ind.code for ind in indicators}
        if (job.identity_docs_requested or "").strip().lower() == "yes" and "EV_PREMATURE_IDENTITY_DOC" not in seen_ids and "SENSITIVE_PII_UPFRONT" not in indicator_codes:
            _add(
                EvidenceItem(
                    id="EV_APPLICANT_ID_DOC_REPORT",
                    category="Identity Theft",
                    title="Applicant reported premature identity or banking document request",
                    matched_phrase="identityDocsRequested = yes",
                    source_field="identity_docs_requested",
                    explanation="Applicant noted requests for sensitive identity documents or banking details before verified hiring.",
                    severity="High",
                    detection_source="applicant_declaration",
                    evidence_confidence="High",
                    verification_status="unverified",
                    signal_type="direct_evidence",
                    recommended_action="Withhold Aadhaar, PAN, passport, passbook, or OTP details until formal HR onboarding.",
                )
            )

        comm_val = (job.communication_channel or "").strip().lower()
        if comm_val in {"whatsapp", "telegram", "signal", "whatsapp_telegram"} and "UNUSUAL_MESSAGING_CHANNEL" not in indicator_codes:
            _add(
                EvidenceItem(
                    id="EV_APPLICANT_CHANNEL_REPORT",
                    category="Communication Manipulation",
                    title="Recruiting routed through informal messaging app",
                    matched_phrase=f"communicationChannel = {comm_val}",
                    source_field="communication_channel",
                    explanation="Using chat apps instead of an official corporate email or ATS reduces accountability and auditability.",
                    severity="Medium",
                    detection_source="applicant_declaration",
                    evidence_confidence="Medium",
                    verification_status="unverified",
                    signal_type="suspicious_indicator",
                    recommended_action="Request written follow-up from an official corporate email domain.",
                )
            )

        if (job.interview_conducted or "").strip().lower() == "no_interview" and "EV_INSTANT_OFFER" not in seen_ids:
            _add(
                EvidenceItem(
                    id="EV_APPLICANT_NO_INTERVIEW_REPORT",
                    category="Fake Recruitment",
                    title="No screening interview conducted prior to offer/onboarding",
                    matched_phrase="interviewConducted = no_interview",
                    source_field="interview_conducted",
                    explanation="Direct selection without role-appropriate screening interviews is atypical for legitimate roles.",
                    severity="High",
                    detection_source="applicant_declaration",
                    evidence_confidence="Medium",
                    verification_status="unverified",
                    signal_type="suspicious_indicator",
                    recommended_action="Confirm structured interview stages with verifiable hiring managers before accepting.",
                )
            )

        if (job.guaranteed_employment or "").strip().lower() == "yes" and "EV_INSTANT_OFFER" not in seen_ids:
            _add(
                EvidenceItem(
                    id="EV_APPLICANT_GUARANTEED_JOB_REPORT",
                    category="Fake Recruitment",
                    title="Guaranteed employment promised",
                    matched_phrase="guaranteedEmployment = yes",
                    source_field="guaranteed_employment",
                    explanation="Unconditional job guarantees are commonly used to rush applicants into paying fees or sharing data.",
                    severity="Medium",
                    detection_source="applicant_declaration",
                    evidence_confidence="Medium",
                    verification_status="unverified",
                    signal_type="suspicious_indicator",
                    recommended_action="Approach guaranteed placement claims skeptically and check for hidden training/fee terms.",
                )
            )

        # 4. Map existing RiskService indicators cleanly into the 7 taxonomies
        for ind in indicators:
            cat = _MAP_LEGACY_CATEGORY.get(ind.category, "Fake Recruitment")
            if ind.code == "INSECURE_HTTP_APPLICATION_URL":
                cat = "Communication Manipulation"

            if ind.code in {"REGISTRATION_FEE_MENTION", "SECURITY_DEPOSIT_MENTION", "UPFRONT_PAYMENT_REQUEST"}:
                sev: EvidenceSeverity = "Critical"
                sig_type = "direct_evidence"
                action = "Do not pay any registration, security, training, or kit fee."
            elif ind.code in {"SENSITIVE_PII_UPFRONT"}:
                sev = "High"
                sig_type = "direct_evidence"
                action = "Withhold all government IDs, bank details, and OTPs."
            elif ind.code in {"DISPOSABLE_RECRUITER_EMAIL"}:
                sev = "High"
                sig_type = "direct_evidence"
                action = "Avoid sharing resumes or contact data with disposable email accounts."
            elif ind.code in {"FREEMAIL_RECRUITER_EMAIL"}:
                # Personal email is UNVERIFIED information, NOT proof of fraud
                sev = "Low"
                sig_type = "unverified_information"
                action = "Confirm the recruiter's identity on the employer's official domain before sharing personal details."
            elif ind.code in {"MISSING_COMPANY_INFO", "LOW_VERIFIABILITY_METADATA"}:
                # Missing metadata is missing_information, NOT proof of fraud
                sev = "Informational"
                sig_type = "missing_information"
                action = "Ask for the registered legal business name and official careers URL before proceeding."
            elif ind.code in {"EMAIL_COMPANY_DOMAIN_MISMATCH"}:
                sev = "Medium"
                sig_type = "suspicious_indicator"
                action = "Verify whether the sender domain belongs to an authorized recruiting agency or subsidiary."
            elif ind.code == "UNREALISTIC_SALARY_PROMISE":
                sev = "High" if "unlimited" in (ind.evidence or "").lower() else "Medium"
                sig_type = "suspicious_indicator"
                action = "Cross-check compensation and hourly expectations against standard role benchmarks."
            else:
                sev = "Medium" if ind.severity.value in {"medium", "high"} else "Low"
                sig_type = "suspicious_indicator"
                action = "Insist on official corporate email communication and standard interview screening."

            _add(
                EvidenceItem(
                    id=f"EV_{ind.code}",
                    category=cat,
                    title=ind.title,
                    matched_phrase=ind.evidence or ind.code,
                    source_field=self._guess_field_for_code(ind.code),
                    explanation=ind.description,
                    severity=sev,
                    detection_source="pattern_matcher",
                    evidence_confidence="High" if sig_type == "direct_evidence" else "Medium",
                    verification_status="unverified",
                    signal_type=sig_type,
                    recommended_action=action,
                )
            )

        # 5. Salary Reality integration (strict: high salary alone NEVER triggers fraud proof)
        if salary_reality.status == "Unusually High":
            exp_tier = str(salary_reality.extracted_context.get("inferred_experience_tier", ""))
            sev = "High" if exp_tier in {"intern", "entry"} else "Medium"
            _add(
                EvidenceItem(
                    id="EV_SALARY_DECEPTION_BENCHMARK",
                    category="Salary Deception",
                    title="Advertised salary significantly exceeds role/experience benchmark",
                    matched_phrase=salary_reality.advertised_salary_raw or "High salary vs benchmark",
                    source_field="salary",
                    explanation=(
                        salary_reality.anomaly_indicators[0]
                        if salary_reality.anomaly_indicators
                        else salary_reality.explanation
                    ),
                    severity=sev,
                    detection_source="salary_benchmark_analyzer",
                    evidence_confidence="Medium",
                    verification_status="unverified",
                    signal_type="suspicious_indicator",
                    recommended_action=(
                        "Verify written total compensation terms and whether earnings depend on sales commissions or fees."
                    ),
                )
            )

        # 6. Trust Graph findings integration (domain inconsistency & matching DB scam reports)
        for edge in trust_graph.edges:
            if edge.status == "inconsistent":
                _add(
                    EvidenceItem(
                        id=f"EV_GRAPH_{edge.id.upper()}",
                        category="Recruiter Impersonation",
                        title=f"Trust graph inconsistency: {edge.label}",
                        matched_phrase=edge.evidence,
                        source_field="recruiter_email / company_website",
                        explanation=edge.evidence,
                        severity="Medium",
                        detection_source="trust_graph_analyzer",
                        evidence_confidence="Medium",
                        verification_status="inconsistent",
                        signal_type="suspicious_indicator",
                        recommended_action="Verify official corporate domain correspondence directly on the employer's website.",
                    )
                )
            elif edge.relationship == "matches_report":
                _add(
                    EvidenceItem(
                        id=f"EV_GRAPH_{edge.id.upper()}",
                        category="Fake Recruitment",
                        title="Entity matches submitted JobSentinel scam report",
                        matched_phrase=edge.evidence,
                        source_field="company_name / recruiter_email",
                        explanation=edge.evidence,
                        severity="High",
                        detection_source="internal_report_db",
                        evidence_confidence="High",
                        verification_status="corroborated",
                        signal_type="direct_evidence",
                        recommended_action="Exercise high caution and inspect reported warning details before sharing personal info.",
                    )
                )

        # 7. Transparently surface personal email as unverified info if not already flagged
        email_domain = extract_email_domain(job.recruiter_email)
        if email_domain and email_domain in _FREE_EMAIL_DOMAINS and "EV_FREEMAIL_RECRUITER_EMAIL" not in seen_ids:
            _add(
                EvidenceItem(
                    id="EV_PERSONAL_EMAIL_UNVERIFIED",
                    category="Recruiter Impersonation",
                    title="Personal webmail domain used for recruiting",
                    matched_phrase=job.recruiter_email or email_domain,
                    source_field="recruiter_email",
                    explanation=(
                        "A Gmail/Outlook/personal domain does not prove fraud (small teams may use them), "
                        "but corporate domain affiliation remains unverified."
                    ),
                    severity="Low",
                    detection_source="trust_graph_analyzer",
                    evidence_confidence="High",
                    verification_status="unverified",
                    signal_type="unverified_information",
                    recommended_action="Ask recruiter to confirm from the company's official domain before sharing sensitive documents.",
                )
            )
        elif email_domain and email_domain in _DISPOSABLE_EMAIL_DOMAINS and "EV_DISPOSABLE_RECRUITER_EMAIL" not in seen_ids:
            _add(
                EvidenceItem(
                    id="EV_DISPOSABLE_EMAIL",
                    category="Recruiter Impersonation",
                    title="Disposable email service used by recruiter",
                    matched_phrase=job.recruiter_email or email_domain,
                    source_field="recruiter_email",
                    explanation="Temporary email domains cannot belong to legitimate corporate HR teams.",
                    severity="High",
                    detection_source="trust_graph_analyzer",
                    evidence_confidence="High",
                    verification_status="inconsistent",
                    signal_type="direct_evidence",
                    recommended_action="Do not engage or send personal information to temporary email addresses.",
                )
            )

        # 8. Missing Information (Informational ONLY — zero fraud penalty!)
        company_clean = (job.company_name or "").strip()
        if not job.company_website and "company website" not in job.job_description.lower():
            _add(
                EvidenceItem(
                    id="EV_MISSING_COMPANY_WEBSITE",
                    category="Recruiter Impersonation",
                    title="Company website URL missing",
                    matched_phrase="company_website: Not provided",
                    source_field="company_website",
                    explanation="No official company website was included in the posting; missing metadata is not proof of fraud.",
                    severity="Informational",
                    detection_source="trust_graph_analyzer",
                    evidence_confidence="High",
                    verification_status="unverified",
                    signal_type="missing_information",
                    recommended_action="Look up the organization's official website and careers portal independently.",
                )
            )
        if not company_clean or company_clean.lower() in _GENERIC_COMPANY_NAMES:
            if "EV_MISSING_COMPANY_INFO" not in seen_ids:
                _add(
                    EvidenceItem(
                        id="EV_MISSING_COMPANY_NAME",
                        category="Recruiter Impersonation",
                        title="Specific hiring company name missing",
                        matched_phrase=company_clean or "company_name: Not provided",
                        source_field="company_name",
                        explanation="Confidential or omitted company names prevent direct corporate lookup, though recruiters sometimes withhold client names.",
                        severity="Informational",
                        detection_source="trust_graph_analyzer",
                        evidence_confidence="High",
                        verification_status="unverified",
                        signal_type="missing_information",
                        recommended_action="Request the legal hiring entity name prior to scheduling an interview.",
                    )
                )
        if salary_reality.status == "Insufficient Benchmark Data":
            _add(
                EvidenceItem(
                    id="EV_MISSING_SALARY_BENCHMARK_INFO",
                    category="Salary Deception",
                    title="Insufficient salary details for benchmark comparison",
                    matched_phrase=job.salary or "salary: Not provided",
                    source_field="salary",
                    explanation=salary_reality.explanation,
                    severity="Informational",
                    detection_source="salary_benchmark_analyzer",
                    evidence_confidence="High",
                    verification_status="unverified",
                    signal_type="missing_information",
                    recommended_action="Confirm exact base compensation, currency, and pay period in writing.",
                )
            )

        direct_cnt = sum(1 for i in items if i.signal_type == "direct_evidence")
        susp_cnt = sum(1 for i in items if i.signal_type == "suspicious_indicator")
        unver_cnt = sum(1 for i in items if i.signal_type == "unverified_information")
        miss_cnt = sum(1 for i in items if i.signal_type == "missing_information")
        cats = sorted({i.category for i in items if i.signal_type in {"direct_evidence", "suspicious_indicator"}})

        if direct_cnt > 0:
            summary = (
                f"Identified {direct_cnt} direct evidence signal(s) and {susp_cnt} suspicious indicator(s) "
                f"across {len(cats)} fraud category(ies), plus {unver_cnt + miss_cnt} unverified/missing metadata item(s)."
            )
        elif susp_cnt > 0:
            summary = (
                f"Found {susp_cnt} suspicious indicator(s) warranting verification; no direct financial fee or "
                "identity-theft proof observed."
            )
        else:
            summary = (
                f"No direct fraud evidence detected; {unver_cnt} unverified and {miss_cnt} missing metadata "
                "item(s) remain for independent checks."
            )

        return ScamEvidenceBreakdownResult(
            summary=summary,
            direct_evidence_count=direct_cnt,
            suspicious_indicator_count=susp_cnt,
            unverified_info_count=unver_cnt,
            missing_info_count=miss_cnt,
            categories_triggered=cats,
            items=items,
        )

    @staticmethod
    def _guess_field_for_code(code: str) -> str:
        if "EMAIL" in code:
            return "recruiter_email"
        if "URL" in code:
            return "application_url"
        if "SALARY" in code:
            return "salary"
        if "COMPANY" in code:
            return "company_name"
        return "job_description"

    @staticmethod
    def build_recommended_actions(
        *,
        job: JobAnalysisRequest,
        risk_level: RiskLevel,
        evidence: ScamEvidenceBreakdownResult,
        salary_reality: SalaryRealityResult,
        trust_graph: RecruitmentTrustGraphResult,
    ) -> RecommendedActionPlan:
        categories = set(evidence.categories_triggered)

        if risk_level == RiskLevel.HIGH or "Financial Recruitment Fraud" in categories or "Fake Internship" in categories:
            stance = "high_caution_avoid_payment_and_pii"
            headline = "High Caution Recommended — Do Not Send Money or Sensitive Documents"
        elif risk_level == RiskLevel.MEDIUM or trust_graph.inconsistent_count > 0 or evidence.suspicious_indicator_count > 0:
            stance = "proceed_cautiously"
            headline = "Proceed Cautiously — Independently Verify Employer Identity First"
        else:
            stance = "proceed_standard_caution"
            headline = "No Direct Fraud Signals Detected — Confirm Details on Official Employer Channels"

        verify_items: List[str] = []
        if trust_graph.unverified_count > 0 or trust_graph.inconsistent_count > 0:
            verify_items.append("Confirm the job listing directly on the organization's official website careers page.")
        if job.recruiter_email:
            verify_items.append(
                f"Verify whether recruiter email '{job.recruiter_email}' belongs to the official company domain."
            )
        if salary_reality.status in {"Unusually High", "Insufficient Benchmark Data"}:
            verify_items.append("Request a written breakdown of base pay, hours per week, and any variable commission structure.")
        if not verify_items:
            verify_items.append("Verify the hiring manager's role and interview schedule via official company email.")

        do_not_share = [
            "Bank account numbers, UPI PINs, OTPs, CVVs, or cancelled cheques prior to official offer verification.",
            "Government ID copies (Aadhaar, PAN, Passport, SSN) until employer legitimacy and offer letter are confirmed.",
        ]
        if "Identity Theft" in categories:
            do_not_share.insert(
                0, "STOP immediately if asked to upload Aadhaar/PAN, passbook images, or bank credentials for screening."
            )

        if "Financial Recruitment Fraud" in categories or "Fake Internship" in categories:
            payment_guidance = (
                "AVOID ALL PAYMENTS: Legitimate jobs and internships never charge registration fees, "
                "security deposits, certification fees, or mandatory onboarding kit charges."
            )
        else:
            payment_guidance = (
                "Never pay any fee to apply, interview, receive equipment, or obtain training certificates."
            )

        employer_verification_steps = [
            "Search the exact company name alongside official corporate registries (e.g., MCA India, SEC EDGAR, Companies House, or OpenCorporates).",
            "Navigate independently to the employer's official domain (rather than clicking chat links) and confirm the open requisition ID.",
            "Expect multi-stage interviews on official corporate video/email platforms rather than instant offers on WhatsApp or Telegram.",
        ]

        return RecommendedActionPlan(
            proceed_stance=stance,
            headline=headline,
            verify_items=verify_items,
            do_not_share=do_not_share,
            payment_guidance=payment_guidance,
            employer_verification_steps=employer_verification_steps,
        )

