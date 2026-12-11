"""FastAPI application entrypoint for AI JobGuard."""

from contextlib import asynccontextmanager
from typing import Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import health
from app.api.v1.router import router as v1_router
from app.core.config import Settings, get_settings
from app.core.container import create_container
from app.core.logging import configure_logging
from app.core.security import (
    RequestLoggingMiddleware,
    RequestSizeLimitMiddleware,
    SecurityHeadersMiddleware,
    register_exception_handlers,
)

configure_logging()


def create_app(custom_settings: Optional[Settings] = None) -> FastAPI:
    """Create and configure the FastAPI application instance."""
    settings = custom_settings or get_settings()

    @asynccontextmanager
    async def lifespan(app_instance: FastAPI):
        container = create_container(settings)
        await container.db_manager.connect()
        app_instance.state.container = container
        try:
            yield
        finally:
            await container.db_manager.close()

    application = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description=(
            "AI JobGuard backend API for detecting potentially fraudulent job postings "
            "and internship opportunities using heuristic risk checks and AutoScientist "
            "Scikit-learn model integration."
        ),
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
    )

    # Security, request logging, and CORS middleware
    application.add_middleware(SecurityHeadersMiddleware)
    application.add_middleware(RequestLoggingMiddleware)
    application.add_middleware(
        RequestSizeLimitMiddleware, max_bytes=settings.MAX_REQUEST_SIZE_BYTES
    )
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=False,
        # Allow PATCH/DELETE alongside X-User-Id header for workspace session requests.
        allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Accept", "Authorization", "X-User-Id"],
    )

    register_exception_handlers(application)

    # Register system and versioned API routers
    application.include_router(health.router)
    application.include_router(v1_router, prefix=settings.API_V1_PREFIX)

    return application


app = create_app()
