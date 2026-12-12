"""Integration tests for Salary Reality Check, Recruitment Trust Graph, and Scam Evidence Breakdown."""

from tests.conftest import make_test_client


def test_01_realistic_salary_and_consistent_company() -> None:
    payload = {
        "job_title": "Backend Software Engineer",
        "company_name": "Northstar Cloud Systems",
        "company_website": "https://northstarcloud.example.com",
        "recruiter_email": "talent@northstarcloud.example.com",
        "application_url": "https://northstarcloud.example.com/careers/backend",
        "salary": "$135,000 / year",
        "salary_period": "annually",
        "working_hours_per_week": 40,
        "location": "Austin, TX, United States",
        "work_mode": "hybrid",
        "employment_type": "Full-time",
        "experience_required": "3 years",
        "industry": "Technology",
        "required_skills": ["Python", "FastAPI", "PostgreSQL"],
        "job_description": (
            "Join our backend team building APIs and distributed services. "
            "Selection includes a take-home review and two technical interviews."
        ),
    }
    with make_test_client() as client:
        res = client.post("/api/v1/analyze", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert data["prediction"] == "Genuine"
        assert data["risk_level"] == "Low"
        assert data["salary_reality"]["status"] == "Within Expected Range"
        assert data["salary_reality"]["benchmark"]["source_name"]
        assert data["salary_reality"]["benchmark"]["collection_date"]
        assert data["trust_graph"]["consistent_count"] >= 1
        assert data["scam_evidence"]["direct_evidence_count"] == 0

        # Verify scan history endpoint preserves extended intelligence outputs
        fetched = client.get(f"/api/v1/analyze/{data['analysis_id']}")
        assert fetched.status_code == 200
        fetched_json = fetched.json()
        assert fetched_json["salary_reality"]["status"] == "Within Expected Range"
        assert len(fetched_json["trust_graph"]["nodes"]) == len(data["trust_graph"]["nodes"])


def test_02_unusually_high_salary_no_experience_required() -> None:
    payload = {
        "job_title": "Data Entry Keyer",
        "company_name": "Apex Staffing Group",
        "company_website": "https://apexstaffing.example.com",
        "recruiter_email": "jobs@apexstaffing.example.com",
        "salary": "$180,000 / year",
        "location": "Remote, United States",
        "employment_type": "Full-time",
        "experience_required": "No experience required",
        "working_hours_per_week": 10,
        "job_description": "Handle routine spreadsheet formatting for 10 hours per week.",
    }
    with make_test_client() as client:
        res = client.post("/api/v1/analyze", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert data["salary_reality"]["status"] == "Unusually High"
        assert len(data["salary_reality"]["anomaly_indicators"]) >= 1
        cats = [item["category"] for item in data["scam_evidence"]["items"]]
        assert "Misleading salary promises" in cats


def test_03_upfront_registration_fee_detected() -> None:
    payload = {
        "job_title": "Junior Support Associate",
        "company_name": "Metro Solutions",
        "salary": "₹25,000 / month",
        "location": "Pune, India",
        "job_description": (
            "Candidates must pay a registration fee of ₹1,500 via UPI before receiving their onboarding slot."
        ),
    }
    with make_test_client() as client:
        res = client.post("/api/v1/analyze", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert data["prediction"] == "Potentially Fraudulent"
        assert data["scam_evidence"]["direct_evidence_count"] >= 1
        fee_items = [
            i for i in data["scam_evidence"]["items"] if i["category"] == "Financial recruitment fraud"
        ]
        assert len(fee_items) >= 1
        assert any(i["severity"] == "Critical" for i in fee_items)
        assert "AVOID ALL PAYMENTS" in data["recommended_actions"]["payment_guidance"]


def test_04_personal_email_not_treated_as_fraud_proof() -> None:
    payload = {
        "job_title": "Frontend React Developer",
        "company_name": "Harborview Digital",
        "company_website": "https://harborviewdigital.example.com",
        "recruiter_email": "founder.harborview@gmail.com",
        "salary": "$95,000 / year",
        "location": "Seattle, WA, United States",
        "employment_type": "Full-time",
        "experience_required": "2 years",
        "job_description": (
            "Small product studio hiring a React developer for UI architecture. "
            "Interview consists of portfolio walkthrough and technical pairing session."
        ),
    }
    with make_test_client() as client:
        res = client.post("/api/v1/analyze", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert data["prediction"] == "Genuine"
        assert data["fraud_risk_score"] < 45
        email_node = next(
            n for n in data["trust_graph"]["nodes"] if n["entity_type"] == "recruiter_email"
        )
        assert email_node["status"] == "unverified"
        assert "does not prove fraud" in email_node["evidence"].lower()


def test_05_company_domain_mismatch_flagged_inconsistent() -> None:
    payload = {
        "job_title": "Data Analyst",
        "company_name": "Evergreen FinTech Corp",
        "company_website": "https://evergreenfintech.example.com",
        "recruiter_email": "hr@completelyunrelateddomain.example.com",
        "salary": "$85,000 / year",
        "location": "New York, United States",
        "job_description": "Analyze transactional risk metrics and build SQL reporting pipelines.",
    }
    with make_test_client() as client:
        res = client.post("/api/v1/analyze", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert data["trust_graph"]["inconsistent_count"] >= 1
        email_node = next(
            n for n in data["trust_graph"]["nodes"] if n["entity_type"] == "recruiter_email"
        )
        assert email_node["status"] == "inconsistent"


def test_06_missing_company_website_not_treated_as_fraud() -> None:
    payload = {
        "job_title": "Operations Analyst",
        "company_name": "Solstice Logistics",
        "recruiter_email": "talent@solsticelogistics.example.com",
        "salary": "₹6,00,000 / year",
        "location": "Bengaluru, India",
        "experience_required": "1 year",
        "job_description": "Coordinate vendor schedules and audit fulfillment metrics.",
    }
    with make_test_client() as client:
        res = client.post("/api/v1/analyze", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert data["prediction"] == "Genuine"
        assert not any(
            n["entity_type"] == "company_website" for n in data["trust_graph"]["nodes"]
        )
        assert any(
            chk["source_name"] == "Company Website Verification"
            and chk["verification_status"] == "unverified"
            for chk in data["trust_graph"]["verification_checks"]
        )


def test_07_premature_identity_document_request() -> None:
    payload = {
        "job_title": "Customer Onboarding Associate",
        "company_name": "SwiftPay Desk",
        "location": "Mumbai, India",
        "job_description": (
            "To schedule your profile review, submit your Aadhaar card, PAN card, "
            "and bank passbook photo immediately via email."
        ),
    }
    with make_test_client() as client:
        res = client.post("/api/v1/analyze", json=payload)
        assert res.status_code == 200
        data = res.json()
        id_items = [i for i in data["scam_evidence"]["items"] if i["category"] == "Identity theft"]
        assert len(id_items) >= 1
        assert any(i["signal_type"] == "direct_evidence" for i in id_items)


def test_08_fake_internship_with_training_fee() -> None:
    payload = {
        "job_title": "Software Engineering Intern",
        "company_name": "CampusLaunch Programs",
        "employment_type": "Internship",
        "salary": "Unpaid / ₹5,000 stipend after fee",
        "location": "Hyderabad, India",
        "job_description": (
            "Apply for our certified internship. Pay a mandatory ₹2,500 training fee "
            "and certification charge to receive your offer letter."
        ),
    }
    with make_test_client() as client:
        res = client.post("/api/v1/analyze", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert data["prediction"] == "Potentially Fraudulent"
        intern_items = [
            i for i in data["scam_evidence"]["items"] if i["category"] == "Financial recruitment fraud"
        ]
        assert len(intern_items) == 1
        assert intern_items[0]["severity"] == "Critical"


def test_09_incomplete_posting_insufficient_evidence() -> None:
    payload = {
        "job_title": "Marine Robotics Researcher",
        "job_description": "Assisting lab engineers with weekly field testing and documentation.",
    }
    with make_test_client() as client:
        res = client.post("/api/v1/analyze", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert data["prediction"] == "Genuine"
        assert data["risk_level"] == "Low"
        assert data["salary_reality"]["status"] == "Insufficient Benchmark Data"
        assert data["salary_reality"]["benchmark"] is None
        assert "advertised_salary" in data["salary_reality"]["missing_inputs"]


def test_10_legitimate_high_senior_salary_not_flagged_as_fraud() -> None:
    payload = {
        "job_title": "Staff Machine Learning Engineer",
        "company_name": "Helios Cloud Technologies",
        "company_website": "https://helioscloud.example.com",
        "recruiter_email": "engineering-hiring@helioscloud.example.com",
        "application_url": "https://helioscloud.example.com/careers/staff-ml",
        "salary": "$215,000 / year",
        "salary_period": "annually",
        "working_hours_per_week": 40,
        "location": "San Francisco, CA, United States",
        "work_mode": "hybrid",
        "employment_type": "Full-time",
        "experience_required": "8+ years",
        "industry": "Technology",
        "required_skills": ["PyTorch", "Distributed Systems", "MLOps"],
        "job_description": (
            "Lead core ML platform architecture across production ranking models. "
            "Hiring process includes technical phone screen, architecture deep-dive, "
            "and panel interviews with senior engineering leadership."
        ),
    }
    with make_test_client() as client:
        res = client.post("/api/v1/analyze", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert data["prediction"] == "Genuine"
        assert data["risk_level"] == "Low"
        assert data["fraud_risk_score"] < 30
        assert data["salary_reality"]["status"] in {
            "Within Expected Range",
            "Above Typical Range",
        }
        assert "never classifies a posting as fraudulent" in data["salary_reality"]["explanation"].lower()


def test_benchmarks_metadata_endpoint() -> None:
    with make_test_client() as client:
        res = client.get("/api/v1/analyze/benchmarks")
        assert res.status_code == 200
        body = res.json()
        assert body["benchmark_count"] >= 10
        assert "external_verification" in body


def test_11_section8_legitimate_internship() -> None:
    payload = {
        "job_title": "Software Engineering Intern",
        "company_name": "Kestrel Systems",
        "company_website": "https://kestrelsyst.example.com",
        "recruiter_email": "university-hiring@kestrelsyst.example.com",
        "employment_type": "Internship",
        "industry": "Technology",
        "location": "Bengaluru, India",
        "salary": "₹25,000 / month",
        "salary_period": "monthly",
        "asked_for_fee": "no",
        "identity_docs_requested": "no",
        "interview_conducted": "yes_technical",
        "guaranteed_employment": "no",
        "job_description": (
            "6-month paid software engineering internship working on Python APIs and unit tests. "
            "Candidates complete one coding assignment and two engineering interviews."
        ),
    }
    with make_test_client() as client:
        res = client.post("/api/v1/analyze", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert data["model_assessment"]["assessment_tier"] == "Low concern"
        assert data["salary_reality"]["simple_assessment"] == "Within expected range"
        assert data["scam_evidence"]["direct_evidence_count"] == 0
        assert len(data["trust_graph"]["verification_items"]) == 4


def test_12_section8_registration_fee_and_unrealistic_salary() -> None:
    payload = {
        "job_title": "Data Entry Operator",
        "company_name": "QuickCash Careers",
        "location": "Delhi, India",
        "salary": "₹1,20,000 / month",
        "salary_period": "monthly",
        "experience_required": "No experience required",
        "job_description": (
            "Work from phone for simple typing work and earn ₹1,20,000 per month with no interview needed. "
            "Candidates must pay a registration fee of ₹1,500 via UPI before receiving offer details."
        ),
    }
    with make_test_client() as client:
        res = client.post("/api/v1/analyze", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert data["model_assessment"]["assessment_tier"] == "High concern"
        cats = {item["category"] for item in data["scam_evidence"]["items"]}
        assert "Financial recruitment fraud" in cats
        assert "Misleading salary promises" in cats


def test_13_section8_personal_email_without_other_red_flags() -> None:
    payload = {
        "job_title": "Backend Software Engineer",
        "company_name": "Banyan Studio",
        "recruiter_email": "hiring.banyan@gmail.com",
        "location": "Pune, India",
        "salary": "₹60,000 / month",
        "salary_period": "monthly",
        "experience_required": "1 year",
        "job_description": (
            "Early-stage engineering studio seeking a Python/FastAPI developer. "
            "Hiring involves portfolio review, pairing challenge, and founder chat."
        ),
    }
    with make_test_client() as client:
        res = client.post("/api/v1/analyze", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert data["model_assessment"]["assessment_tier"] == "Low concern"
        assert data["scam_evidence"]["direct_evidence_count"] == 0
        email_check = next(
            item for item in data["trust_graph"]["verification_items"] if item["key"] == "recruiter_email"
        )
        assert email_check["status"] == "Unverified"
        assert "personal email" in email_check["explanation"].lower()


def test_14_section8_missing_company_and_salary_insufficient_info() -> None:
    payload = {
        "job_title": "Project Coordinator",
        "job_description": "Coordinate team meetings, project schedules, and stakeholder notes.",
    }
    with make_test_client() as client:
        res = client.post("/api/v1/analyze", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert data["fraud_risk_score"] == 0
        assert data["model_assessment"]["assessment_tier"] == "Insufficient information"
        assert data["model_assessment"]["is_insufficient_evidence"] is True
        assert data["salary_reality"]["simple_assessment"] == "Insufficient market data"
        assert data["scam_evidence"]["direct_evidence_count"] == 0
        assert data["scam_evidence"]["suspicious_indicator_count"] == 0
        assert data["scam_evidence"]["missing_info_count"] >= 2


def test_15_section8_deduplicated_applicant_and_posting_fee_incident() -> None:
    payload = {
        "job_title": "Operations Trainee",
        "company_name": "Vanguard Recruiters",
        "employment_type": "Internship",
        "location": "Mumbai, India",
        "asked_for_fee": "yes",
        "job_description": (
            "Join our paid internship training program. Applicants must submit a mandatory "
            "registration fee of ₹2,000 before training access."
        ),
    }
    with make_test_client() as client:
        res = client.post("/api/v1/analyze", json=payload)
        assert res.status_code == 200
        data = res.json()
        fee_items = [
            item
            for item in data["scam_evidence"]["items"]
            if item.get("incident_key") == "fee_request"
        ]
        assert len(fee_items) == 1
        assert fee_items[0]["applicant_reported"] is True
        assert "Job posting text & Applicant input" in (fee_items[0].get("source_summary") or "")
        assert "posting_text_and_applicant_input" == fee_items[0]["detection_source"]


