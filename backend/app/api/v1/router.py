"""Aggregator router for all v1 API endpoints."""

from fastapi import APIRouter

from app.api.v1.endpoints import analysis, dashboard, reports

router = APIRouter()
router.include_router(analysis.router)
router.include_router(dashboard.router)
router.include_router(reports.router)
