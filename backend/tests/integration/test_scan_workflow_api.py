"""Integration tests for the redesigned Scan a Job workflow: extraction, drafts, isolation, and re-scan."""

from unittest.mock import patch

import httpx

from tests.conftest import make_test_client


def test_text_extraction_populates_structured_fields() -> None:
    sample_text = (
        "Job Title: Backend Software Engineer\n"
        "Company: Northstar Cloud Systems\n"
        "Location: Bengaluru, India (Hybrid)\n"
        "Compensation: ₹14,00,000 per year | Full-time\n"
        "Experience: 2-4 years\n"
        "Education: B.Tech / Bachelor's degree in Computer Science\n"
        "Working Hours: 40 hours per week\n"
        "Skills: Python, FastAPI, PostgreSQL, Docker\n"
        "Recruiter: Riya Sharma (riya.sharma@northstarcloud.io, +91-9876543210)\n"
        "Website: https://northstarcloud.io\n"
        "Apply at https://northstarcloud.io/careers/backend\n"
        "Two technical interview rounds followed by an engineering manager chat."
    )
    with make_test_client() as client:
        res = client.post("/api/v1/analyze/extract", json={"raw_text": sample_text})
        assert res.status_code == 200
        body = res.json()
        assert body["job_title"] == "Backend Software Engineer"
        assert body["company_name"] == "Northstar Cloud Systems"
        assert body["recruiter_email"] == "riya.sharma@northstarcloud.io"
        assert "Python" in body["required_skills"]
        assert body["working_hours_per_week"] == 40.0
        assert "not independently verified" in body["inference_note"].lower()


def test_url_extraction_handles_login_walls_ssrf_and_public_json_ld() -> None:
    with make_test_client() as client:
        # 1. Login-protected portal fails gracefully without faking extraction
        blocked = client.post(
            "/api/v1/analyze/extract-url",
            json={"url": "https://www.linkedin.com/jobs/view/123456789"},
        )
        assert blocked.status_code == 200
        b_body = blocked.json()
        assert b_body["success"] is False
        assert b_body["status"] == "login_protected"

        # 2. Localhost/SSRF target is rejected
        ssrf = client.post(
            "/api/v1/analyze/extract-url",
            json={"url": "http://127.0.0.1:8000/internal"},
        )
        assert ssrf.status_code in {200, 422}
        if ssrf.status_code == 200:
            assert ssrf.json()["success"] is False
            assert ssrf.json()["status"] == "blocked_ssrf"

        # 3. Public HTML page with JSON-LD JobPosting extracts cleanly
        mock_html = """
        <html>
          <head>
            <script type="application/ld+json">
              {
                "@context": "https://schema.org/",
                "@type": "JobPosting",
                "title": "Cloud Security Analyst",
                "hiringOrganization": {"@type": "Organization", "name": "VaultGrid Security"},
                "description": "<p>Work 40 hours per week reviewing telemetry in Bengaluru (Remote). Skills: Python, AWS, SQL. Contact jobs@vaultgrid.io.</p>"
              }
            </script>
          </head>
          <body><h1>Cloud Security Analyst</h1></body>
        </html>
        """

        class _FakeResponse:
            status_code = 200
            url = httpx.URL("https://vaultgrid.io/careers/security-analyst")
            headers = {"content-type": "text/html; charset=utf-8"}
            text = mock_html

        class _FakeAsyncClient:
            def __init__(self, *args, **kwargs):
                pass

            async def __aenter__(self):
                return self

            async def __aexit__(self, exc_type, exc, tb):
                return False

            async def get(self, url, headers=None):
                return _FakeResponse()

        with (
            patch(
                "app.services.job_extractor.verify_url_safety_for_future_fetch",
                return_value={
                    "safe": True,
                    "url": "https://vaultgrid.io/careers/security-analyst",
                    "resolved_ips": ["93.184.216.34"],
                },
            ),
            patch.object(httpx, "AsyncClient", _FakeAsyncClient),
        ):
            ok_res = client.post(
                "/api/v1/analyze/extract-url",
                json={"url": "https://vaultgrid.io/careers/security-analyst"},
            )
            assert ok_res.status_code == 200
            ok_body = ok_res.json()
            assert ok_body["success"] is True
            assert ok_body["status"] == "extracted"
            assert ok_body["extracted"]["job_title"] == "Cloud Security Analyst"
            assert ok_body["extracted"]["company_name"] == "VaultGrid Security"


def test_draft_persistence_and_cross_user_isolation() -> None:
    user_a = {"X-User-Id": "usr-job-seeker-01"}
    user_b = {"X-User-Id": "usr-job-seeker-02"}

    with make_test_client() as client:
        # Unauthenticated draft access rejected
        unauth = client.get("/api/v1/workspace/drafts")
        assert unauth.status_code == 401

        # User A creates a draft
        created = client.post(
            "/api/v1/workspace/drafts",
            headers=user_a,
            json={
                "submission_mode": "paste",
                "job_title": "Data Science Intern",
                "company_name": "Acme Analytics",
                "job_description": "Analyzing product telemetry funnels using Python and SQL.",
                "location": "Remote",
                "recruiter_email": "talent@acmeanalytics.io",
            },
        )
        assert created.status_code == 201
        draft = created.json()
        draft_id = draft["draft_id"]
        assert draft["user_id"] == "usr-job-seeker-01"

        # User A updates draft (debounced auto-save behavior)
        updated = client.patch(
            f"/api/v1/workspace/drafts/{draft_id}",
            headers=user_a,
            json={
                "submission_mode": "paste",
                "job_title": "Data Science Intern (Summer)",
                "company_name": "Acme Analytics",
                "job_description": "Analyzing product telemetry funnels using Python and SQL with mentor reviews.",
                "asked_for_fee": "no",
            },
        )
        assert updated.status_code == 200
        assert updated.json()["job_title"] == "Data Science Intern (Summer)"

        # User B cannot view, modify, list, or delete User A's draft
        list_b = client.get("/api/v1/workspace/drafts", headers=user_b)
        assert list_b.status_code == 200
        assert list_b.json()["total"] == 0

        get_b = client.get(f"/api/v1/workspace/drafts/{draft_id}", headers=user_b)
        assert get_b.status_code == 403

        patch_b = client.patch(
            f"/api/v1/workspace/drafts/{draft_id}",
            headers=user_b,
            json={"job_title": "Hijacked Title"},
        )
        assert patch_b.status_code == 403

        del_b = client.delete(f"/api/v1/workspace/drafts/{draft_id}", headers=user_b)
        assert del_b.status_code == 403

        # User A resumes and deletes draft
        list_a = client.get("/api/v1/workspace/drafts", headers=user_a)
        assert list_a.status_code == 200
        assert list_a.json()["total"] == 1
        assert list_a.json()["drafts"][0]["draft_id"] == draft_id

        del_a = client.delete(f"/api/v1/workspace/drafts/{draft_id}", headers=user_a)
        assert del_a.status_code == 200
        assert del_a.json()["deleted"] is True

        gone = client.get(f"/api/v1/workspace/drafts/{draft_id}", headers=user_a)
        assert gone.status_code == 404


def test_rescan_preserves_original_record_and_isolates_user_history() -> None:
    user_a = {"X-User-Id": "usr-job-seeker-01"}
    user_b = {"X-User-Id": "usr-job-seeker-02"}

    base_payload = {
        "job_title": "Junior Backend Developer",
        "company_name": "BrightLeaf Systems",
        "job_description": (
            "Build Python REST services with FastAPI and PostgreSQL in a structured engineering team. "
            "Two technical interviews and standard HR reference checks."
        ),
        "salary": "₹8,00,000 / year",
        "location": "Bengaluru",
        "employment_type": "Full-time",
        "recruiter_email": "careers@brightleafsystems.com",
        "company_website": "https://brightleafsystems.com",
        "asked_for_fee": "no",
    }

    with make_test_client() as client:
        # 1. Public scan without X-User-Id continues working
        pub = client.post("/api/v1/analyze", json=base_payload)
        assert pub.status_code == 200
        assert pub.json()["owner_user_id"] is None

        # 2. User A scans an opportunity
        first_res = client.post("/api/v1/analyze", headers=user_a, json=base_payload)
        assert first_res.status_code == 200
        first = first_res.json()
        first_id = first["analysis_id"]
        first_created = first["created_at"]
        assert first["owner_user_id"] == "usr-job-seeker-01"
        assert first["submitted_input"]["jobTitle"] == "Junior Backend Developer"
        assert first["salary_reality"] is not None
        assert first["trust_graph"] is not None
        assert first["scam_evidence"] is not None

        # User B scan history does NOT see User A's scan (nor unauthenticated public scans)
        hist_b = client.get("/api/v1/workspace/scan-history", headers=user_b)
        assert hist_b.status_code == 200
        assert hist_b.json()["total"] == 0

        # User A scan history contains ONLY User A's scan
        hist_a = client.get("/api/v1/workspace/scan-history", headers=user_a)
        assert hist_a.status_code == 200
        assert hist_a.json()["total"] == 1
        assert hist_a.json()["items"][0]["analysis_id"] == first_id

        # Cross-user re-scan of private analysis is forbidden
        forb = client.post(
            f"/api/v1/analyze/{first_id}/rescan",
            headers=user_b,
            json=base_payload,
        )
        assert forb.status_code == 403

        # User A edits recruiter details & reports upfront fee + WhatsApp channel on re-scan
        updated_payload = {
            **base_payload,
            "recruiter_email": "brightleaf.desk@gmail.com",
            "recruiter_name": "Karan HR",
            "recruiter_phone": "+91-9811122233",
            "asked_for_fee": "yes",
            "communication_channel": "whatsapp",
            "interview_conducted": "no_interview",
            "job_description": (
                "Candidate now asked to pay ₹2,500 onboarding registration fee on WhatsApp before receiving offer letter."
            ),
        }
        second_res = client.post(
            f"/api/v1/analyze/{first_id}/rescan",
            headers=user_a,
            json=updated_payload,
        )
        assert second_res.status_code == 200
        second = second_res.json()
        assert second["analysis_id"] != first_id
        assert second["parent_analysis_id"] == first_id
        assert second["risk_level"] == "High"
        assert any(
            item["category"] == "Financial Recruitment Fraud"
            for item in second["scam_evidence"]["items"]
        )

        # Verify original record remains completely intact & unmutated
        orig_check = client.get(f"/api/v1/analyze/{first_id}")
        assert orig_check.status_code == 200
        orig_json = orig_check.json()
        assert orig_json["created_at"] == first_created
        assert orig_json["fraud_risk_score"] == first["fraud_risk_score"]
        assert orig_json["submitted_input"]["recruiterEmail"] == "careers@brightleafsystems.com"

        # History now contains both distinct records for User A
        hist_a_after = client.get("/api/v1/workspace/scan-history", headers=user_a)
        assert hist_a_after.status_code == 200
        assert hist_a_after.json()["total"] == 2
