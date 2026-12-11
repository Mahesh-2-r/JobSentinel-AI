"""Integration tests for job posting analysis endpoints and validation."""

from tests.conftest import make_test_client


def test_valid_legitimate_job_analysis() -> None:
    payload = {
        "job_title": "Backend Software Engineering Intern",
        "company_name": "Acme Cloud Systems",
        "job_description": (
            "Join our platform engineering team to build Python and FastAPI microservices. "
            "You will participate in code reviews, write automated Pytest suites, and shadow "
            "senior engineers during weekly architecture discussions."
        ),
        "recruiter_email": "careers@acmecloud.com",
        "salary": "$28/hour",
        "location": "Bengaluru, India (Hybrid)",
        "employment_type": "Internship",
        "experience_required": "0-1 years",
        "application_url": "https://acmecloud.com/careers/backend-intern",
    }
    with make_test_client() as client:
        res = client.post("/api/v1/analyze", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert data["analysis_id"].startswith("ana_")
        assert data["job_title"] == payload["job_title"]
        assert data["prediction"] == "Genuine"
        assert data["risk_level"] == "Low"
        assert 0 <= data["fraud_risk_score"] < 30
        assert data["suspicious_indicators"] == []
        assert data["model_info"]["is_demo_fallback"] is True
        assert data["model_info"]["raw_model_score"] is None
        assert data["storage_mode"] == "in_memory"

        get_res = client.get(f"/api/v1/analyze/{data['analysis_id']}")
        assert get_res.status_code == 200
        get_res = client.get(f"/api/v1/analyze/{data['analysis_id']}")
        assert get_res.status_code == 200
        assert get_res.json()["analysis_id"] == data["analysis_id"]

        del_res = client.delete(f"/api/v1/analyze/{data['analysis_id']}")
        assert del_res.status_code == 200
        assert del_res.json()["deleted"] is True
        assert client.get(f"/api/v1/analyze/{data['analysis_id']}").status_code == 404


def test_missing_required_fields_returns_422() -> None:
    with make_test_client() as client:
        res = client.post("/api/v1/analyze", json={"company_name": "Acme"})
    assert res.status_code == 422
    assert res.json()["error"] == "validation_error"


def test_empty_job_description_returns_422() -> None:
    with make_test_client() as client:
        res = client.post(
            "/api/v1/analyze",
            json={"job_title": "Software Intern", "job_description": "   \n  "},
        )
    assert res.status_code == 422
    assert res.json()["error"] == "validation_error"


def test_invalid_email_and_ssrf_url_rejected() -> None:
    with make_test_client() as client:
        bad_email_res = client.post(
            "/api/v1/analyze",
            json={
                "job_title": "Software Intern",
                "job_description": "Build web applications with our product engineering team.",
                "recruiter_email": "not-a-valid-email",
            },
        )
        assert bad_email_res.status_code == 422

        ssrf_localhost_res = client.post(
            "/api/v1/analyze",
            json={
                "job_title": "Software Intern",
                "job_description": "Build web applications with our product engineering team.",
                "application_url": "http://127.0.0.1:8080/internal-admin",
            },
        )
        assert ssrf_localhost_res.status_code == 422

        ssrf_metadata_res = client.post(
            "/api/v1/analyze",
            json={
                "job_title": "Software Intern",
                "job_description": "Build web applications with our product engineering team.",
                "application_url": "http://169.254.169.254/latest/meta-data/",
            },
        )
        assert ssrf_metadata_res.status_code == 422


def test_get_nonexistent_analysis_returns_404() -> None:
    with make_test_client() as client:
        res = client.get("/api/v1/analyze/ana_doesnotexist123")
    assert res.status_code == 404


def test_raw_text_analysis_endpoint() -> None:
    raw_payload = {
        "raw_text": (
            "Job Title: Remote Data Entry Intern\n"
            "Urgent hiring immediate joining! Work from home 1-2 hours a day and earn $4500/week.\n"
            "Contact us via WhatsApp or email hr.fastcash@gmail.com and pay a $50 registration fee."
        ),
        "source_hint": "WhatsApp",
    }
    with make_test_client() as client:
        res = client.post("/api/v1/analyze/text", json=raw_payload)
    assert res.status_code == 200
    body = res.json()
    assert body["prediction"] == "Potentially Fraudulent"
    assert body["risk_level"] == "High"
    assert body["fraud_risk_score"] >= 65
    assert len(body["suspicious_indicators"]) >= 3
    assert "not independently verified facts" in body["verification_boundary_note"].lower()
