"""Integration tests for Admin Intelligence Command Center APIs & RBAC security."""

from tests.conftest import make_test_client


def test_admin_intel_rbac_enforcement() -> None:
    with make_test_client() as client:
        # Missing X-User-Id must fail with 401
        unauth = client.get("/api/v1/admin/intel/overview")
        assert unauth.status_code == 401

        # Job Seeker accessing admin intelligence endpoint must fail with 403
        forbidden_intel = client.get(
            "/api/v1/admin/intel/overview",
            headers={"X-User-Id": "usr-job-seeker-01"},
        )
        assert forbidden_intel.status_code == 403

        # Job Seeker presenting X-User-Id on /admin/users must also fail with 403
        forbidden_users = client.get(
            "/api/v1/admin/users",
            headers={"X-User-Id": "usr-job-seeker-01"},
        )
        assert forbidden_users.status_code == 403


def test_admin_intel_command_center_end_to_end() -> None:
    admin_hdr = {"X-User-Id": "usr-admin-01"}
    with make_test_client() as client:
        # Run a live analysis first so live telemetry & Black Box have a real scan
        scan = client.post(
            "/api/v1/analyze",
            json={
                "job_title": "Data Entry Coordinator",
                "company_name": "QuickEarn Desk",
                "job_description": "Guaranteed selection without interview. Pay Rs 999 refundable deposit via UPI and message Telegram HR.",
                "recruiter_email": "quickearn@gmail.com",
                "salary": "Rs 45000/month",
                "location": "Bengaluru",
            },
        ).json()
        aid = scan["analysis_id"]

        # Global Overview & Threat Pulse
        ov = client.get("/api/v1/admin/intel/overview", headers=admin_hdr)
        assert ov.status_code == 200
        assert ov.json()["kpis"]["total_scans"] >= 1

        pulse = client.get("/api/v1/admin/intel/pulse", headers=admin_hdr)
        assert pulse.status_code == 200
        events = pulse.json()["events"]
        assert len(events) >= 1
        rev = client.post(
            f"/api/v1/admin/intel/pulse/{events[0]['event_id']}/review?reviewed=true",
            headers=admin_hdr,
        )
        assert rev.status_code == 200 and rev.json()["reviewed"] is True

        # Scam Network & DNA Lab
        net = client.get("/api/v1/admin/intel/network", headers=admin_hdr)
        assert net.status_code == 200
        edges = net.json()["edges"]
        assert len(edges) >= 1
        edge_upd = client.patch(
            f"/api/v1/admin/intel/network/edges/{edges[0]['id']}",
            json={"verification_status": "suspected", "notes": "Correlated domain"},
            headers=admin_hdr,
        )
        assert edge_upd.status_code == 200

        dna = client.get("/api/v1/admin/intel/dna", headers=admin_hdr)
        assert dna.status_code == 200
        cmp_res = client.post(
            "/api/v1/admin/intel/dna/compare",
            json={"item_ids": [aid, "CASE-2026-104"]},
            headers=admin_hdr,
        )
        assert cmp_res.status_code == 200
        assert len(cmp_res.json()["items"]) == 2

        # Case Management & The Black Box
        new_case = client.post(
            "/api/v1/admin/intel/cases",
            json={
                "analysis_id": aid,
                "job_title": "Data Entry Coordinator",
                "company_name": "QuickEarn Desk",
                "severity": "High",
                "risk_score": 85,
            },
            headers=admin_hdr,
        )
        assert new_case.status_code == 201
        cid = new_case.json()["case_id"]

        client.post(
            f"/api/v1/admin/intel/cases/{cid}/notes",
            json={"content": "Verified UPI prompt inside description."},
            headers=admin_hdr,
        )
        client.post(
            f"/api/v1/admin/intel/cases/{cid}/evidence",
            json={"label": "UPI String", "source": "Job Body", "details": "Rs 999 UPI"},
            headers=admin_hdr,
        )

        bb = client.get(f"/api/v1/admin/intel/black-box/{aid}", headers=admin_hdr)
        assert bb.status_code == 200
        assert bb.json()["case_record"]["case_id"] == cid

        # AI Decision Room, Evaluation Studio & Rules Engine
        dec = client.get("/api/v1/admin/intel/ai-decisions", headers=admin_hdr)
        assert dec.status_code == 200
        client.post(
            f"/api/v1/admin/intel/ai-decisions/{aid}/review",
            json={
                "human_review_status": "confirmed_correct",
                "submit_to_eval_dataset": True,
                "expected_label": "fraudulent",
            },
            headers=admin_hdr,
        )
        ev = client.post("/api/v1/admin/intel/evaluations/run", headers=admin_hdr)
        assert ev.status_code == 200
        assert "f1_score" in ev.json()["metrics"]

        rule = client.post(
            "/api/v1/admin/intel/rules",
            json={
                "name": "Crypto Onboarding Fee",
                "category": "Financial Fraud",
                "description": "Flags crypto transfer onboarding charges.",
                "severity": "Critical",
                "score_weight": 30,
                "keywords": ["usdt fee"],
            },
            headers=admin_hdr,
        )
        assert rule.status_code == 201

        # Salary Benchmark, Incidents, Safety Alerts (incl. Public endpoint), Audit Logs & Health
        bm = client.post(
            "/api/v1/admin/intel/salary-benchmarks",
            json={
                "role_category": "Security Intern",
                "location": "Bengaluru",
                "min_expected": 15000,
                "median_expected": 25000,
                "max_expected": 40000,
                "upper_plausible": 55000,
            },
            headers=admin_hdr,
        )
        assert bm.status_code == 201

        inc = client.post(
            "/api/v1/incidents/report",
            json={
                "category": "OTP disclosed",
                "company_or_handle": "Unknown HR Desk",
                "summary": "Shared verification code before checking email domain.",
            },
        )
        assert inc.status_code == 201

        alert = client.post(
            "/api/v1/admin/intel/alerts",
            json={
                "title": "Test Security Advisory",
                "summary": "Verify all internship offers via official portals before paying any charges.",
                "severity": "High",
                "affected_categories": ["Internships"],
                "supporting_evidence": f"Linked case {cid}",
            },
            headers=admin_hdr,
        )
        assert alert.status_code == 201
        pub_alerts = client.get("/api/v1/alerts/public")
        assert pub_alerts.status_code == 200
        assert any(a["title"] == "Test Security Advisory" for a in pub_alerts.json())

        logs = client.get("/api/v1/admin/intel/audit-logs", headers=admin_hdr)
        assert logs.status_code == 200
        assert len(logs.json()) >= 4

        sys_h = client.get("/api/v1/admin/intel/system-health", headers=admin_hdr)
        assert sys_h.status_code == 200
        assert sys_h.json()["api"]["total_requests"] >= 1
