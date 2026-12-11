"""Job seeker workspace endpoints: Saved Jobs, Safety Guidelines, and Settings."""

from fastapi import APIRouter, Depends, Query, status

from app.api.dependencies import get_container, get_platform_repo
from app.core.container import AppContainer
from app.db.repositories.platform_repo import PlatformRepository
from app.schemas.platform import (
    SafetyChecklistUpdateRequest,
    SavedJobActionResponse,
    SavedJobsListResponse,
    WorkspaceSettingsSchema,
    WorkspaceSettingsUpdateRequest,
)

router = APIRouter(prefix="/workspace", tags=["Job Seeker Workspace"])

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
