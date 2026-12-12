"""Aggregator router for all v1 API endpoints."""

from fastapi import APIRouter

from app.api.health import v1_router as health_v1_router
from app.api.v1.endpoints import admin, admin_intel, analysis, auth, dashboard, reports, workspace

router = APIRouter()
router.include_router(health_v1_router)
router.include_router(analysis.router)
router.include_router(dashboard.router)
router.include_router(reports.router)
router.include_router(auth.router)
router.include_router(workspace.router)
router.include_router(admin.router)
router.include_router(admin_intel.router)
