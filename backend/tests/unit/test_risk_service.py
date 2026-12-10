"""Unit tests for deterministic heuristic risk indicator detection."""

from app.schemas.job import JobAnalysisRequest
from app.services.risk_service import RiskService


def test_detects_fees_deposits_email_and_pii_requests() -> None:
    job = JobAnalysisRequest(
        job_title="Remote Data Entry Clerk",
        company_name="Confidential",
        job_description=(
            "No interview required! Easy typing job from home just 1-2 hours a day. "
            "Candidates must pay a refundable security deposit and registration fee of $40 "
            "via UPI, and submit your Aadhaar and bank account details on WhatsApp."
        ),
        recruiter_email="recruiter.desk99@gmail.com",
        salary="$4000/week",
        location="Remote",
        employment_type="Part-time",
        experience_required="No experience required",
        application_url="http://bit.ly/apply-fast-now",
    )
    result = RiskService().analyze(job)

    assert result.risk_score >= 65
    codes = {ind.code for ind in result.indicators}
    assert "REGISTRATION_FEE_MENTION" in codes
    assert "SECURITY_DEPOSIT_MENTION" in codes
    assert "MISSING_COMPANY_INFO" in codes
    assert "FREEMAIL_RECRUITER_EMAIL" in codes
    assert "SENSITIVE_PII_UPFRONT" in codes
    assert "UNUSUAL_MESSAGING_CHANNEL" in codes
    assert "SHORTENED_APPLICATION_URL" in codes
    assert "INSECURE_HTTP_APPLICATION_URL" in codes
    assert all(ind.is_verified_fact is False for ind in result.indicators)


def test_legitimate_job_triggers_no_indicators() -> None:
    job = JobAnalysisRequest(
        job_title="Backend Software Engineering Intern",
        company_name="Acme Cloud Systems",
        job_description=(
            "Join our platform engineering team to build Python and FastAPI microservices. "
            "You will participate in code reviews and write automated Pytest suites."
        ),
        recruiter_email="careers@acmecloud.com",
        salary="$28/hour",
        location="Bengaluru, India (Hybrid)",
        employment_type="Internship",
        experience_required="0-1 years",
        application_url="https://acmecloud.com/careers/backend-intern",
    )
    result = RiskService().analyze(job)

    assert result.risk_score == 0
    assert result.indicators == []
