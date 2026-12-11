"""User fraud reporting endpoints."""

import re
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api.dependencies import get_report_service
from app.schemas.report import (
    ALLOWED_REPORT_REASONS,
    ReportCreateRequest,
    ReportListResponse,
    ReportResponse,
    ReportStatusUpdateRequest,
)
from app.services.report_service import ReportService

router = APIRouter(prefix="/reports", tags=["Reports"])
_REPORT_ID_RE = re.compile(r"^[A-Za-z0-9_-]{6,64}$")


@router.post(
    "",
    response_model=ReportResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Submit a suspicious job report",
    description="Allows job seekers to report suspected fraudulent job postings.",
)
async def create_report(
    payload: ReportCreateRequest,
    service: ReportService = Depends(get_report_service),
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
    service: ReportService = Depends(get_report_service),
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


# FIXED: Add PATCH /reports/{report_id} so admin moderation statuses persist.
@router.patch(
    "/{report_id}",
    response_model=ReportResponse,
    status_code=status.HTTP_200_OK,
    summary="Update scam report moderation status",
    description="Updates moderation status for a submitted fraud report.",
)
async def update_report_status(
    report_id: str,
    payload: ReportStatusUpdateRequest,
    service: ReportService = Depends(get_report_service),
) -> ReportResponse:
    if not _REPORT_ID_RE.match(report_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid report_id format.",
        )

    updated = await service.update_status(report_id, payload.status)
    if updated is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Report '{report_id}' was not found.",
        )
    return updated


# FIXED: Add DELETE /reports/{report_id} so deleted reports persist across reloads.
@router.delete(
    "/{report_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete a submitted fraud report",
    description="Deletes a user-submitted fraud report by report_id.",
)
async def delete_report_by_id(
    report_id: str,
    service: ReportService = Depends(get_report_service),
) -> dict:
    if not _REPORT_ID_RE.match(report_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid report_id format.",
        )

    deleted = await service.delete_report(report_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Report '{report_id}' was not found.",
        )
    return {"deleted": True, "report_id": report_id}
