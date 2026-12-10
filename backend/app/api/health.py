"""System root and health check endpoints."""

from datetime import datetime, timezone
from typing import Any, Dict

from fastapi import APIRouter, Depends, Response, status

from app.api.dependencies import get_container
from app.core.container import AppContainer

router = APIRouter(tags=["System"])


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
    return {
        "service": container.settings.APP_NAME,
        "version": container.settings.APP_VERSION,
        "status": "running",
        "docs_url": "/docs",
        "health_url": "/health",
        "model_status": artifact.model_status,
        "storage_mode": container.db_manager.storage_mode,
    }


@router.get(
    "/health",
    summary="Health check",
    description=(
        "Reports backend liveness along with ML model loading status and optional "
        "MongoDB storage status."
    ),
)
async def health_check(
    container: AppContainer = Depends(get_container),
) -> Dict[str, Any]:
    artifact = container.model_loader.get_artifact()
    return {
        "status": "healthy",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "version": container.settings.APP_VERSION,
        "environment": container.settings.ENVIRONMENT,
        "ml_model": {
            "model_name": artifact.model_name,
            "model_status": artifact.model_status,
            "is_demo_fallback": artifact.is_demo_fallback,
            "supports_predict_proba": artifact.supports_predict_proba,
        },
        "database": container.db_manager.get_status(),
    }
