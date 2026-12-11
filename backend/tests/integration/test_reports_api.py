"""Integration tests for user fraud reporting endpoints."""

from tests.conftest import make_test_client


def test_submit_and_list_reports() -> None:
    with make_test_client() as client:
        create_res = client.post(
            "/api/v1/reports",
            json={
                "job_title": "Remote Operations Intern",
                "company_name": "FakeCorp",
                "recruiter_email": "fake@gmail.com",
                "application_url": "https://example.com/apply",
                "report_reason": "asked_for_money",
                "details": "Asked me to pay $50 for an onboarding kit before starting.",
                "reporter_role": "job_seeker",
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

        stats = client.get("/api/v1/dashboard/stats").json()
        assert stats["total_reports"] == 1
