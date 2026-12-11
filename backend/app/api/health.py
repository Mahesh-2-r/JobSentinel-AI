"""System root and health check endpoints."""

from datetime import datetime, timezone
from typing import Any, Dict

from fastapi import APIRouter, Depends, Response, status

from app.api.dependencies import get_container
from app.core.container import AppContainer

router = APIRouter(tags=["System"])
v1_router = APIRouter(tags=["System"])


def build_health_payload(container: AppContainer) -> Dict[str, Any]:
    """Build honest health diagnostics separating API liveness, ML readiness, and DB status."""
    artifact = container.model_loader.get_artifact()
    model_loaded = bool(
        artifact.model is not None
        and not artifact.is_demo_fallback
        and artifact.model_status == "loaded"
    )
    configured_path = bool(
        container.settings.ML_MODEL_PATH and container.settings.ML_MODEL_PATH.strip()
    )

    if model_loaded:
        readiness_note = (
            f"Adaption/AutoScientist ML model '{artifact.model_name}' loaded and ready."
        )
    elif artifact.load_error:
        readiness_note = artifact.load_error
    elif not configured_path:
        readiness_note = (
            "FastAPI API is online, but no Adaption ML model file is configured "
            "(ML_MODEL_PATH is empty in backend/.env). Deterministic risk & intelligence engines are active."
        )
    else:
        readiness_note = (
            "Configured ML model file could not be loaded; deterministic fallback active."
        )

    return {
        "status": "healthy",
        "api_available": True,
        "api_status": "online",
        "model_ready": model_loaded,
        "readiness_note": readiness_note,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "version": container.settings.APP_VERSION,
        "environment": container.settings.ENVIRONMENT,
        "ml_model": {
            "model_name": artifact.model_name,
            "model_status": artifact.model_status,
            "model_loaded": model_loaded,
            "ready": model_loaded,
            "is_demo_fallback": artifact.is_demo_fallback,
            "configured": configured_path,
            "load_error": artifact.load_error,
            "supports_predict_proba": artifact.supports_predict_proba,
        },
        "database": container.db_manager.get_status(),
    }


@router.get("/favicon.ico", include_in_schema=False)
async def favicon() -> Response:
    """Return 204 No Content so browser tab icon requests do not log 404."""
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get(
    "/",
    summary="Service overview",
    description="Returns basic metadata and documentation links for the AI JobGuard backend.",
)
async def root(container: AppContainer = Depends(get_container)) -> Dict[str, Any]:
    artifact = container.model_loader.get_artifact()
    model_loaded = bool(
        artifact.model is not None
        and not artifact.is_demo_fallback
        and artifact.model_status == "loaded"
    )
    return {
        "service": container.settings.APP_NAME,
        "version": container.settings.APP_VERSION,
        "status": "running",
        "docs_url": "/docs",
        "health_url": "/api/v1/health",
        "model_status": artifact.model_status,
        "model_ready": model_loaded,
        "storage_mode": container.db_manager.storage_mode,
    }


@router.get(
    "/health",
    summary="Health check",
    description=(
        "Reports backend liveness alongside truthful ML model loading status "
        "and optional MongoDB storage status."
    ),
)
async def health_check(
    container: AppContainer = Depends(get_container),
) -> Dict[str, Any]:
    return build_health_payload(container)


@v1_router.get(
    "/health",
    summary="Versioned API health check",
    description=(
        "Reports v1 API availability, Adaption/AutoScientist ML model readiness, "
        "and database availability without conflating API uptime with ML readiness."
    ),
)
async def v1_health_check(
    container: AppContainer = Depends(get_container),
) -> Dict[str, Any]:
    return build_health_payload(container)
