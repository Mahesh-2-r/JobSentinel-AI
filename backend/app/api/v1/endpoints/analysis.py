"""Job posting fraud analysis endpoints."""

import re
from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, status

from app.api.dependencies import get_analysis_service, get_platform_repo
from app.core.config import get_settings
from app.db.repositories.platform_repo import PlatformRepository
from app.schemas.analysis import JobAnalysisResponse
from app.schemas.job import (
    JobAnalysisRequest,
    JobExtractRequest,
    RawTextAnalysisRequest,
    UrlExtractRequest,
)
from app.services.analysis_service import AnalysisService
from app.services.job_extractor import (
    JobExtractionResponse,
    UrlExtractionResponse,
    extract_job_metadata_from_text,
    fetch_and_extract_job_from_url,
)
from app.services.salary_reality import get_benchmark_metadata_summary

router = APIRouter(tags=["Job Analysis"])

_ANALYSIS_ID_RE = re.compile(r"^[A-Za-z0-9_-]{6,64}$")


async def _resolve_optional_owner(
    x_user_id: Optional[str],
    platform_repo: PlatformRepository,
) -> Optional[str]:
    candidate = (x_user_id or "").strip()
    if not candidate:
        return None
    user = await platform_repo.get_user_by_id(candidate)
    return user.id if user is not None else None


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
    x_user_id: Optional[str] = Header(default=None, alias="X-User-Id"),
    service: AnalysisService = Depends(get_analysis_service),
    platform_repo: PlatformRepository = Depends(get_platform_repo),
) -> JobAnalysisResponse:
    owner_user_id = await _resolve_optional_owner(x_user_id, platform_repo)
    return await service.analyze_job(payload, owner_user_id=owner_user_id)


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
    x_user_id: Optional[str] = Header(default=None, alias="X-User-Id"),
    service: AnalysisService = Depends(get_analysis_service),
    platform_repo: PlatformRepository = Depends(get_platform_repo),
) -> JobAnalysisResponse:
    owner_user_id = await _resolve_optional_owner(x_user_id, platform_repo)
    return await service.analyze_raw_text(payload, owner_user_id=owner_user_id)


@router.post(
    "/analyze/extract",
    response_model=JobExtractionResponse,
    status_code=status.HTTP_200_OK,
    summary="Extract structured fields from job description text",
    description="Infers candidate posting metadata from raw description text for user review.",
)
async def extract_fields_from_text(
    payload: JobExtractRequest,
) -> JobExtractionResponse:
    return extract_job_metadata_from_text(payload.raw_text)


@router.post(
    "/analyze/extract-url",
    response_model=UrlExtractionResponse,
    status_code=status.HTTP_200_OK,
    summary="Safely fetch and extract job details from a public posting URL",
    description=(
        "Performs SSRF validation and fetches public job pages when accessible; "
        "fails explicitly on login-protected or unsupported sites."
    ),
)
async def extract_fields_from_url(
    payload: UrlExtractRequest,
) -> UrlExtractionResponse:
    return await fetch_and_extract_job_from_url(payload.url, get_settings())


@router.post(
    "/analyze/{analysis_id}/rescan",
    response_model=JobAnalysisResponse,
    status_code=status.HTTP_200_OK,
    summary="Re-scan a previously analyzed opportunity as a new record",
    description=(
        "Creates a new analysis linked via parent_analysis_id without overwriting "
        "or mutating the original historical analysis record."
    ),
)
async def rescan_existing_opportunity(
    analysis_id: str,
    payload: JobAnalysisRequest,
    x_user_id: Optional[str] = Header(default=None, alias="X-User-Id"),
    service: AnalysisService = Depends(get_analysis_service),
    platform_repo: PlatformRepository = Depends(get_platform_repo),
) -> JobAnalysisResponse:
    if not _ANALYSIS_ID_RE.match(analysis_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid analysis_id format.",
        )

    existing = await service.get_analysis(analysis_id)
    if existing is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Analysis '{analysis_id}' was not found.",
        )

    owner_user_id = await _resolve_optional_owner(x_user_id, platform_repo)
    if existing.owner_user_id and existing.owner_user_id != owner_user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to re-scan this private analysis record.",
        )

    linked_payload = payload.model_copy(update={"parent_analysis_id": analysis_id})
    return await service.analyze_job(linked_payload, owner_user_id=owner_user_id)


@router.get(
    "/analyze/benchmarks",
    status_code=status.HTTP_200_OK,
    summary="Inspect configured salary benchmark provenance",
    description="Returns curated benchmark sources and configured external verification capabilities.",
)
async def get_intelligence_benchmarks() -> dict:
    cfg = get_settings()
    summary = get_benchmark_metadata_summary()
    summary["external_verification"] = {
        "dns_and_http_checks_enabled": cfg.ENABLE_EXTERNAL_VERIFICATION,
        "external_salary_api_configured": bool(cfg.ADZUNA_APP_ID and cfg.ADZUNA_APP_KEY),
        "corporate_registry_api_configured": bool(cfg.OPENCORPORATES_API_TOKEN),
        "company_enrichment_api_configured": bool(cfg.CLEARBIT_API_KEY),
    }
    return summary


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
