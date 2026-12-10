"""Integration tests for dashboard statistics and paginated history endpoints."""

from tests.conftest import make_test_client


def test_dashboard_starts_empty_without_fabricated_stats() -> None:
    with make_test_client() as client:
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


def test_dashboard_updates_after_analyses_and_filters_history() -> None:
    with make_test_client() as client:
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
