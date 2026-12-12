"""Module 3 & Section E: Deduplicated, plain-language Scam Evidence Breakdown and Recommended Action builder."""

import re
from typing import Dict, List, Optional

from app.schemas.analysis import (
    EvidenceItem,
    EvidenceSeverity,
    EvidenceSignalType,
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

_SEVERITY_RANK: Dict[EvidenceSeverity, int] = {
    "Informational": 0,
    "Low": 1,
    "Medium": 2,
    "High": 3,
    "Critical": 4,
}

_SIGNAL_RANK: Dict[EvidenceSignalType, int] = {
    "missing_information": 0,
    "unverified_information": 1,
    "suspicious_indicator": 2,
    "direct_evidence": 3,
}


class ScamEvidenceService:
    """Produces explainable, deduplicated recruitment scam evidence across 6 plain-language categories."""

    def analyze(
        self,
        *,
        job: JobAnalysisRequest,
        indicators: List[SuspiciousIndicator],
        salary_reality: SalaryRealityResult,
        trust_graph: RecruitmentTrustGraphResult,
    ) -> ScamEvidenceBreakdownResult:
        incidents: Dict[str, EvidenceItem] = {}

        def _merge_incident(
            *,
            incident_key: str,
            item_id: str,
            category: str,
            title: str,
            matched_phrase: str,
            source_field: str,
            source_label: str,
            applicant_reported: bool,
            explanation: str,
            severity: EvidenceSeverity,
            detection_source: str,
            evidence_confidence: str,
            verification_status: str,
            signal_type: EvidenceSignalType,
            recommended_action: str,
        ) -> None:
            existing = incidents.get(incident_key)
            if existing is None:
                incidents[incident_key] = EvidenceItem(
                    id=item_id,
                    incident_key=incident_key,
                    category=category,
                    title=title,
                    matched_phrase=matched_phrase.strip(),
                    source_field=source_field,
                    source_summary=source_label,
                    applicant_reported=applicant_reported,
                    explanation=explanation,
                    severity=severity,
                    detection_source=detection_source,
                    evidence_confidence=evidence_confidence,
                    verification_status=verification_status,
                    signal_type=signal_type,
                    recommended_action=recommended_action,
                )
                return

            # Merge correlated observations cleanly without duplicating the incident
            cleaned_phrase = matched_phrase.strip()
            existing_phrases = [p.strip() for p in existing.matched_phrase.split(" | ") if p.strip()]
            is_applicant_flag_marker = cleaned_phrase.startswith(
                (
                    "askedForFee",
                    "asked_for_fee",
                    "identityDocsRequested",
                    "identity_docs_requested",
                    "communicationChannel",
                    "communication_channel",
                    "interviewConducted",
                    "interview_conducted",
                    "guaranteedEmployment",
                    "guaranteed_employment",
                )
            )
            # Prefer real posting excerpt over bare flag strings when both exist
            if existing.matched_phrase.startswith(
                ("askedForFee", "asked_for_fee", "identityDocsRequested", "identity_docs_requested")
            ) and not is_applicant_flag_marker:
                existing.matched_phrase = cleaned_phrase
            elif (
                cleaned_phrase
                and not is_applicant_flag_marker
                and cleaned_phrase.lower() not in existing.matched_phrase.lower()
                and len(existing_phrases) < 2
            ):
                existing.matched_phrase = f"{existing.matched_phrase} | {cleaned_phrase}"

            fields = [f.strip() for f in existing.source_field.split(",") if f.strip()]
            if source_field and source_field not in fields:
                fields.append(source_field)
                existing.source_field = ", ".join(fields)

            existing.applicant_reported = existing.applicant_reported or applicant_reported
            if existing.source_summary and source_label not in existing.source_summary:
                if "Job posting text" in existing.source_summary or "Job posting text" in source_label:
                    if existing.applicant_reported:
                        existing.source_summary = "Job posting text & Applicant input (same incident)"
                        existing.detection_source = "posting_text_and_applicant_input"
                else:
                    existing.source_summary = f"{existing.source_summary}; {source_label}"

            if _SEVERITY_RANK[severity] > _SEVERITY_RANK[existing.severity]:
                existing.severity = severity
            if _SIGNAL_RANK[signal_type] > _SIGNAL_RANK[existing.signal_type]:
                existing.signal_type = signal_type

        combined_text = f"{job.job_title}\n{job.salary or ''}\n{job.job_description}"
        is_internship = bool(
            re.search(
                r"\b(?:intern|internship|trainee)\b",
                f"{job.job_title} {job.employment_type or ''}",
                re.IGNORECASE,
            )
        )
        indicator_map = {ind.code: ind for ind in indicators}

        # 1. Financial recruitment fraud (consolidates fees, deposits, paid-internship fees, & applicant fee answer)
        fee_codes = (
            "REGISTRATION_FEE_MENTION",
            "SECURITY_DEPOSIT_MENTION",
            "UPFRONT_PAYMENT_REQUEST",
        )
        for code in fee_codes:
            ind = indicator_map.get(code)
            if ind:
                _merge_incident(
                    incident_key="fee_request",
                    item_id="EV_FINANCIAL_FEE_REQUEST",
                    category="Financial recruitment fraud",
                    title=(
                        "Pay-to-intern or upfront fee demand detected"
                        if is_internship
                        else "Upfront registration, deposit, or fee request detected"
                    ),
                    matched_phrase=ind.evidence or ind.title,
                    source_field="job_description",
                    source_label="Job posting text",
                    applicant_reported=False,
                    explanation=(
                        "The posting references an upfront fee, deposit, or training/kit charge. "
                        "Legitimate employers and internships do not require candidates to pay to apply or join."
                    ),
                    severity="Critical",
                    detection_source="posting_pattern_matcher",
                    evidence_confidence="High",
                    verification_status="unverified",
                    signal_type="direct_evidence",
                    recommended_action="Do not pay any registration fee, security deposit, training fee, or kit charge.",
                )

        pay_intern_match = _PAY_TO_INTERN_RE.search(combined_text)
        if pay_intern_match:
            _merge_incident(
                incident_key="fee_request",
                item_id="EV_FINANCIAL_FEE_REQUEST",
                category="Financial recruitment fraud",
                title="Pay-to-intern or paid certification/training demand detected",
                matched_phrase=pay_intern_match.group(0),
                source_field="job_description",
                source_label="Job posting text",
                applicant_reported=False,
                explanation=(
                    "Internships requiring candidates to pay for training, certificates, or onboarding "
                    "reverse legitimate hiring incentives."
                ),
                severity="Critical",
                detection_source="posting_pattern_matcher",
                evidence_confidence="High",
                verification_status="unverified",
                signal_type="direct_evidence",
                recommended_action="Avoid unpaid internships that charge upfront training or certification fees.",
            )

        interview_fee_match = _INTERVIEW_FEE_RE.search(combined_text)
        if interview_fee_match:
            _merge_incident(
                incident_key="fee_request",
                item_id="EV_FINANCIAL_FEE_REQUEST",
                category="Financial recruitment fraud",
                title="Interview or assessment slot booking fee requested",
                matched_phrase=interview_fee_match.group(0),
                source_field="job_description",
                source_label="Job posting text",
                applicant_reported=False,
                explanation="Legitimate employers cover their own interviewing and technical assessment costs.",
                severity="Critical",
                detection_source="posting_pattern_matcher",
                evidence_confidence="High",
                verification_status="unverified",
                signal_type="direct_evidence",
                recommended_action="Refuse any interview or slot-booking payment.",
            )

        applicant_fee_reported = (
            "applicant reported: recruiter asked to pay an upfront fee" in job.job_description.lower()
            or (job.asked_for_fee or "").strip().lower() == "yes"
        )
        if applicant_fee_reported:
            _merge_incident(
                incident_key="fee_request",
                item_id="EV_FINANCIAL_FEE_REQUEST",
                category="Financial recruitment fraud",
                title=(
                    "Upfront payment or deposit requested"
                    if "fee_request" in incidents
                    else "Applicant reported an upfront fee or deposit request"
                ),
                matched_phrase="asked_for_fee=yes",
                source_field="asked_for_fee",
                source_label="Applicant input (not independently verified)",
                applicant_reported=True,
                explanation=(
                    "Applicant reported that the recruiter requested a fee or deposit. "
                    "This comes directly from applicant input and should stop any payment immediately."
                    if "fee_request" not in incidents
                    else (
                        "Both the job posting wording and applicant report point to an upfront payment or fee request. "
                        "Combined into one finding so the same request is not counted twice."
                    )
                ),
                severity="Critical",
                detection_source="applicant_input",
                evidence_confidence="High",
                verification_status="unverified",
                signal_type="direct_evidence",
                recommended_action="Do not transfer money, UPI payments, or gift cards; cease payment discussions.",
            )

        # 2. Identity theft (consolidates text PII/passbook matches + applicant declaration)
        pii_ind = indicator_map.get("SENSITIVE_PII_UPFRONT")
        if pii_ind:
            _merge_incident(
                incident_key="identity_documents",
                item_id="EV_IDENTITY_DOCS",
                category="Identity theft",
                title="Sensitive identity or banking documents requested early",
                matched_phrase=pii_ind.evidence or "Sensitive document wording in posting",
                source_field="job_description",
                source_label="Job posting text",
                applicant_reported=False,
                explanation=(
                    "Asking for Aadhaar, PAN, bank account numbers, passbooks, OTPs, or passport copies "
                    "at the application stage creates serious identity-theft risk."
                ),
                severity="High",
                detection_source="posting_pattern_matcher",
                evidence_confidence="High",
                verification_status="unverified",
                signal_type="direct_evidence",
                recommended_action="Withhold government IDs, bank credentials, and OTPs until formal employer verification.",
            )

        passbook_match = _PASSBOOK_RE.search(combined_text)
        if passbook_match:
            _merge_incident(
                incident_key="identity_documents",
                item_id="EV_IDENTITY_DOCS",
                category="Identity theft",
                title="Sensitive government ID or banking document mentioned early",
                matched_phrase=passbook_match.group(0),
                source_field="job_description",
                source_label="Job posting text",
                applicant_reported=False,
                explanation=(
                    "Requests for Aadhaar, PAN, bank passbook/cheque copies, SSN, or OTPs prior to verified "
                    "official onboarding pose identity-theft risk."
                ),
                severity="High",
                detection_source="posting_pattern_matcher",
                evidence_confidence="High",
                verification_status="unverified",
                signal_type="direct_evidence",
                recommended_action="Do not send ID scans, passbook images, or OTP codes during screening.",
            )

        if (job.identity_docs_requested or "").strip().lower() == "yes":
            _merge_incident(
                incident_key="identity_documents",
                item_id="EV_IDENTITY_DOCS",
                category="Identity theft",
                title=(
                    "Sensitive identity or banking documents requested early"
                    if "identity_documents" in incidents
                    else "Applicant reported premature identity or banking document request"
                ),
                matched_phrase="identity_docs_requested=yes",
                source_field="identity_docs_requested",
                source_label="Applicant input (not independently verified)",
                applicant_reported=True,
                explanation=(
                    "Applicant reported premature requests for sensitive identity or banking details prior to "
                    "employer verification."
                ),
                severity="High",
                detection_source="applicant_input",
                evidence_confidence="High",
                verification_status="unverified",
                signal_type="direct_evidence",
                recommended_action="Withhold Aadhaar, PAN, passport, passbook, or OTP details until formal HR onboarding.",
            )

        # 3. Fake interview and selection process (consolidates instant offers, no-interview & guaranteed job)
        instant_match = _INSTANT_OFFER_RE.search(combined_text)
        if instant_match:
            _merge_incident(
                incident_key="selection_process",
                item_id="EV_FAKE_SELECTION",
                category="Fake interview and selection process",
                title="No-interview or instant guaranteed offer claim",
                matched_phrase=instant_match.group(0),
                source_field="job_description",
                source_label="Job posting text",
                applicant_reported=False,
                explanation=(
                    "Bypassing interviews or promising a guaranteed job is unusual for legitimate roles "
                    "and often pressures candidates before verifying the employer."
                ),
                severity="High",
                detection_source="posting_pattern_matcher",
                evidence_confidence="High",
                verification_status="unverified",
                signal_type="suspicious_indicator",
                recommended_action="Confirm that a real, structured interview process exists through official company channels.",
            )

        lang_ind = indicator_map.get("SUSPICIOUS_RECRUITMENT_LANGUAGE")
        if lang_ind:
            _merge_incident(
                incident_key="selection_process",
                item_id="EV_FAKE_SELECTION",
                category="Fake interview and selection process",
                title="High-pressure urgency or skipped interview wording",
                matched_phrase=lang_ind.evidence or "High-pressure recruitment phrasing",
                source_field="job_description",
                source_label="Job posting text",
                applicant_reported=False,
                explanation=(
                    "Urgent deadlines, zero-interview claims, or guaranteed job offers are common pressure "
                    "tactics in fraudulent hiring."
                ),
                severity="Medium",
                detection_source="posting_pattern_matcher",
                evidence_confidence="Medium",
                verification_status="unverified",
                signal_type="suspicious_indicator",
                recommended_action="Take time to verify the requisition independently instead of rushing into an offer.",
            )

        no_interview = (job.interview_conducted or "").strip().lower() == "no_interview"
        guaranteed_job = (job.guaranteed_employment or "").strip().lower() == "yes"
        if no_interview or guaranteed_job:
            parts = []
            if no_interview:
                parts.append("interview_conducted=no_interview")
            if guaranteed_job:
                parts.append("guaranteed_employment=yes")
            _merge_incident(
                incident_key="selection_process",
                item_id="EV_FAKE_SELECTION",
                category="Fake interview and selection process",
                title="Screening interview skipped or guaranteed placement claimed",
                matched_phrase=", ".join(parts),
                source_field="interview_conducted" if no_interview else "guaranteed_employment",
                source_label="Applicant input (not independently verified)",
                applicant_reported=True,
                explanation="Applicant reported no screening interview or a guaranteed placement promise.",
                severity="High" if no_interview else "Medium",
                detection_source="applicant_input",
                evidence_confidence="Medium",
                verification_status="unverified",
                signal_type="suspicious_indicator",
                recommended_action="Confirm structured interview stages with verifiable hiring managers before accepting.",
            )

        # 4. Suspicious communication (WhatsApp/Telegram chat + shortened/insecure links)
        msg_ind = indicator_map.get("UNUSUAL_MESSAGING_CHANNEL")
        if msg_ind:
            _merge_incident(
                incident_key="messaging_channel",
                item_id="EV_SUSPICIOUS_CHANNEL",
                category="Suspicious communication",
                title="Hiring communication moved to informal chat apps",
                matched_phrase=msg_ind.evidence or "Off-platform chat requested",
                source_field="job_description",
                source_label="Job posting text",
                applicant_reported=False,
                explanation=(
                    "Running interviews or onboarding exclusively on WhatsApp, Telegram, or Signal "
                    "instead of an official company email or portal reduces accountability."
                ),
                severity="Medium",
                detection_source="posting_pattern_matcher",
                evidence_confidence="Medium",
                verification_status="unverified",
                signal_type="suspicious_indicator",
                recommended_action="Request written follow-up from the employer's official corporate email domain.",
            )

        comm_val = (job.communication_channel or "").strip().lower()
        if comm_val in {"whatsapp", "telegram", "signal", "whatsapp_telegram"}:
            _merge_incident(
                incident_key="messaging_channel",
                item_id="EV_SUSPICIOUS_CHANNEL",
                category="Suspicious communication",
                title="Hiring communication moved to informal chat apps",
                matched_phrase=f"communication_channel={comm_val}",
                source_field="communication_channel",
                source_label="Applicant input (not independently verified)",
                applicant_reported=True,
                explanation="Applicant reported that communication took place primarily on a messaging app instead of a corporate domain.",
                severity="Medium",
                detection_source="applicant_input",
                evidence_confidence="Medium",
                verification_status="unverified",
                signal_type="suspicious_indicator",
                recommended_action="Move hiring correspondence to an official corporate email or verified career portal.",
            )

        for link_code in ("SHORTENED_APPLICATION_URL", "INSECURE_HTTP_APPLICATION_URL"):
            link_ind = indicator_map.get(link_code)
            if link_ind:
                _merge_incident(
                    incident_key="application_link",
                    item_id="EV_APPLICATION_LINK_RISK",
                    category="Suspicious communication",
                    title="Application link obscures destination or lacks HTTPS",
                    matched_phrase=link_ind.evidence or (job.application_url or "Application link"),
                    source_field="application_url",
                    source_label="Submitted application link",
                    applicant_reported=False,
                    explanation=link_ind.description,
                    severity="Medium",
                    detection_source="url_structural_analyzer",
                    evidence_confidence="High",
                    verification_status="unverified",
                    signal_type="suspicious_indicator",
                    recommended_action="Open the employer's official website directly instead of following shortened or unencrypted links.",
                )

        # 5. Misleading salary promises (salary exaggeration, benchmark anomaly, or unrealistic WFH pay)
        salary_ind = indicator_map.get("UNREALISTIC_SALARY_PROMISE")
        if salary_ind:
            _merge_incident(
                incident_key="salary_claim",
                item_id="EV_MISLEADING_SALARY",
                category="Misleading salary promises",
                title="Unrealistic or implausible compensation claim",
                matched_phrase=salary_ind.evidence or (job.salary or "Salary claim"),
                source_field="salary",
                source_label="Job posting text",
                applicant_reported=False,
                explanation=(
                    "The advertised compensation or earning promise appears unusually inflated for typical hiring terms. "
                    "High pay alone is not proof of fraud, so inspect total compensation terms carefully."
                ),
                severity="High" if "unlimited" in (salary_ind.evidence or "").lower() else "Medium",
                detection_source="posting_pattern_matcher",
                evidence_confidence="Medium",
                verification_status="unverified",
                signal_type="suspicious_indicator",
                recommended_action="Request written breakdown of fixed base pay versus variable bonuses or commissions.",
            )

        if salary_reality.status == "Unusually High":
            exp_tier = str(salary_reality.extracted_context.get("inferred_experience_tier", ""))
            _merge_incident(
                incident_key="salary_claim",
                item_id="EV_MISLEADING_SALARY",
                category="Misleading salary promises",
                title="Advertised salary sits well above comparable market ranges",
                matched_phrase=salary_reality.advertised_salary_raw or "Above typical market pay",
                source_field="salary",
                source_label="Salary benchmark comparison",
                applicant_reported=False,
                explanation=(
                    salary_reality.short_explanation
                    or (
                        salary_reality.anomaly_indicators[0]
                        if salary_reality.anomaly_indicators
                        else salary_reality.explanation
                    )
                ),
                severity="High" if exp_tier in {"intern", "entry"} else "Medium",
                detection_source="salary_benchmark_analyzer",
                evidence_confidence="Medium",
                verification_status="unverified",
                signal_type="suspicious_indicator",
                recommended_action="Verify whether quoted pay assumes heavy hours, sales targets, or variable commission.",
            )

        wfh_ind = indicator_map.get("UNREALISTIC_WFH_PROMISE")
        if wfh_ind:
            _merge_incident(
                incident_key="easy_money_wfh",
                item_id="EV_UNREALISTIC_WFH",
                category="Misleading salary promises",
                title="Implausible easy-money work-from-home claim",
                matched_phrase=wfh_ind.evidence or "Easy-money WFH phrasing",
                source_field="job_description",
                source_label="Job posting text",
                applicant_reported=False,
                explanation=wfh_ind.description,
                severity="Medium",
                detection_source="posting_pattern_matcher",
                evidence_confidence="Medium",
                verification_status="unverified",
                signal_type="suspicious_indicator",
                recommended_action="Be cautious of daily income promises for simple copy-paste or phone tasks.",
            )

        # 6. Fake recruiter identity (disposable email, domain mismatch, community reports, vs unverified personal email)
        email_domain = extract_email_domain(job.recruiter_email)
        if email_domain and email_domain in _DISPOSABLE_EMAIL_DOMAINS:
            _merge_incident(
                incident_key="disposable_email",
                item_id="EV_DISPOSABLE_EMAIL",
                category="Fake recruiter identity",
                title="Disposable email provider used by recruiter",
                matched_phrase=job.recruiter_email or email_domain,
                source_field="recruiter_email",
                source_label="Submitted recruiter email",
                applicant_reported=False,
                explanation="Temporary email addresses are incompatible with authentic corporate HR communication.",
                severity="High",
                detection_source="email_domain_check",
                evidence_confidence="High",
                verification_status="inconsistent",
                signal_type="direct_evidence",
                recommended_action="Do not send resumes or personal documents to disposable email addresses.",
            )
        elif email_domain and email_domain in _FREE_EMAIL_DOMAINS:
            _merge_incident(
                incident_key="personal_email",
                item_id="EV_PERSONAL_EMAIL_UNVERIFIED",
                category="Fake recruiter identity",
                title="Recruiter uses a personal email address",
                matched_phrase=job.recruiter_email or email_domain,
                source_field="recruiter_email",
                source_label="Submitted recruiter email",
                applicant_reported=False,
                explanation=(
                    "Recruiter uses a personal email address. Corporate ownership could not be established, "
                    "though small teams occasionally use webmail so this alone is not proof of fraud."
                ),
                severity="Low",
                detection_source="email_domain_check",
                evidence_confidence="High",
                verification_status="unverified",
                signal_type="unverified_information",
                recommended_action="Ask the recruiter to confirm from the company's official domain before sharing personal documents.",
            )

        mismatch_ind = indicator_map.get("EMAIL_COMPANY_DOMAIN_MISMATCH")
        graph_inconsistent = [e for e in trust_graph.edges if e.status == "inconsistent"]
        if mismatch_ind:
            _merge_incident(
                incident_key="domain_mismatch",
                item_id="EV_DOMAIN_MISMATCH",
                category="Fake recruiter identity",
                title="Recruiter email or link domain differs from stated company",
                matched_phrase=mismatch_ind.evidence or (job.recruiter_email or ""),
                source_field="recruiter_email",
                source_label="Domain consistency check",
                applicant_reported=False,
                explanation=mismatch_ind.description,
                severity="Medium",
                detection_source="domain_consistency_check",
                evidence_confidence="Medium",
                verification_status="inconsistent",
                signal_type="suspicious_indicator",
                recommended_action="Check whether an external staffing agency is authorized, or verify via the company careers page.",
            )
        elif graph_inconsistent:
            edge = graph_inconsistent[0]
            _merge_incident(
                incident_key="domain_mismatch",
                item_id="EV_DOMAIN_MISMATCH",
                category="Fake recruiter identity",
                title=f"Domain mismatch across company details ({edge.label})",
                matched_phrase=edge.evidence,
                source_field="recruiter_email, company_website",
                source_label="Domain consistency check",
                applicant_reported=False,
                explanation=edge.evidence,
                severity="Medium",
                detection_source="domain_consistency_check",
                evidence_confidence="Medium",
                verification_status="inconsistent",
                signal_type="suspicious_indicator",
                recommended_action="Confirm official corporate correspondence directly on the employer's main website.",
            )

        for edge in trust_graph.edges:
            if edge.relationship == "matches_report":
                _merge_incident(
                    incident_key="community_scam_report",
                    item_id="EV_COMMUNITY_SCAM_REPORT",
                    category="Fake recruiter identity",
                    title="Employer or contact details appear in community scam reports",
                    matched_phrase=edge.evidence,
                    source_field="company_name, recruiter_email",
                    source_label="JobSentinel community scam reports database",
                    applicant_reported=False,
                    explanation=edge.evidence,
                    severity="High",
                    detection_source="internal_report_db",
                    evidence_confidence="High",
                    verification_status="corroborated",
                    signal_type="direct_evidence",
                    recommended_action="Review reported warning signs carefully and verify directly before engaging.",
                )

        # 7. Missing information (strictly separated from wrongdoing!)
        company_clean = (job.company_name or "").strip()
        if not company_clean or company_clean.lower() in _GENERIC_COMPANY_NAMES:
            _merge_incident(
                incident_key="missing_company_name",
                item_id="EV_MISSING_COMPANY_NAME",
                category="Fake recruiter identity",
                title="Company name missing or generic",
                matched_phrase=company_clean or "company_name: Not provided",
                source_field="company_name",
                source_label="Missing metadata (not proof of fraud)",
                applicant_reported=False,
                explanation="The hiring organization name was omitted or generic, preventing direct corporate verification.",
                severity="Informational",
                detection_source="completeness_check",
                evidence_confidence="High",
                verification_status="unverified",
                signal_type="missing_information",
                recommended_action="Request the registered legal company name prior to any interview.",
            )

        if not job.company_website and "company website" not in job.job_description.lower():
            _merge_incident(
                incident_key="missing_company_website",
                item_id="EV_MISSING_COMPANY_WEBSITE",
                category="Fake recruiter identity",
                title="Official company website not provided",
                matched_phrase="company_website: Not provided",
                source_field="company_website",
                source_label="Missing metadata (not proof of fraud)",
                applicant_reported=False,
                explanation="No official company website was included. An absent website alone does not indicate fraud.",
                severity="Informational",
                detection_source="completeness_check",
                evidence_confidence="High",
                verification_status="unverified",
                signal_type="missing_information",
                recommended_action="Search for the company's official website and careers portal independently.",
            )

        if salary_reality.status == "Insufficient Benchmark Data":
            _merge_incident(
                incident_key="missing_salary_info",
                item_id="EV_MISSING_SALARY_BENCHMARK_INFO",
                category="Misleading salary promises",
                title="Salary details incomplete for market comparison",
                matched_phrase=job.salary or "salary: Not provided",
                source_field="salary",
                source_label="Missing metadata (not proof of fraud)",
                applicant_reported=False,
                explanation=salary_reality.short_explanation or salary_reality.explanation,
                severity="Informational",
                detection_source="salary_benchmark_analyzer",
                evidence_confidence="High",
                verification_status="unverified",
                signal_type="missing_information",
                recommended_action="Confirm exact base pay, currency, and pay period in writing.",
            )

        items = sorted(
            incidents.values(),
            key=lambda item: (-_SIGNAL_RANK[item.signal_type], -_SEVERITY_RANK[item.severity]),
        )

        direct_cnt = sum(1 for i in items if i.signal_type == "direct_evidence")
        susp_cnt = sum(1 for i in items if i.signal_type == "suspicious_indicator")
        unver_cnt = sum(1 for i in items if i.signal_type == "unverified_information")
        miss_cnt = sum(1 for i in items if i.signal_type == "missing_information")
        cats = sorted({i.category for i in items if i.signal_type in {"direct_evidence", "suspicious_indicator"}})

        if direct_cnt > 0:
            summary = (
                f"Identified {direct_cnt} direct evidence finding(s) and {susp_cnt} suspicious indicator(s) "
                f"across {len(cats)} category(ies), plus {unver_cnt + miss_cnt} unverified or missing detail(s)."
            )
        elif susp_cnt > 0:
            summary = (
                f"Found {susp_cnt} pattern(s) that warrant verification; no direct payment demand or ID-theft request observed."
            )
        else:
            summary = (
                f"No direct fraud evidence detected; {unver_cnt} unverified and {miss_cnt} missing detail(s) "
                "remain for independent checks."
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
    def build_recommended_actions(
        *,
        job: JobAnalysisRequest,
        risk_level: RiskLevel,
        evidence: ScamEvidenceBreakdownResult,
        salary_reality: SalaryRealityResult,
        trust_graph: RecruitmentTrustGraphResult,
    ) -> RecommendedActionPlan:
        categories_lower = {c.lower() for c in evidence.categories_triggered}

        if (
            risk_level == RiskLevel.HIGH
            or "financial recruitment fraud" in categories_lower
            or "fake internship" in categories_lower
        ):
            stance = "high_caution_avoid_payment_and_pii"
            headline = "High Concern — Avoid Sending Money or Sensitive Documents"
        elif (
            risk_level == RiskLevel.MEDIUM
            or trust_graph.inconsistent_count > 0
            or evidence.suspicious_indicator_count > 0
        ):
            stance = "proceed_cautiously"
            headline = "Proceed Cautiously — Verify Employer Details First"
        else:
            stance = "proceed_standard_caution"
            headline = "No Major Warning Signs Found — Confirm Details on Official Channels"

        verify_items: List[str] = []
        if trust_graph.unverified_count > 0 or trust_graph.inconsistent_count > 0:
            verify_items.append("Confirm the job listing directly on the organization's official website careers page.")
        if job.recruiter_email:
            verify_items.append(
                f"Check whether '{job.recruiter_email}' belongs to the official company domain."
            )
        if salary_reality.status in {"Unusually High", "Insufficient Benchmark Data"}:
            verify_items.append("Request a written breakdown of base salary, weekly hours, and any variable pay.")
        if not verify_items:
            verify_items.append("Confirm the interview process and hiring manager's role via official company channels.")

        do_not_share = [
            "Bank account numbers, UPI PINs, OTPs, CVVs, or cancelled cheques prior to official offer verification.",
            "Government ID copies (Aadhaar, PAN, Passport, SSN) until employer legitimacy and offer letter are confirmed.",
        ]
        if "identity theft" in categories_lower:
            do_not_share.insert(
                0, "STOP immediately if asked to upload Aadhaar/PAN, passbook images, or bank credentials for screening."
            )

        if "financial recruitment fraud" in categories_lower or "fake internship" in categories_lower:
            payment_guidance = (
                "AVOID ALL PAYMENTS: Legitimate jobs and internships never charge registration fees, "
                "security deposits, certification fees, or mandatory kit charges."
            )
        else:
            payment_guidance = (
                "Never pay any fee to apply, interview, receive equipment, or obtain training certificates."
            )

        employer_verification_steps = [
            "Search the legal company name in official registries (MCA India, SEC EDGAR, Companies House, or OpenCorporates).",
            "Visit the employer's official website directly rather than following chat links.",
            "Expect structured interviews over official company email or video platforms rather than instant offers in chat apps.",
        ]

        return RecommendedActionPlan(
            proceed_stance=stance,
            headline=headline,
            verify_items=verify_items,
            do_not_share=do_not_share,
            payment_guidance=payment_guidance,
            employer_verification_steps=employer_verification_steps,
        )
