"""Job seeker workspace endpoints: Drafts, Scan History, Saved Jobs, Safety Guidelines, and Settings."""

from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Query, status

from app.api.dependencies import (
    get_container,
    get_dashboard_service,
    get_platform_repo,
)
from app.core.container import AppContainer
from app.db.repositories.platform_repo import PlatformRepository
from app.schemas.analysis import DashboardHistoryResponse, RiskLevel
from app.schemas.platform import (
    JobDraftListResponse,
    JobDraftSchema,
    JobDraftUpsertRequest,
    SafetyChecklistUpdateRequest,
    SavedJobActionResponse,
    SavedJobsListResponse,
    WorkspaceSettingsSchema,
    WorkspaceSettingsUpdateRequest,
)
from app.services.dashboard_service import DashboardService

router = APIRouter(prefix="/workspace", tags=["Job Seeker Workspace"])


async def _require_authenticated_user(
    x_user_id: Optional[str] = Header(default=None, alias="X-User-Id"),
    repo: PlatformRepository = Depends(get_platform_repo),
) -> str:
    candidate = (x_user_id or "").strip()
    if not candidate:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication header X-User-Id is required for private workspace records.",
        )
    user = await repo.get_user_by_id(candidate)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authenticated user session not found.",
        )
    return user.id

SAFETY_MODULES = [
    {
        "id": "mod-advance-fee",
        "category": "Financial Traps",
        "severity": "High",
        "title": "Advance Fees, Deposits & Training Charges",
        "summary": "Any request for registration fees, security deposits, kit charges, or UPI/crypto transfers before onboarding.",
        "red_flag": "Asking ₹500–₹5,000 for verification kits, laptop shipping, or background check fees.",
        "safe_practice": "Legitimate companies cover onboarding costs directly and deduct taxes only via official payroll.",
    },
    {
        "id": "mod-messaging",
        "category": "Communication Channels",
        "severity": "High",
        "title": "Interviews Conducted Exclusively via WhatsApp or Telegram",
        "summary": "Scammers move candidates off corporate email portals into encrypted or ephemeral chat apps.",
        "red_flag": "Text-only chat interviews on Telegram, Signal, or WhatsApp ending in instant offers.",
        "safe_practice": "Verify interview invites on official company career portals or scheduled video calls from verified domains.",
    },
    {
        "id": "mod-identity",
        "category": "Identity Theft",
        "severity": "High",
        "title": "Early Requests for Banking, OTP, Aadhaar, PAN, or Passport",
        "summary": "Collecting financial credentials or government IDs prior to a verified formal offer contract.",
        "red_flag": "Google Forms or chat recruiters demanding bank account logins, OTPs, or ID scans to 'reserve' an offer.",
        "safe_practice": "Never share OTPs or banking passwords; submit statutory IDs only inside official HR onboarding portals.",
    },
    {
        "id": "mod-webmail",
        "category": "Recruiter Verification",
        "severity": "Medium",
        "title": "Free Webmail Domains Claiming Major Brand Names",
        "summary": "Recruiters emailing from gmail.com, outlook.com, or disposable domains while impersonating large enterprises.",
        "red_flag": "hr.infosys.careersdesk@gmail.com sending offer letters without a matching corporate MX domain.",
        "safe_practice": "Cross-check domain ownership and confirm roles directly on the company's official /careers page.",
    },
    {
        "id": "mod-wfh",
        "category": "Compensation Anomalies",
        "severity": "Medium",
        "title": "Unrealistic Remote Pay & No-Experience Promises",
        "summary": "Guaranteed instant selection offering unusually high stipends for minimal daily data-entry tasks.",
        "red_flag": "Earn ₹50,000/month for 2 hours/day copying text with no technical screening or interview.",
        "safe_practice": "Benchmark stipends against market ranges and expect structured technical or HR interviews.",
    },
    {
        "id": "mod-phishing",
        "category": "Link Hygiene",
        "severity": "Medium",
        "title": "Shortened URLs & Lookalike Login Pages",
        "summary": "Obscured redirects (bit.ly, tinyurl) masking phishing portals or malware downloads.",
        "red_flag": "Short links prompting you to sign in with Google, Microsoft, or banking credentials to apply.",
        "safe_practice": "Inspect full destination domains carefully and avoid entering personal passwords on unfamiliar forms.",
    },
]

CHECKLIST_ITEMS = [
    {
        "id": "chk-domain",
        "title": "Verified Official Company Domain",
        "description": "Confirm the recruiter's email domain matches the employer's official website careers page.",
    },
    {
        "id": "chk-no-fee",
        "title": "Zero Payment or Deposit Demand",
        "description": "Confirm no registration fee, training deposit, or equipment prepayment is required.",
    },
    {
        "id": "chk-channel",
        "title": "Official Interview Process",
        "description": "Ensure screening happens via verifiable email/video calls rather than WhatsApp/Telegram-only chat.",
    },
    {
        "id": "chk-pii",
        "title": "Protected Personal & Banking Info",
        "description": "Do not send Aadhaar/PAN, SSN, passport, OTPs, or bank credentials before signing a verified contract.",
    },
    {
        "id": "chk-benchmark",
        "title": "Realistic Compensation & Role Scope",
        "description": "Cross-check salary claims and job duties against standard market compensation.",
    },
]


@router.get(
    "/drafts",
    response_model=JobDraftListResponse,
    status_code=status.HTTP_200_OK,
    summary="List saved job submission drafts for the authenticated user",
)
async def list_user_drafts(
    auth_user_id: str = Depends(_require_authenticated_user),
    user_id: Optional[str] = Query(default=None, min_length=2, max_length=80),
    repo: PlatformRepository = Depends(get_platform_repo),
) -> JobDraftListResponse:
    if user_id and user_id != auth_user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: cannot list drafts belonging to another user.",
        )
    drafts, storage_mode = await repo.list_drafts_for_user(auth_user_id)
    return JobDraftListResponse(
        user_id=auth_user_id,
        total=len(drafts),
        drafts=drafts,
        storage_mode=storage_mode,
    )


@router.post(
    "/drafts",
    response_model=JobDraftSchema,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new user-owned job submission draft",
)
async def create_user_draft(
    payload: JobDraftUpsertRequest,
    auth_user_id: str = Depends(_require_authenticated_user),
    repo: PlatformRepository = Depends(get_platform_repo),
) -> JobDraftSchema:
    if payload.user_id and payload.user_id != auth_user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: cannot create drafts for another user.",
        )
    return await repo.create_draft_for_user(auth_user_id, payload)


@router.get(
    "/drafts/{draft_id}",
    response_model=JobDraftSchema,
    status_code=status.HTTP_200_OK,
    summary="Get a single saved job submission draft",
)
async def get_user_draft(
    draft_id: str,
    auth_user_id: str = Depends(_require_authenticated_user),
    repo: PlatformRepository = Depends(get_platform_repo),
) -> JobDraftSchema:
    outcome, draft = await repo.get_draft_for_user(draft_id, auth_user_id)
    if outcome == "forbidden":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: you do not own this draft.",
        )
    if outcome == "not_found" or draft is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Draft '{draft_id}' was not found.",
        )
    return draft


@router.patch(
    "/drafts/{draft_id}",
    response_model=JobDraftSchema,
    status_code=status.HTTP_200_OK,
    summary="Update a saved job submission draft",
)
async def update_user_draft(
    draft_id: str,
    payload: JobDraftUpsertRequest,
    auth_user_id: str = Depends(_require_authenticated_user),
    repo: PlatformRepository = Depends(get_platform_repo),
) -> JobDraftSchema:
    if payload.user_id and payload.user_id != auth_user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: cannot transfer draft ownership.",
        )
    outcome, draft = await repo.update_draft_for_user(
        draft_id, auth_user_id, payload
    )
    if outcome == "forbidden":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: you do not own this draft.",
        )
    if outcome == "not_found" or draft is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Draft '{draft_id}' was not found.",
        )
    return draft


@router.delete(
    "/drafts/{draft_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete a saved job submission draft",
)
async def delete_user_draft(
    draft_id: str,
    auth_user_id: str = Depends(_require_authenticated_user),
    repo: PlatformRepository = Depends(get_platform_repo),
) -> dict:
    outcome = await repo.delete_draft_for_user(draft_id, auth_user_id)
    if outcome == "not_found":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Draft '{draft_id}' was not found.",
        )
    if outcome == "forbidden":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: you do not own this draft.",
        )
    return {"deleted": True, "draft_id": draft_id}


@router.get(
    "/scan-history",
    response_model=DashboardHistoryResponse,
    status_code=status.HTTP_200_OK,
    summary="List completed job scan history belonging to the authenticated user",
)
async def list_user_scan_history(
    auth_user_id: str = Depends(_require_authenticated_user),
    limit: int = Query(default=30, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    risk_level: Optional[RiskLevel] = Query(default=None),
    dashboard_service: DashboardService = Depends(get_dashboard_service),
) -> DashboardHistoryResponse:
    return await dashboard_service.get_history(
        limit=limit,
        offset=offset,
        risk_level=risk_level,
        owner_user_id=auth_user_id,
    )


@router.get(
    "/saved-jobs",
    response_model=SavedJobsListResponse,
    status_code=status.HTTP_200_OK,
    summary="List saved job analyses for a user",
)
async def list_saved_jobs(
    user_id: str = Query(default="usr-job-seeker-01", min_length=2, max_length=80),
    container: AppContainer = Depends(get_container),
) -> SavedJobsListResponse:
    saved_ids, storage_mode = await container.platform_repo.get_saved_job_ids(user_id)
    joined_items = []
    for aid in saved_ids:
        found = await container.analysis_repo.get_analysis_by_id(aid)
        if found is not None:
            joined_items.append(found.model_dump(mode="json"))

    return SavedJobsListResponse(
        user_id=user_id,
        saved_ids=saved_ids,
        items=joined_items,
        storage_mode=storage_mode,
    )


@router.post(
    "/saved-jobs/{analysis_id}",
    response_model=SavedJobActionResponse,
    status_code=status.HTTP_200_OK,
    summary="Save an analyzed job posting",
)
async def save_job(
    analysis_id: str,
    user_id: str = Query(default="usr-job-seeker-01", min_length=2, max_length=80),
    repo: PlatformRepository = Depends(get_platform_repo),
) -> SavedJobActionResponse:
    saved_ids = await repo.save_job_for_user(user_id, analysis_id)
    return SavedJobActionResponse(
        user_id=user_id,
        analysis_id=analysis_id,
        saved=True,
        saved_ids=saved_ids,
    )


@router.delete(
    "/saved-jobs/{analysis_id}",
    response_model=SavedJobActionResponse,
    status_code=status.HTTP_200_OK,
    summary="Remove a job posting from saved list",
)
async def remove_saved_job(
    analysis_id: str,
    user_id: str = Query(default="usr-job-seeker-01", min_length=2, max_length=80),
    repo: PlatformRepository = Depends(get_platform_repo),
) -> SavedJobActionResponse:
    saved_ids = await repo.remove_saved_job_for_user(user_id, analysis_id)
    return SavedJobActionResponse(
        user_id=user_id,
        analysis_id=analysis_id,
        saved=False,
        saved_ids=saved_ids,
    )


@router.get(
    "/safety-guidelines",
    status_code=status.HTTP_200_OK,
    summary="Fetch recruitment fraud awareness modules and persisted checklist progress",
)
async def get_safety_guidelines(
    user_id: str = Query(default="usr-job-seeker-01", min_length=2, max_length=80),
    repo: PlatformRepository = Depends(get_platform_repo),
) -> dict:
    completed_ids = await repo.get_checklist_completed(user_id)
    return {
        "modules": SAFETY_MODULES,
        "checklist": CHECKLIST_ITEMS,
        "completed_ids": completed_ids,
    }


@router.patch(
    "/safety-guidelines/checklist",
    status_code=status.HTTP_200_OK,
    summary="Update completed verification checklist items",
)
async def update_safety_checklist(
    payload: SafetyChecklistUpdateRequest,
    repo: PlatformRepository = Depends(get_platform_repo),
) -> dict:
    updated = await repo.save_checklist_completed(
        payload.user_id, payload.completed_ids
    )
    return {"user_id": payload.user_id, "completed_ids": updated}


@router.get(
    "/settings",
    response_model=WorkspaceSettingsSchema,
    status_code=status.HTTP_200_OK,
    summary="Fetch user workspace settings",
)
async def get_workspace_settings(
    user_id: str = Query(default="usr-job-seeker-01", min_length=2, max_length=80),
    repo: PlatformRepository = Depends(get_platform_repo),
) -> WorkspaceSettingsSchema:
    return await repo.get_workspace_settings(user_id)


@router.patch(
    "/settings",
    response_model=WorkspaceSettingsSchema,
    status_code=status.HTTP_200_OK,
    summary="Save user workspace settings",
)
async def update_workspace_settings(
    payload: WorkspaceSettingsUpdateRequest,
    repo: PlatformRepository = Depends(get_platform_repo),
) -> WorkspaceSettingsSchema:
    return await repo.update_workspace_settings(payload)
