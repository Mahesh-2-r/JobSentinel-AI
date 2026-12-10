"""Comprehensive tests for job analysis, risk rules, ML fallback, dashboard, and reports."""

from pathlib import Path

import joblib
import pandas as pd
from fastapi.testclient import TestClient
from sklearn.compose import ColumnTransformer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

from app.core.config import Settings
from app.main import create_app


def _make_client(**setting_overrides) -> TestClient:
    defaults = {"ML_MODEL_PATH": "", "MONGODB_URI": ""}
    defaults.update(setting_overrides)
    app = create_app(Settings(**defaults))
    return TestClient(app)


class TestJobAnalysisValidation:
    """Tests for valid submissions, missing fields, empty descriptions, and SSRF checks."""

    def test_valid_legitimate_job_analysis(self) -> None:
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
        with _make_client() as client:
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

            # Retrieve stored analysis by ID
            get_res = client.get(f"/api/v1/analyze/{data['analysis_id']}")
            assert get_res.status_code == 200
            assert get_res.json()["analysis_id"] == data["analysis_id"]

    def test_missing_required_fields_returns_422(self) -> None:
        with _make_client() as client:
            res = client.post("/api/v1/analyze", json={"company_name": "Acme"})
        assert res.status_code == 422
        assert res.json()["error"] == "validation_error"

    def test_empty_job_description_returns_422(self) -> None:
        with _make_client() as client:
            res = client.post(
                "/api/v1/analyze",
                json={"job_title": "Software Intern", "job_description": "   \n  "},
            )
        assert res.status_code == 422
        assert res.json()["error"] == "validation_error"

    def test_invalid_email_and_ssrf_url_rejected(self) -> None:
        with _make_client() as client:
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

    def test_get_nonexistent_analysis_returns_404(self) -> None:
        with _make_client() as client:
            res = client.get("/api/v1/analyze/ana_doesnotexist123")
        assert res.status_code == 404

    def test_raw_text_analysis_endpoint(self) -> None:
        raw_payload = {
            "raw_text": (
                "Job Title: Remote Data Entry Intern\n"
                "Urgent hiring immediate joining! Work from home 1-2 hours a day and earn $4500/week.\n"
                "Contact us via WhatsApp or email hr.fastcash@gmail.com and pay a $50 registration fee."
            ),
            "source_hint": "WhatsApp",
        }
        with _make_client() as client:
            res = client.post("/api/v1/analyze/text", json=raw_payload)
        assert res.status_code == 200
        body = res.json()
        assert body["prediction"] == "Potentially Fraudulent"
        assert body["risk_level"] == "High"
        assert body["fraud_risk_score"] >= 65
        assert len(body["suspicious_indicators"]) >= 3


class TestRiskIndicatorDetection:
    """Tests ensuring each fraud pattern family is accurately flagged."""

    def test_detects_fees_deposits_email_and_pii_requests(self) -> None:
        fraudulent_job = {
            "job_title": "Remote Data Entry Clerk",
            "company_name": "Confidential",
            "job_description": (
                "No interview required! Easy typing job from home just 1-2 hours a day. "
                "Candidates must pay a refundable security deposit and registration fee of $40 "
                "via UPI, and submit your Aadhaar and bank account details on WhatsApp."
            ),
            "recruiter_email": "recruiter.desk99@gmail.com",
            "salary": "$4000/week",
            "location": "Remote",
            "employment_type": "Part-time",
            "experience_required": "No experience required",
            "application_url": "http://bit.ly/apply-fast-now",
        }
        with _make_client() as client:
            res = client.post("/api/v1/analyze", json=fraudulent_job)
        assert res.status_code == 200
        data = res.json()
        assert data["prediction"] == "Potentially Fraudulent"
        assert data["risk_level"] == "High"
        assert data["fraud_risk_score"] >= 65

        codes = {ind["code"] for ind in data["suspicious_indicators"]}
        assert "REGISTRATION_FEE_MENTION" in codes
        assert "SECURITY_DEPOSIT_MENTION" in codes
        assert "MISSING_COMPANY_INFO" in codes
        assert "FREEMAIL_RECRUITER_EMAIL" in codes
        assert "SENSITIVE_PII_UPFRONT" in codes
        assert "UNUSUAL_MESSAGING_CHANNEL" in codes
        assert "SHORTENED_APPLICATION_URL" in codes
        assert "INSECURE_HTTP_APPLICATION_URL" in codes

        # Clearly distinguish warning signs from independently verified facts
        assert all(
            ind["is_verified_fact"] is False for ind in data["suspicious_indicators"]
        )
        assert "not independently verified facts" in data["verification_boundary_note"].lower()


class TestMLIntegrationAndFallback:
    """Tests for missing/corrupt ML model fallback and real Scikit-learn pipeline loading."""

    def test_missing_model_file_uses_demo_fallback_safely(self) -> None:
        with _make_client(ML_MODEL_PATH="models/does_not_exist.joblib") as client:
            health = client.get("/health").json()
            assert health["ml_model"]["model_status"] == "demo_fallback"
            assert health["ml_model"]["is_demo_fallback"] is True

            res = client.post(
                "/api/v1/analyze",
                json={
                    "job_title": "Python Developer",
                    "company_name": "Northwind Labs",
                    "job_description": "Develop backend APIs and maintain PostgreSQL schemas.",
                    "recruiter_email": "jobs@northwindlabs.com",
                },
            )
            assert res.status_code == 200
            body = res.json()
            assert body["model_status"] == "demo_fallback"
            assert body["explainability"]["method"] == "heuristic_rule_attribution"

    def test_corrupt_model_file_does_not_crash_backend(self, tmp_path: Path) -> None:
        bad_file = tmp_path / "corrupt_model.joblib"
        bad_file.write_text("not a valid pickle or joblib file", encoding="utf-8")

        with _make_client(ML_MODEL_PATH=str(bad_file)) as client:
            health = client.get("/health").json()
            assert health["status"] == "healthy"
            assert health["ml_model"]["model_status"] == "error_fallback"
            assert health["ml_model"]["is_demo_fallback"] is True

    def test_loaded_sklearn_pipeline_runs_inference_with_exact_features(
        self, tmp_path: Path
    ) -> None:
        # Train a tiny Scikit-learn pipeline using canonical Kaggle column names
        train_df = pd.DataFrame(
            {
                "title": [
                    "Senior Backend Engineer",
                    "Data Scientist",
                    "Work From Home Pay Registration Fee",
                    "Earn Cash Fast Security Deposit",
                ],
                "description": [
                    "Build scalable Python services with unit tests and CI/CD pipelines.",
                    "Analyze telemetry datasets using pandas and scikit-learn models.",
                    "Pay registration fee via telegram and earn $5000 weekly no interview.",
                    "Send upfront security deposit via gift card for guaranteed job.",
                ],
                "telecommuting": [0, 0, 1, 1],
            }
        )
        y = [0, 0, 1, 1]

        preproc = ColumnTransformer(
            transformers=[
                ("title_tfidf", TfidfVectorizer(), "title"),
                ("desc_tfidf", TfidfVectorizer(), "description"),
                ("num", "passthrough", ["telecommuting"]),
            ]
        )
        pipeline = Pipeline(
            [
                ("preprocessor", preproc),
                ("classifier", LogisticRegression(max_iter=500)),
            ]
        )
        pipeline.fit(train_df, y)

        model_file = tmp_path / "autoscientist_test.joblib"
        joblib.dump(pipeline, model_file)

        with _make_client(
            ML_MODEL_PATH=str(model_file),
            ML_MODEL_NAME="AutoScientist-TestPipeline",
        ) as client:
            health = client.get("/health").json()
            assert health["ml_model"]["model_status"] == "loaded"
            assert health["ml_model"]["is_demo_fallback"] is False

            res = client.post(
                "/api/v1/analyze",
                json={
                    "job_title": "Pay Registration Fee Remote",
                    "job_description": (
                        "Pay registration fee upfront and earn weekly via telegram."
                    ),
                },
            )
            assert res.status_code == 200
            body = res.json()
            assert body["model_status"] == "loaded"
            assert body["model_name"] == "AutoScientist-TestPipeline"
            assert body["model_info"]["is_demo_fallback"] is False
            assert body["model_info"]["raw_model_score"] is not None
            assert "uncalibrated" in body["model_info"]["score_calibration_note"].lower()


class TestDashboardAndReportsAPI:
    """Tests for dashboard stats/history and report creation/listing."""

    def test_dashboard_starts_empty_without_fabricated_stats(self) -> None:
        with _make_client() as client:
            stats = client.get("/api/v1/dashboard/stats")
            assert stats.status_code == 200
            s_body = stats.json()
            assert s_body["total_analyses"] == 0
            assert s_body["fraudulent_count"] == 0
            assert s_body["genuine_count"] == 0
            assert s_body["average_risk_score"] is None
            assert s_body["total_reports"] == 0

            history = client.get("/api/v1/dashboard/history")
            assert history.status_code == 200
            assert history.json()["total"] == 0
            assert history.json()["items"] == []

    def test_dashboard_updates_after_analyses_and_filters_history(self) -> None:
        with _make_client() as client:
            client.post(
                "/api/v1/analyze",
                json={
                    "job_title": "Product Design Intern",
                    "company_name": "Studio North",
                    "job_description": (
                        "Collaborate with product managers to prototype responsive web UIs."
                    ),
                    "recruiter_email": "talent@studionorth.io",
                },
            )
            client.post(
                "/api/v1/analyze",
                json={
                    "job_title": "Urgent Data Entry",
                    "job_description": (
                        "Pay a $30 registration fee and security deposit via WhatsApp today!"
                    ),
                    "recruiter_email": "fastjob@gmail.com",
                },
            )

            stats = client.get("/api/v1/dashboard/stats").json()
            assert stats["total_analyses"] == 2
            assert stats["genuine_count"] == 1
            assert stats["fraudulent_count"] == 1
            assert stats["average_risk_score"] is not None

            high_only = client.get("/api/v1/dashboard/history?risk_level=High").json()
            assert high_only["total"] == 1
            assert high_only["items"][0]["risk_level"] == "High"

    def test_submit_and_list_reports(self) -> None:
        with _make_client() as client:
            create_res = client.post(
                "/api/v1/reports",
                json={
                    "job_title": "Remote Operations Intern",
                    "company_name": "FakeCorp",
                    "recruiter_email": "fake@gmail.com",
                    "application_url": "https://example.com/apply",
                    "report_reason": "asked_for_money",
                    "details": "Asked me to pay $50 for an onboarding kit before starting.",
                    "reporter_role": "student",
                },
            )
            assert create_res.status_code == 201
            created = create_res.json()
            assert created["report_id"].startswith("rep_")
            assert created["status"] == "submitted"

            list_res = client.get("/api/v1/reports?report_reason=asked_for_money")
            assert list_res.status_code == 200
            listed = list_res.json()
            assert listed["total"] == 1
            assert listed["reports"][0]["report_id"] == created["report_id"]

            # Verify dashboard reflects report count
            stats = client.get("/api/v1/dashboard/stats").json()
            assert stats["total_reports"] == 1

