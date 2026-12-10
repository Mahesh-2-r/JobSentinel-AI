"""Tests for system root, health check, CORS, and security middleware."""

from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app


def test_root_endpoint() -> None:
    app = create_app(Settings(ML_MODEL_PATH="", MONGODB_URI=""))
    with TestClient(app) as client:
        response = client.get("/")
    assert response.status_code == 200
    body = response.json()
    assert body["service"] == "AI JobGuard Backend"
    assert body["status"] == "running"
    assert body["docs_url"] == "/docs"
    assert body["model_status"] == "demo_fallback"
    assert body["storage_mode"] == "in_memory"


def test_favicon_returns_204() -> None:
    app = create_app(Settings(ML_MODEL_PATH="", MONGODB_URI=""))
    with TestClient(app) as client:
        response = client.get("/favicon.ico")
    assert response.status_code == 204


def test_health_endpoint_without_model_or_mongodb() -> None:
    app = create_app(Settings(ML_MODEL_PATH="", MONGODB_URI=""))
    with TestClient(app) as client:
        response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "healthy"
    assert body["ml_model"]["model_status"] == "demo_fallback"
    assert body["ml_model"]["is_demo_fallback"] is True
    assert body["database"]["mode"] == "in_memory"
    assert body["database"]["connected"] is False
    # Baseline security headers
    assert response.headers.get("x-content-type-options") == "nosniff"
    assert response.headers.get("x-frame-options") == "DENY"


def test_cors_allows_react_dev_server() -> None:
    app = create_app(Settings(ML_MODEL_PATH="", MONGODB_URI=""))
    with TestClient(app) as client:
        response = client.options(
            "/api/v1/analyze",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "POST",
            },
        )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_request_size_limit_enforced() -> None:
    app = create_app(
        Settings(ML_MODEL_PATH="", MONGODB_URI="", MAX_REQUEST_SIZE_BYTES=1024)
    )
    oversized_payload = {
        "job_title": "Software Engineer",
        "job_description": "A" * 2048,
    }
    with TestClient(app) as client:
        response = client.post("/api/v1/analyze", json=oversized_payload)
    assert response.status_code == 413
    assert response.json()["error"] == "payload_too_large"

