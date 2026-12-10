"""User fraud reporting endpoints."""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api import get_analysis_service
from app.schemas.report import (
    ALLOWED_REPORT_REASONS,
    ReportCreateRequest,
    ReportListResponse,
    ReportResponse,
)
from app.services.analysis_service import AnalysisService

router = APIRouter(prefix="/api/v1/reports", tags=["Reports"])


@router.post(
    "",
    response_model=ReportResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Submit a suspicious job report",
    description="Allows students and job seekers to report suspected fraudulent job postings.",
)
async def create_report(
    payload: ReportCreateRequest,
    service: AnalysisService = Depends(get_analysis_service),
) -> ReportResponse:
    return await service.submit_report(payload)


@router.get(
    "",
    response_model=ReportListResponse,
    status_code=status.HTTP_200_OK,
    summary="List submitted fraud reports",
    description="Returns paginated user-submitted suspicious job reports ordered newest-first.",
)
async def list_reports(
    limit: int = Query(default=20, ge=1, le=100, description="Max reports per page."),
    offset: int = Query(default=0, ge=0, description="Pagination offset."),
    report_reason: Optional[str] = Query(
        default=None, description="Optional filter by report_reason."
    ),
    service: AnalysisService = Depends(get_analysis_service),
) -> ReportListResponse:
    normalized_reason: Optional[str] = None
    if report_reason is not None and report_reason.strip():
        normalized_reason = report_reason.strip().lower().replace(" ", "_")
        if normalized_reason not in ALLOWED_REPORT_REASONS:
            allowed = ", ".join(sorted(ALLOWED_REPORT_REASONS))
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid report_reason filter. Allowed values: {allowed}.",
            )

    return await service.list_reports(
        limit=limit, offset=offset, report_reason=normalized_reason
    )

