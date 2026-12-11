"""Tests for system root, health check, CORS, and security middleware."""

from tests.conftest import make_test_client


def test_root_endpoint() -> None:
    with make_test_client() as client:
        response = client.get("/")
    assert response.status_code == 200
    body = response.json()
    assert body["service"] == "AI JobGuard Backend"
    assert body["status"] == "running"
    assert body["docs_url"] == "/docs"
    assert body["model_status"] == "demo_fallback"
    assert body["storage_mode"] == "in_memory"


def test_favicon_returns_204() -> None:
    with make_test_client() as client:
        response = client.get("/favicon.ico")
    assert response.status_code == 204


def test_health_endpoint_without_model_or_mongodb() -> None:
    with make_test_client() as client:
        response = client.get("/health")
        v1_response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert v1_response.status_code == 200
    body = v1_response.json()
    assert body["status"] == "healthy"
    assert body["api_available"] is True
    assert body["api_status"] == "online"
    assert body["model_ready"] is False
    assert body["ml_model"]["model_status"] == "demo_fallback"
    assert body["ml_model"]["model_loaded"] is False
    assert body["ml_model"]["ready"] is False
    assert body["ml_model"]["is_demo_fallback"] is True
    assert body["database"]["mode"] == "in_memory"
    assert body["database"]["connected"] is False
    assert response.headers.get("x-content-type-options") == "nosniff"
    assert response.headers.get("x-frame-options") == "DENY"


def test_cors_allows_react_dev_server_and_user_header() -> None:
    with make_test_client() as client:
        response = client.options(
            "/api/v1/analyze",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type, x-user-id",
            },
        )
        ip_origin = client.options(
            "/api/v1/workspace/drafts",
            headers={
                "Origin": "http://127.0.0.1:5173",
                "Access-Control-Request-Method": "GET",
                "Access-Control-Request-Headers": "x-user-id",
            },
        )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"
    assert "x-user-id" in (response.headers.get("access-control-allow-headers") or "").lower()
    assert ip_origin.status_code == 200
    assert ip_origin.headers.get("access-control-allow-origin") == "http://127.0.0.1:5173"


def test_request_size_limit_enforced() -> None:
    oversized_payload = {
        "job_title": "Software Engineer",
        "job_description": "A" * 2048,
    }
    with make_test_client(MAX_REQUEST_SIZE_BYTES=1024) as client:
        response = client.post("/api/v1/analyze", json=oversized_payload)
    assert response.status_code == 413
    assert response.json()["error"] == "payload_too_large"
