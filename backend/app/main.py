"""FastAPI application entrypoint for AI JobGuard."""

import logging
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import create_container
from app.api.routes import analysis, dashboard, health, reports
from app.core.config import Settings, get_settings
from app.core.security import (
    RequestSizeLimitMiddleware,
    SecurityHeadersMiddleware,
    register_exception_handlers,
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)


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

    # Security and CORS middleware
    application.add_middleware(SecurityHeadersMiddleware)
    application.add_middleware(
        RequestSizeLimitMiddleware, max_bytes=settings.MAX_REQUEST_SIZE_BYTES
    )
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Accept", "Authorization"],
    )

    register_exception_handlers(application)

    # Register routers
    application.include_router(health.router)
    application.include_router(analysis.router)
    application.include_router(dashboard.router)
    application.include_router(reports.router)

    return application


app = create_app()

