"""Job posting fraud analysis endpoints."""

import re

from fastapi import APIRouter, Depends, HTTPException, status

from app.api.dependencies import get_analysis_service
from app.schemas.analysis import JobAnalysisResponse
from app.schemas.job import JobAnalysisRequest, RawTextAnalysisRequest
from app.services.analysis_service import AnalysisService

router = APIRouter(tags=["Job Analysis"])

_ANALYSIS_ID_RE = re.compile(r"^[A-Za-z0-9_-]{6,64}$")


@router.post(
    "/analyze",
    response_model=JobAnalysisResponse,
    status_code=status.HTTP_200_OK,
    summary="Analyze structured job posting",
    description=(
        "Evaluates structured job posting details for recruitment fraud warning signs "
        "and, when configured, scores with the exported AutoScientist ML model."
    ),
)
async def analyze_job_posting(
    payload: JobAnalysisRequest,
    service: AnalysisService = Depends(get_analysis_service),
) -> JobAnalysisResponse:
    return await service.analyze_job(payload)


@router.post(
    "/analyze/text",
    response_model=JobAnalysisResponse,
    status_code=status.HTTP_200_OK,
    summary="Analyze raw unstructured job text",
    description=(
        "Extracts key metadata hints (email, URL, salary, title) from raw posting text "
        "and runs the recruitment fraud analysis pipeline."
    ),
)
async def analyze_raw_text(
    payload: RawTextAnalysisRequest,
    service: AnalysisService = Depends(get_analysis_service),
) -> JobAnalysisResponse:
    return await service.analyze_raw_text(payload)


@router.get(
    "/analyze/{analysis_id}",
    response_model=JobAnalysisResponse,
    status_code=status.HTTP_200_OK,
    summary="Retrieve stored job analysis",
    description="Fetches a previously computed job analysis record by its analysis_id.",
)
async def get_analysis_by_id(
    analysis_id: str,
    service: AnalysisService = Depends(get_analysis_service),
) -> JobAnalysisResponse:
    if not _ANALYSIS_ID_RE.match(analysis_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid analysis_id format.",
        )

    result = await service.get_analysis(analysis_id)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Analysis '{analysis_id}' was not found.",
        )
    return result


# FIXED: Add DELETE /analyze/{analysis_id} so deleted scans stay deleted after reload.
@router.delete(
    "/analyze/{analysis_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete stored job analysis",
    description="Removes an analysis record and its history entry by analysis_id.",
)
async def delete_analysis_by_id(
    analysis_id: str,
    service: AnalysisService = Depends(get_analysis_service),
) -> dict:
    if not _ANALYSIS_ID_RE.match(analysis_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid analysis_id format.",
        )

    deleted = await service.delete_analysis(analysis_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Analysis '{analysis_id}' was not found.",
        )
    return {"deleted": True, "analysis_id": analysis_id}
