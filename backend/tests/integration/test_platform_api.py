"""Integration tests for auth, workspace, and admin platform endpoints."""

from tests.conftest import make_test_client


def test_auth_login_register_and_profile_update() -> None:
    with make_test_client() as client:
        # Wrong role login must fail cleanly
        bad_role = client.post(
            "/api/v1/auth/login",
            json={
                "email": "jobseeker@jobsentinel.demo",
                "password": "User@123",
                "expected_role": "admin",
            },
        )
        assert bad_role.status_code == 403

        # Valid demo job seeker login
        ok = client.post(
            "/api/v1/auth/login",
            json={
                "email": "jobseeker@jobsentinel.demo",
                "password": "User@123",
                "expected_role": "job_seeker",
            },
        )
        assert ok.status_code == 200
        user_id = ok.json()["user"]["id"]

        # Register a brand new job seeker account
        reg = client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Neha Kapoor",
                "email": "neha.kapoor@example.com",
                "password": "StrongPass@123",
                "institution": "Delhi Tech",
            },
        )
        assert reg.status_code == 201
        new_id = reg.json()["user"]["id"]
        assert reg.json()["user"]["role"] == "job_seeker"

        # Update profile fields
        upd = client.patch(
            "/api/v1/users/me",
            json={
                "user_id": new_id,
                "full_name": "Neha K.",
                "institution": "DTU",
                "headline": "Backend Intern",
                "bio": "Inspecting internships",
            },
        )
        assert upd.status_code == 200
        assert upd.json()["full_name"] == "Neha K."
        assert upd.json()["headline"] == "Backend Intern"

        # Change password and sign in with updated password
        pw = client.post(
            "/api/v1/users/me/password",
            json={
                "user_id": new_id,
                "current_password": "StrongPass@123",
                "new_password": "NewStrongPass@999",
            },
        )
        assert pw.status_code == 200
        relogin = client.post(
            "/api/v1/auth/login",
            json={"email": "neha.kapoor@example.com", "password": "NewStrongPass@999"},
        )
        assert relogin.status_code == 200
        assert user_id != new_id


def test_workspace_saved_jobs_guidelines_and_settings() -> None:
    with make_test_client() as client:
        ana = client.post(
            "/api/v1/analyze",
            json={
                "job_title": "Data Entry Coordinator",
                "company_name": "QuickHire",
                "job_description": "Pay Rs 999 registration fee via UPI today via WhatsApp.",
                "recruiter_email": "quickhire@gmail.com",
            },
        ).json()
        aid = ana["analysis_id"]

        saved = client.post(f"/api/v1/workspace/saved-jobs/{aid}?user_id=usr-job-seeker-01")
        assert saved.status_code == 200
        assert aid in saved.json()["saved_ids"]

        listed = client.get("/api/v1/workspace/saved-jobs?user_id=usr-job-seeker-01").json()
        assert len(listed["items"]) == 1
        assert listed["items"][0]["analysis_id"] == aid

        removed = client.delete(
            f"/api/v1/workspace/saved-jobs/{aid}?user_id=usr-job-seeker-01"
        )
        assert removed.status_code == 200
        assert aid not in removed.json()["saved_ids"]

        chk = client.patch(
            "/api/v1/workspace/safety-guidelines/checklist",
            json={"user_id": "usr-job-seeker-01", "completed_ids": ["chk-domain", "chk-no-fee"]},
        )
        assert chk.status_code == 200
        guide = client.get("/api/v1/workspace/safety-guidelines?user_id=usr-job-seeker-01").json()
        assert guide["completed_ids"] == ["chk-domain", "chk-no-fee"]
        assert len(guide["modules"]) >= 5

        cfg = client.patch(
            "/api/v1/workspace/settings",
            json={
                "user_id": "usr-job-seeker-01",
                "email_alerts": False,
                "high_risk_auto_save": True,
                "default_min_risk_filter": "High",
                "compact_tables": True,
            },
        )
        assert cfg.status_code == 200
        assert cfg.json()["default_min_risk_filter"] == "High"


def test_admin_users_jobs_datasets_models_and_settings() -> None:
    with make_test_client() as client:
        users = client.get("/api/v1/admin/users").json()
        assert users["total"] >= 2

        # Upload CSV dataset and verify real row/label parsing
        ds = client.post(
            "/api/v1/admin/datasets",
            json={
                "name": "Campus Fraud Sample Q4",
                "source": "QA CSV",
                "format": "csv",
                "content": "title,description,fraudulent\nIntern,Real software role,0\nPay Fee,Send UPI deposit,1\n",
            },
        )
        assert ds.status_code == 201
        ds_body = ds.json()
        assert ds_body["row_count"] == 2
        assert ds_body["fraudulent_count"] == 1
        assert ds_body["genuine_count"] == 1

        del_ds = client.delete(f"/api/v1/admin/datasets/{ds_body['id']}")
        assert del_ds.status_code == 200

        # Cannot delete built-in schema
        bad_del = client.delete("/api/v1/admin/datasets/ds-emscad-schema")
        assert bad_del.status_code == 400

        models = client.get("/api/v1/admin/models").json()
        assert "score_buckets" in models
        reloaded = client.post("/api/v1/admin/models/reload")
        assert reloaded.status_code == 200

        # Admin job monitoring search
        client.post(
            "/api/v1/analyze",
            json={
                "job_title": "Cloud Security Intern",
                "company_name": "Northstar Sec",
                "job_description": "Join our SOC team to review cloud security logs.",
                "recruiter_email": "careers@northstarsec.io",
            },
        )
        jobs = client.get("/api/v1/admin/jobs?q=Cloud").json()
        assert jobs["total"] == 1

        cfg = client.patch(
            "/api/v1/admin/settings",
            json={
                "high_risk_threshold": 70,
                "medium_risk_threshold": 35,
                "fraud_prediction_threshold": 50,
                "allow_public_registration": True,
                "ml_enable_shap": False,
            },
        )
        assert cfg.status_code == 200
        assert cfg.json()["high_risk_threshold"] == 70
