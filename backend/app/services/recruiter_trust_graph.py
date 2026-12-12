"""Module 2: Graph-based recruiter, email, website, domain, and fraud-report consistency analysis."""

import re
from datetime import datetime, timezone
from typing import List, Optional, Tuple

from app.core.config import Settings
from app.db.repositories.report_repo import ReportRepository
from app.schemas.analysis import (
    DataSourceRecord,
    RecruiterCheckStatus,
    RecruiterVerificationItem,
    RecruitmentTrustGraphResult,
    TrustGraphEdge,
    TrustGraphNode,
    TrustVerificationState,
)
from app.schemas.job import JobAnalysisRequest
from app.services.intelligence_cache import IntelligenceVerificationClient
from app.services.risk_service import (
    _ATS_EMAIL_DOMAINS,
    _COMMON_CORP_STOPWORDS,
    _DISPOSABLE_EMAIL_DOMAINS,
    _FREE_EMAIL_DOMAINS,
    _GENERIC_COMPANY_NAMES,
    _URL_SHORTENER_DOMAINS,
)
from app.utils.validators import extract_email_domain, extract_url_domain, validate_application_url

_COMPANY_WEBSITE_INLINE_RE = re.compile(
    r"(?:^|\n)\s*Company\s+Website\s*:\s*(https?://[^\s]+|[a-z0-9.-]+\.[a-z]{2,}[^\s]*)",
    re.IGNORECASE,
)
_PHONE_RE = re.compile(r"(?:\+\d{1,3}[\s-]?)?(?:\(?\d{3,5}\)?[\s-]?)\d{3,5}[\s-]?\d{4}")
_PROFILE_URL_RE = re.compile(
    r"https?://(?:www\.)?(?:linkedin\.com/in/[A-Za-z0-9_.-]+|github\.com/[A-Za-z0-9_.-]+)",
    re.IGNORECASE,
)
_RECRUITER_NAME_RE = re.compile(
    r"\b(?:recruiter|contact\s+person|hiring\s+manager|hr\s+name)\s*[:\-]\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})",
)


_SHARED_MULTI_TENANT_SUFFIXES = {
    "example.com",
    "example.org",
    "example.net",
    "github.io",
    "herokuapp.com",
    "netlify.app",
    "vercel.app",
    "onrender.com",
}


def _base_registrable_domain(domain: Optional[str]) -> Optional[str]:
    if not domain:
        return None
    parts = [p for p in domain.lower().strip().rstrip(".").split(".") if p]
    if len(parts) <= 2:
        return ".".join(parts)
    if ".".join(parts[-2:]) in _SHARED_MULTI_TENANT_SUFFIXES:
        return ".".join(parts[-3:])
    if parts[-1] in {"uk", "in", "au", "jp", "sg"} and parts[-2] in {"co", "com", "org", "ac", "gov", "net"} and len(parts) >= 3:
        return ".".join(parts[-3:])
    return ".".join(parts[-2:])


def _company_tokens(company_name: Optional[str]) -> List[str]:
    if not company_name:
        return []
    return [
        tok
        for tok in re.findall(r"[a-z0-9]+", company_name.lower())
        if len(tok) >= 3 and tok not in _COMMON_CORP_STOPWORDS
    ]


class RecruiterTrustGraphService:
    """Builds transparent entity/relationship graphs without inventing verification results."""

    def __init__(
        self,
        *,
        settings: Settings,
        verification_client: IntelligenceVerificationClient,
        report_repo: ReportRepository,
    ) -> None:
        self.settings = settings
        self.verification_client = verification_client
        self.report_repo = report_repo

    @staticmethod
    def _extract_company_website(job: JobAnalysisRequest) -> Optional[str]:
        if job.company_website:
            return job.company_website
        match = _COMPANY_WEBSITE_INLINE_RE.search(job.job_description)
        if not match:
            return None
        candidate = match.group(1).strip().rstrip(".,;")
        if not re.match(r"^https?://", candidate, re.IGNORECASE):
            candidate = f"https://{candidate}"
        try:
            return validate_application_url(candidate)
        except ValueError:
            return None

    async def analyze(self, job: JobAnalysisRequest) -> RecruitmentTrustGraphResult:
        now = datetime.now(timezone.utc)
        nodes: List[TrustGraphNode] = []
        edges: List[TrustGraphEdge] = []
        checks: List[DataSourceRecord] = []

        company_clean = (job.company_name or "").strip()
        is_generic_company = (
            not company_clean or company_clean.lower() in _GENERIC_COMPANY_NAMES
        )
        company_tokens = _company_tokens(company_clean) if not is_generic_company else []

        # 1. Job Posting Root Node
        posting_node_id = "node_job_posting"
        nodes.append(
            TrustGraphNode(
                id=posting_node_id,
                entity_type="job_posting",
                label=job.job_title,
                value=job.application_url or "Text submission",
                status="unverified",
                evidence="User-submitted posting details.",
                source_name="Submitted Job Posting",
                source_url=job.application_url,
                retrieved_at=now,
            )
        )

        # 2. Company Website & Domain Resolution
        website_url = self._extract_company_website(job)
        website_domain = extract_url_domain(website_url)
        app_url_domain = extract_url_domain(job.application_url)

        if not website_domain and app_url_domain and app_url_domain not in _URL_SHORTENER_DOMAINS:
            # Infer website domain candidate from non-shortener application URL if company matches
            app_base = _base_registrable_domain(app_url_domain)
            if company_tokens and app_base and any(tok in app_base for tok in company_tokens):
                website_domain = app_url_domain

        website_dns_ok = False
        website_http_ok = False
        if website_url and website_domain:
            website_dns_ok, dns_rec = await self.verification_client.check_domain_dns(website_domain)
            website_http_ok, http_rec = await self.verification_client.check_public_website(website_url)
            checks.extend([dns_rec, http_rec])
        elif not website_url:
            checks.append(
                DataSourceRecord(
                    source_name="Company Website Verification",
                    retrieved_at=now,
                    verification_status="unverified",
                    freshness="not supplied",
                    notes="No official company website URL was provided; website ownership could not be checked.",
                )
            )

        # Evaluate website <-> company consistency
        website_status: TrustVerificationState = "unverified"
        if website_url and website_domain:
            if company_tokens:
                domain_base = _base_registrable_domain(website_domain) or website_domain
                name_matches_domain = any(
                    tok in domain_base or domain_base.split(".")[0] in tok for tok in company_tokens
                )
                if name_matches_domain and (website_http_ok or website_dns_ok):
                    website_status = "verified"
                elif name_matches_domain:
                    website_status = "consistent"
                else:
                    website_status = "inconsistent"
            else:
                website_status = "verified" if (website_http_ok or website_dns_ok) else "unverified"

        # 3. Company Entity Node
        company_node_id = "node_company"
        if is_generic_company:
            nodes.append(
                TrustGraphNode(
                    id=company_node_id,
                    entity_type="company",
                    label=company_clean or "Omitted Employer",
                    value=company_clean or None,
                    status="unverified",
                    evidence=(
                        "Employer name is omitted or generic, so corporate entity relationships "
                        "remain unverified. Missing company metadata alone does not confirm fraud."
                    ),
                    source_name="Submitted Job Posting",
                    retrieved_at=now,
                )
            )
            edges.append(
                TrustGraphEdge(
                    id="edge_posting_company",
                    source=posting_node_id,
                    target=company_node_id,
                    relationship="claims_employer",
                    label="claims employer",
                    status="unverified",
                    evidence="Employer name omitted or generic in posting.",
                    source_name="Submitted Job Posting",
                )
            )
        else:
            comp_status: TrustVerificationState = (
                "consistent" if website_status in {"verified", "consistent"} else "unverified"
            )
            nodes.append(
                TrustGraphNode(
                    id=company_node_id,
                    entity_type="company",
                    label=company_clean,
                    value=company_clean,
                    status=comp_status,
                    evidence=(
                        "Company name aligns with supplied corporate domain."
                        if comp_status == "consistent"
                        else "Company identity is claimed in posting; no independent registry record verified."
                    ),
                    source_name="Submitted Job Posting",
                    retrieved_at=now,
                )
            )
            edges.append(
                TrustGraphEdge(
                    id="edge_posting_company",
                    source=posting_node_id,
                    target=company_node_id,
                    relationship="claims_employer",
                    label="claims to be from",
                    status=comp_status,
                    evidence=f"Posting names '{company_clean}' as hiring organization.",
                    source_name="Submitted Job Posting",
                )
            )

        # Public company registry check disclosure (no fabricated registry records)
        if not is_generic_company:
            if self.settings.OPENCORPORATES_API_TOKEN:
                checks.append(
                    DataSourceRecord(
                        source_name="Public Corporate Registry (OpenCorporates API)",
                        source_url="https://api.opencorporates.com/",
                        retrieved_at=now,
                        verification_status="unverified",
                        freshness="query skipped offline / manual lookup needed",
                        notes="Automated corporate registration matching requires live HTTPS registry query.",
                    )
                )
            else:
                checks.append(
                    DataSourceRecord(
                        source_name="Public Corporate Registry",
                        source_url="https://opencorporates.com/",
                        retrieved_at=now,
                        verification_status="requires_credentials",
                        freshness="external registry credentials not configured",
                        notes=(
                            f"Corporate registration for '{company_clean}' was not looked up automatically "
                            "(OPENCORPORATES_API_TOKEN unset). Verify via official government filings."
                        ),
                    )
                )

        # Add Company Website & Domain Nodes ONLY when actually provided
        if website_url and website_domain:
            website_node_id = "node_company_website"
            domain_node_id = "node_website_domain"
            nodes.append(
                TrustGraphNode(
                    id=website_node_id,
                    entity_type="company_website",
                    label=website_domain,
                    value=website_url,
                    status=website_status,
                    evidence=(
                        f"Supplied website domain '{website_domain}' "
                        + (
                            "resolved and responded to public HTTP check."
                            if website_http_ok
                            else "evaluated structurally against company name (live HTTP not verified)."
                        )
                    ),
                    source_name="Submitted Metadata / Public Web Check",
                    source_url=website_url,
                    retrieved_at=now,
                )
            )
            edges.append(
                TrustGraphEdge(
                    id="edge_website_company",
                    source=website_node_id,
                    target=company_node_id,
                    relationship="owns_website",
                    label="website belongs to",
                    status=website_status,
                    evidence=f"Website host '{website_domain}' compared against '{company_clean or 'unknown'}'.",
                    source_name="Domain Consistency Analyzer",
                )
            )

            domain_status: TrustVerificationState = (
                "verified" if website_dns_ok else ("inconsistent" if website_status == "inconsistent" else "unverified")
            )
            nodes.append(
                TrustGraphNode(
                    id=domain_node_id,
                    entity_type="website_domain",
                    label=_base_registrable_domain(website_domain) or website_domain,
                    value=website_domain,
                    status=domain_status,
                    evidence=(
                        f"DNS A/MX records verified for {website_domain}."
                        if website_dns_ok
                        else f"DNS records for {website_domain} not externally verified in current session."
                    ),
                    source_name="Public DNS Inspection",
                    retrieved_at=now,
                )
            )
            edges.append(
                TrustGraphEdge(
                    id="edge_website_domain",
                    source=website_node_id,
                    target=domain_node_id,
                    relationship="hosted_on_domain",
                    label="resolves to domain",
                    status=domain_status,
                    evidence=f"Registrable domain extracted: {_base_registrable_domain(website_domain)}.",
                    source_name="Domain Parser",
                )
            )

        # Shortened URL warning check (application URL != company website)
        if job.application_url and app_url_domain:
            if app_url_domain in _URL_SHORTENER_DOMAINS:
                app_node_id = "node_application_domain"
                nodes.append(
                    TrustGraphNode(
                        id=app_node_id,
                        entity_type="website_domain",
                        label=f"Shortener: {app_url_domain}",
                        value=job.application_url,
                        status="suspicious",
                        evidence=f"Application URL uses URL shortener '{app_url_domain}', obscuring final destination.",
                        source_name="URL Structural Analyzer",
                        source_url=job.application_url,
                        retrieved_at=now,
                    )
                )
                edges.append(
                    TrustGraphEdge(
                        id="edge_posting_shortener",
                        source=posting_node_id,
                        target=app_node_id,
                        relationship="redirects_through",
                        label="uses shortened link",
                        status="suspicious",
                        evidence=job.application_url,
                        source_name="URL Structural Analyzer",
                    )
                )
            elif website_domain and _base_registrable_domain(app_url_domain) != _base_registrable_domain(website_domain):
                if app_url_domain not in _ATS_EMAIL_DOMAINS:
                    app_node_id = "node_application_domain"
                    nodes.append(
                        TrustGraphNode(
                            id=app_node_id,
                            entity_type="website_domain",
                            label=app_url_domain,
                            value=job.application_url,
                            status="inconsistent",
                            evidence=(
                                f"Application domain '{app_url_domain}' differs from stated company website domain "
                                f"'{website_domain}' and is not a recognized ATS platform."
                            ),
                            source_name="Domain Consistency Analyzer",
                            source_url=job.application_url,
                            retrieved_at=now,
                        )
                    )
                    edges.append(
                        TrustGraphEdge(
                            id="edge_posting_app_domain",
                            source=posting_node_id,
                            target=app_node_id,
                            relationship="applies_on_domain",
                            label="redirects outside website",
                            status="inconsistent",
                            evidence=f"{app_url_domain} vs {website_domain}",
                            source_name="Domain Consistency Analyzer",
                        )
                    )

        # 4. Recruiter / Email / Phone / Profile Entities
        explicit_recruiter_name = (job.recruiter_name or "").strip() or None
        recruiter_name_match = _RECRUITER_NAME_RE.search(job.job_description)
        profile_match = _PROFILE_URL_RE.search(job.job_description)
        recruiter_name = explicit_recruiter_name or (
            recruiter_name_match.group(1).strip() if recruiter_name_match else None
        )

        email_domain = extract_email_domain(job.recruiter_email)
        email_base = _base_registrable_domain(email_domain)
        website_base = _base_registrable_domain(website_domain)

        if recruiter_name or job.recruiter_email or profile_match:
            recruiter_node_id = "node_recruiter"
            nodes.append(
                TrustGraphNode(
                    id=recruiter_node_id,
                    entity_type="recruiter",
                    label=recruiter_name or (job.recruiter_email.split("@")[0] if job.recruiter_email else "Listed Recruiter"),
                    value=recruiter_name or job.recruiter_email,
                    status="unverified",
                    evidence=(
                        "Recruiter contact identity is unverified — matching names or email handles alone "
                        "do not confirm employment with the organization."
                    ),
                    source_name=(
                        "Submitted Recruiter Field"
                        if explicit_recruiter_name
                        else "Submitted Job Posting"
                    ),
                    retrieved_at=now,
                )
            )
            edges.append(
                TrustGraphEdge(
                    id="edge_recruiter_company",
                    source=recruiter_node_id,
                    target=company_node_id,
                    relationship="works_for",
                    label="claims affiliation",
                    status="unverified",
                    evidence="Recruiter affiliation is claimed by the posting, not independently verified.",
                    source_name="Trust Graph Analyzer",
                )
            )

            if profile_match:
                profile_url = profile_match.group(0)
                prof_id = "node_recruiter_profile"
                nodes.append(
                    TrustGraphNode(
                        id=prof_id,
                        entity_type="public_professional_profile",
                        label="Public Profile Link",
                        value=profile_url,
                        status="unverified",
                        evidence=(
                            "Profile URL extracted from posting text; automated profile scraping "
                            "is skipped to respect platform terms and requires manual user confirmation."
                        ),
                        source_name="Extracted Text Reference",
                        source_url=profile_url,
                        retrieved_at=now,
                    )
                )
                edges.append(
                    TrustGraphEdge(
                        id="edge_profile_company",
                        source=prof_id,
                        target=company_node_id,
                        relationship="references_company",
                        label="references company (unverified)",
                        status="unverified",
                        evidence="Profile URL found in text; affiliation requires direct inspection.",
                        source_name="Text Reference Parser",
                    )
                )

        if job.recruiter_email and email_domain:
            email_node_id = "node_recruiter_email"
            email_status: TrustVerificationState = "unverified"
            email_edge_status: TrustVerificationState = "unverified"
            email_evidence = ""

            if email_domain in _DISPOSABLE_EMAIL_DOMAINS:
                email_status = "suspicious"
                email_edge_status = "suspicious"
                email_evidence = f"'{email_domain}' is a disposable/temporary email provider incompatible with legitimate recruiting."
            elif email_domain in _FREE_EMAIL_DOMAINS:
                # CRITICAL rule: Do NOT assume Gmail means fraud!
                email_status = "unverified"
                email_edge_status = "unverified"
                email_evidence = (
                    f"Uses personal webmail domain '{email_domain}'. A free email address alone does not "
                    "prove fraud, though it cannot establish corporate domain ownership."
                )
            elif email_domain in _ATS_EMAIL_DOMAINS:
                email_status = "consistent"
                email_edge_status = "consistent"
                email_evidence = f"Uses recognized applicant tracking system mail domain '{email_domain}'."
            else:
                email_dns_ok, email_dns_rec = await self.verification_client.check_domain_dns(email_domain)
                checks.append(email_dns_rec)

                matches_website = bool(website_base and email_base and email_base == website_base)
                matches_company = bool(
                    company_tokens
                    and email_base
                    and any(tok in email_base.split(".")[0] or email_base.split(".")[0] in tok for tok in company_tokens)
                )

                if website_base and not matches_website:
                    email_status = "inconsistent"
                    email_edge_status = "inconsistent"
                    email_evidence = (
                        f"Email domain '{email_domain}' differs from supplied company website domain '{website_domain}'."
                    )
                elif company_tokens and not matches_company and not website_base:
                    email_status = "inconsistent"
                    email_edge_status = "inconsistent"
                    email_evidence = (
                        f"Email domain '{email_domain}' does not visibly match company name '{company_clean}'."
                    )
                elif matches_website or matches_company:
                    email_status = "verified" if email_dns_ok else "consistent"
                    email_edge_status = email_status
                    email_evidence = (
                        f"Email domain '{email_domain}' matches corporate domain"
                        + (" and has valid DNS MX/A records." if email_dns_ok else " syntactically (live DNS not confirmed; recruiter identity still unverified).")
                    )
                else:
                    email_status = "unverified"
                    email_edge_status = "unverified"
                    email_evidence = f"Domain '{email_domain}' could not be matched to a verified corporate domain."

            nodes.append(
                TrustGraphNode(
                    id=email_node_id,
                    entity_type="recruiter_email",
                    label=job.recruiter_email,
                    value=job.recruiter_email,
                    status=email_status,
                    evidence=email_evidence,
                    source_name="Email & Domain Consistency Analyzer",
                    retrieved_at=now,
                )
            )

            source_for_email = "node_recruiter" if any(n.id == "node_recruiter" for n in nodes) else posting_node_id
            edges.append(
                TrustGraphEdge(
                    id="edge_recruiter_email_link",
                    source=source_for_email,
                    target=email_node_id,
                    relationship="contacts_via",
                    label="contacts via email",
                    status=email_status,
                    evidence=job.recruiter_email,
                    source_name="Submitted Job Posting",
                )
            )
            edges.append(
                TrustGraphEdge(
                    id="edge_email_company_domain",
                    source=email_node_id,
                    target=company_node_id,
                    relationship="uses_domain",
                    label="domain alignment",
                    status=email_edge_status,
                    evidence=email_evidence,
                    source_name="Email & Domain Consistency Analyzer",
                )
            )

        # Extract genuine phone numbers from explicit metadata or posting text
        explicit_phone = (job.recruiter_phone or "").strip() or None
        phone_matches = [explicit_phone] if explicit_phone else []
        for pm in _PHONE_RE.finditer(job.job_description):
            digits = re.sub(r"\D", "", pm.group(0))
            if 10 <= len(digits) <= 13:
                cleaned_phone = pm.group(0).strip()
                if cleaned_phone not in phone_matches:
                    phone_matches.append(cleaned_phone)
        if phone_matches:
            phone_val = phone_matches[0]
            phone_node_id = "node_phone"
            phone_source = (
                "Submitted Recruiter Phone Field"
                if explicit_phone
                else "Posting Text Extractor"
            )
            nodes.append(
                TrustGraphNode(
                    id=phone_node_id,
                    entity_type="phone_number",
                    label=phone_val,
                    value=phone_val,
                    status="unverified",
                    evidence=(
                        "Phone number supplied in form or posting text; carrier ownership cannot be verified externally."
                    ),
                    source_name=phone_source,
                    retrieved_at=now,
                )
            )
            edges.append(
                TrustGraphEdge(
                    id="edge_posting_phone",
                    source=posting_node_id,
                    target=phone_node_id,
                    relationship="uses_contact_phone",
                    label="lists phone contact",
                    status="unverified",
                    evidence=phone_val,
                    source_name=phone_source,
                )
            )

        # 5. Query Internal Community / Moderation Fraud Reports DB (Real DB Matching Only!)
        matched_reports = await self._find_matching_fraud_reports(
            company_clean=None if is_generic_company else company_clean,
            recruiter_email=job.recruiter_email,
            application_domain=app_url_domain,
        )
        checks.append(
            DataSourceRecord(
                source_name="JobSentinel Community Scam Reports Store",
                retrieved_at=now,
                verification_status="corroborated" if matched_reports else "verified",
                freshness="live internal repository query",
                notes=(
                    f"Found {len(matched_reports)} matching submitted report(s)."
                    if matched_reports
                    else "No matching community scam reports currently stored for this email, domain, or company."
                ),
            )
        )

        for idx, (rep_id, match_reason, rep_status) in enumerate(matched_reports[:3]):
            rep_node_id = f"node_fraud_report_{idx}"
            nodes.append(
                TrustGraphNode(
                    id=rep_node_id,
                    entity_type="public_fraud_report",
                    label=f"Report {rep_id} ({rep_status})",
                    value=rep_id,
                    status="suspicious",
                    evidence=match_reason,
                    source_name="JobSentinel Reports Repository",
                    retrieved_at=now,
                )
            )
            edges.append(
                TrustGraphEdge(
                    id=f"edge_report_match_{idx}",
                    source=rep_node_id,
                    target=company_node_id if not is_generic_company else posting_node_id,
                    relationship="matches_report",
                    label="corroborated by report",
                    status="suspicious",
                    evidence=match_reason,
                    source_name="JobSentinel Reports Repository",
                )
            )

        # Count edge/node trust breakdown clearly
        verified_count = sum(1 for e in edges if e.status == "verified")
        consistent_count = sum(1 for e in edges if e.status == "consistent")
        inconsistent_count = sum(1 for e in edges if e.status == "inconsistent")
        unverified_count = sum(1 for e in edges if e.status == "unverified")
        suspicious_count = sum(1 for e in edges if e.status == "suspicious")

        if suspicious_count > 0:
            summary = (
                f"Detected {suspicious_count} suspicious connection(s) and {inconsistent_count} inconsistency(ies) "
                f"across {len(nodes)} entities ({unverified_count} unverified relationship(s))."
            )
        elif inconsistent_count > 0:
            summary = (
                f"Found {inconsistent_count} domain or metadata inconsistency(ies) across {len(nodes)} entities "
                f"that warrant independent employer verification."
            )
        elif consistent_count > 0 or verified_count > 0:
            summary = (
                f"Corporate domain references align structurally ({verified_count} verified, {consistent_count} consistent), "
                f"with {unverified_count} relationship(s) unverified due to absent external registry confirmation."
            )
        else:
            summary = (
                f"Constructed {len(nodes)} entities and {len(edges)} relationships; all remain unverified "
                "until checked via official company directories."
            )

        verification_items = self._build_verification_items(
            job=job,
            now=now,
            company_clean=company_clean,
            is_generic_company=is_generic_company,
            company_tokens=company_tokens,
            website_url=website_url,
            website_domain=website_domain,
            website_status=website_status,
            email_domain=email_domain,
            email_status=email_status if job.recruiter_email and email_domain else "unverified",
            app_url_domain=app_url_domain,
            phone_matches=phone_matches,
            matched_reports=matched_reports,
        )

        return RecruitmentTrustGraphResult(
            summary=summary,
            nodes=nodes,
            edges=edges,
            verified_count=verified_count,
            consistent_count=consistent_count,
            inconsistent_count=inconsistent_count,
            unverified_count=unverified_count,
            suspicious_count=suspicious_count,
            verification_checks=checks,
            verification_items=verification_items,
        )

    @staticmethod
    def _build_verification_items(
        *,
        job: JobAnalysisRequest,
        now: datetime,
        company_clean: str,
        is_generic_company: bool,
        company_tokens: List[str],
        website_url: Optional[str],
        website_domain: Optional[str],
        website_status: TrustVerificationState,
        email_domain: Optional[str],
        email_status: TrustVerificationState,
        app_url_domain: Optional[str],
        phone_matches: List[str],
        matched_reports: List[Tuple[str, str, str]],
    ) -> List[RecruiterVerificationItem]:
        """Produce 4 concise, plain-language verification cards without fabricating certainty."""
        # A. Company identity
        if matched_reports:
            company_item = RecruiterVerificationItem(
                key="company_identity",
                label="Company identity",
                value=None if is_generic_company else company_clean,
                status="Suspicious",
                explanation="Submitted community scam reports match details listed for this employer.",
                source_name="JobSentinel Community Scam Reports Store",
                verified_at=now,
            )
        elif is_generic_company:
            company_item = RecruiterVerificationItem(
                key="company_identity",
                label="Company identity",
                value=None,
                status="Not checked",
                explanation="No specific company name was provided, so employer identity could not be checked.",
                source_name="Submitted Job Posting",
                verified_at=None,
            )
        elif website_status == "verified" and company_tokens:
            company_item = RecruiterVerificationItem(
                key="company_identity",
                label="Company identity",
                value=company_clean,
                status="Consistent",
                explanation="Listed website matches the employer name, though official company registration could not be confirmed.",
                source_name="Public DNS & Domain Check",
                verified_at=now,
            )
        else:
            company_item = RecruiterVerificationItem(
                key="company_identity",
                label="Company identity",
                value=company_clean,
                status="Unverified",
                explanation="Company registration could not be independently confirmed from public registries.",
                source_name="Public Corporate Registry Check",
                verified_at=now,
            )

        # B. Recruiter email
        if not job.recruiter_email or not email_domain:
            email_item = RecruiterVerificationItem(
                key="recruiter_email",
                label="Recruiter email",
                value=None,
                status="Not checked",
                explanation="No recruiter email address was provided.",
                source_name="Submitted Job Posting",
                verified_at=None,
            )
        elif email_domain in _DISPOSABLE_EMAIL_DOMAINS:
            email_item = RecruiterVerificationItem(
                key="recruiter_email",
                label="Recruiter email",
                value=job.recruiter_email,
                status="Suspicious",
                explanation=f"Recruiter email uses disposable provider '{email_domain}', which is incompatible with standard corporate hiring.",
                source_name="Disposable Email Filter",
                verified_at=now,
            )
        elif email_domain in _FREE_EMAIL_DOMAINS:
            email_item = RecruiterVerificationItem(
                key="recruiter_email",
                label="Recruiter email",
                value=job.recruiter_email,
                status="Unverified",
                explanation="Recruiter uses a personal email address. Corporate ownership could not be established.",
                source_name="Email Domain Check",
                verified_at=now,
            )
        elif email_domain in _ATS_EMAIL_DOMAINS:
            email_item = RecruiterVerificationItem(
                key="recruiter_email",
                label="Recruiter email",
                value=job.recruiter_email,
                status="Consistent",
                explanation=f"Recruiter email routes through recognized hiring platform '{email_domain}'.",
                source_name="ATS Domain Registry",
                verified_at=now,
            )
        elif email_status == "verified":
            email_item = RecruiterVerificationItem(
                key="recruiter_email",
                label="Recruiter email",
                value=job.recruiter_email,
                status="Verified",
                explanation=f"Recruiter email domain '{email_domain}' matches the corporate domain and passed DNS verification.",
                source_name="Public DNS Inspection",
                verified_at=now,
            )
        elif email_status == "consistent":
            email_item = RecruiterVerificationItem(
                key="recruiter_email",
                label="Recruiter email",
                value=job.recruiter_email,
                status="Consistent",
                explanation=f"Company website domain matches the recruiter email domain ('{email_domain}').",
                source_name="Domain Consistency Analyzer",
                verified_at=now,
            )
        elif email_status == "inconsistent":
            email_item = RecruiterVerificationItem(
                key="recruiter_email",
                label="Recruiter email",
                value=job.recruiter_email,
                status="Suspicious",
                explanation=f"Recruiter email domain '{email_domain}' differs from the stated company details; verify whether a staffing partner is authorized.",
                source_name="Domain Consistency Analyzer",
                verified_at=now,
            )
        else:
            email_item = RecruiterVerificationItem(
                key="recruiter_email",
                label="Recruiter email",
                value=job.recruiter_email,
                status="Unverified",
                explanation=f"Email domain '{email_domain}' could not be matched to a verified employer domain.",
                source_name="Email Domain Check",
                verified_at=now,
            )

        # C. Company website
        if not website_url:
            website_item = RecruiterVerificationItem(
                key="company_website",
                label="Company website",
                value=None,
                status="Not checked",
                explanation="No company website URL was provided. Missing website details alone do not prove fraud.",
                source_name="Submitted Job Posting",
                verified_at=None,
            )
        elif website_status == "verified":
            website_item = RecruiterVerificationItem(
                key="company_website",
                label="Company website",
                value=website_url,
                status="Verified",
                explanation=f"Website domain '{website_domain}' resolves publicly and matches the stated employer name.",
                source_name="Public Web & DNS Check",
                verified_at=now,
            )
        elif website_status == "consistent":
            website_item = RecruiterVerificationItem(
                key="company_website",
                label="Company website",
                value=website_url,
                status="Consistent",
                explanation=f"Listed website domain '{website_domain}' aligns with the stated company name.",
                source_name="Domain Consistency Analyzer",
                verified_at=now,
            )
        elif website_status == "inconsistent":
            website_item = RecruiterVerificationItem(
                key="company_website",
                label="Company website",
                value=website_url,
                status="Suspicious",
                explanation=f"Listed website domain '{website_domain}' does not match the stated company name.",
                source_name="Domain Consistency Analyzer",
                verified_at=now,
            )
        else:
            website_item = RecruiterVerificationItem(
                key="company_website",
                label="Company website",
                value=website_url,
                status="Unverified",
                explanation=f"Listed website '{website_domain}' could not be independently confirmed online.",
                source_name="Public Web Check",
                verified_at=now,
            )

        # D. Contact and communication consistency
        website_base = _base_registrable_domain(website_domain)
        app_base = _base_registrable_domain(app_url_domain)
        channel_val = (job.communication_channel or "").strip().lower()
        contact_val = job.application_url or (phone_matches[0] if phone_matches else None) or (
            job.communication_channel if channel_val else None
        )

        app_differs_from_site = bool(
            website_base
            and app_base
            and app_base != website_base
            and app_url_domain not in _ATS_EMAIL_DOMAINS
        )

        if matched_reports:
            contact_status: RecruiterCheckStatus = "Suspicious"
            contact_explanation = "Contact details match one or more community fraud reports on file."
            contact_source = "JobSentinel Community Scam Reports Store"
            contact_time: Optional[datetime] = now
        elif app_url_domain and app_url_domain in _URL_SHORTENER_DOMAINS:
            contact_status = "Suspicious"
            contact_explanation = f"Application link uses a URL shortener ('{app_url_domain}') that hides the final destination."
            contact_source = "URL Structural Analyzer"
            contact_time = now
        elif channel_val in {"whatsapp", "telegram", "signal", "whatsapp_telegram"}:
            contact_status = "Suspicious"
            contact_explanation = "Hiring communication relies on an informal messaging app rather than an official corporate portal."
            contact_source = "Applicant Input / Channel Check"
            contact_time = now
        elif app_differs_from_site:
            contact_status = "Suspicious"
            contact_explanation = f"Application link domain '{app_url_domain}' differs from the listed company website '{website_domain}'."
            contact_source = "Domain Consistency Analyzer"
            contact_time = now
        elif email_status in {"verified", "consistent"} and (
            website_status in {"verified", "consistent"} or (app_url_domain in _ATS_EMAIL_DOMAINS) or not job.application_url
        ):
            contact_status = "Consistent"
            contact_explanation = "Email domain, company domain, and application channel align without conflicting links."
            contact_source = "Contact Consistency Analyzer"
            contact_time = now
        elif not contact_val and not job.recruiter_email:
            contact_status = "Not checked"
            contact_explanation = "No application link, phone number, or recruiter contact details were supplied to cross-check."
            contact_source = "Submitted Job Posting"
            contact_time = None
        else:
            contact_status = "Unverified"
            contact_explanation = "Listed contact or phone details cannot be verified against an official company portal."
            contact_source = "Contact Consistency Analyzer"
            contact_time = now

        contact_item = RecruiterVerificationItem(
            key="contact_consistency",
            label="Contact and communication consistency",
            value=contact_val,
            status=contact_status,
            explanation=contact_explanation,
            source_name=contact_source,
            verified_at=contact_time,
        )

        return [company_item, email_item, website_item, contact_item]

    async def _find_matching_fraud_reports(
        self,
        *,
        company_clean: Optional[str],
        recruiter_email: Optional[str],
        application_domain: Optional[str],
    ) -> List[Tuple[str, str, str]]:
        try:
            _, reports, _ = await self.report_repo.list_reports(limit=200)
        except Exception:
            return []

        matches: List[Tuple[str, str, str]] = []
        target_company = company_clean.lower() if company_clean else None
        target_email = recruiter_email.lower() if recruiter_email else None

        for report in reports:
            rep_status = (report.status or "submitted").lower()
            if rep_status in {"dismissed", "rejected"}:
                continue

            reasons: List[str] = []
            if target_email and report.recruiter_email and report.recruiter_email.lower() == target_email:
                reasons.append(f"Matching recruiter email '{report.recruiter_email}'")
            if target_company and report.company_name and report.company_name.lower() == target_company:
                reasons.append(f"Matching company name '{report.company_name}'")
            rep_app_domain = extract_url_domain(report.application_url)
            if application_domain and rep_app_domain and rep_app_domain == application_domain and application_domain not in _URL_SHORTENER_DOMAINS:
                reasons.append(f"Matching application domain '{rep_app_domain}'")

            if reasons:
                matches.append(
                    (
                        report.report_id,
                        f"{'; '.join(reasons)} in report '{report.job_title}'.",
                        report.status,
                    )
                )
        return matches
