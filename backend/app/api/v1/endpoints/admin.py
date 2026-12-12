"""Administrative console endpoints: Users, Jobs, Datasets, Models, Settings."""

from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Query, status

from app.api.dependencies import get_container
from app.core.container import AppContainer
from app.ml.preprocessing import CANONICAL_KAGGLE_FEATURE_ORDER
from app.schemas.analysis import DashboardHistoryResponse, RiskLevel
from app.schemas.platform import (
    AdminModelTelemetryResponse,
    AdminSettingsSchema,
    AdminSettingsUpdateRequest,
    AdminUsersListResponse,
    AdminUserUpdateRequest,
    DatasetCreateRequest,
    DatasetListResponse,
    DatasetRecordSchema,
    UserPublicProfile,
)

router = APIRouter(prefix="/admin", tags=["Admin Console"])


async def _guard_optional_admin_header(
    x_user_id: Optional[str] = Header(default=None, alias="X-User-Id"),
    container: AppContainer = Depends(get_container),
) -> Optional[UserPublicProfile]:
    """Reject requests explicitly presenting non-admin credentials with 403 Forbidden."""
    candidate = (x_user_id or "").strip()
    if not candidate:
        return None
    user = await container.platform_repo.get_user_by_id(candidate)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unrecognized X-User-Id session.",
        )
    if user.role != "admin":
        await container.admin_intel_repo.record_security_event(
            actor_email=user.email,
            event_type="Unauthorized /admin API Request",
            status="blocked",
            details=f"Non-admin role ({user.role}) rejected at /admin route.",
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator role is required.",
        )
    return user


@router.get(
    "/users",
    response_model=AdminUsersListResponse,
    status_code=status.HTTP_200_OK,
    summary="List all registered user and admin accounts",
)
async def list_admin_users(
    actor: Optional[UserPublicProfile] = Depends(_guard_optional_admin_header),
    container: AppContainer = Depends(get_container),
) -> AdminUsersListResponse:
    users, storage_mode = await container.platform_repo.list_users_for_admin()
    active_count = sum(1 for u in users if u.status == "active")
    suspended_count = sum(1 for u in users if u.status == "suspended")
    job_seeker_count = sum(1 for u in users if u.role == "job_seeker")
    admin_count = sum(1 for u in users if u.role == "admin")
    return AdminUsersListResponse(
        total=len(users),
        active_count=active_count,
        suspended_count=suspended_count,
        job_seeker_count=job_seeker_count,
        admin_count=admin_count,
        users=users,
        storage_mode=storage_mode,
    )


@router.patch(
    "/users/{user_id}",
    response_model=UserPublicProfile,
    status_code=status.HTTP_200_OK,
    summary="Update user status, institution, or role tier",
)
async def update_admin_user(
    user_id: str,
    payload: AdminUserUpdateRequest,
    actor: Optional[UserPublicProfile] = Depends(_guard_optional_admin_header),
    container: AppContainer = Depends(get_container),
) -> UserPublicProfile:
    if payload.role_tier is not None and actor is not None and actor.role_tier != "super_admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Super Admin accounts can change user role tiers.",
        )
    updated, err = await container.platform_repo.admin_update_user(user_id, payload)
    if err or updated is None:
        code = (
            status.HTTP_400_BAD_REQUEST
            if err and ("cannot" in err.lower() or "demot" in err.lower())
            else status.HTTP_404_NOT_FOUND
        )
        raise HTTPException(status_code=code, detail=err or "User not found.")
    await container.admin_intel_repo.append_audit_log(
        actor_id=actor.id if actor else "system-admin",
        actor_name=actor.full_name if actor else "System Admin",
        action="USER_UPDATED",
        target_type="user",
        target_id=user_id,
        updated_value=f"status={updated.status}, role_tier={updated.role_tier}",
    )
    return updated


@router.delete(
    "/users/{user_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete a non-admin account",
)
async def delete_admin_user(
    user_id: str,
    actor: Optional[UserPublicProfile] = Depends(_guard_optional_admin_header),
    container: AppContainer = Depends(get_container),
) -> dict:
    ok, err = await container.platform_repo.admin_delete_user(user_id)
    if not ok:
        code = (
            status.HTTP_400_BAD_REQUEST
            if err and "cannot" in err.lower()
            else status.HTTP_404_NOT_FOUND
        )
        raise HTTPException(status_code=code, detail=err or "User not found.")
    await container.admin_intel_repo.append_audit_log(
        actor_id=actor.id if actor else "system-admin",
        actor_name=actor.full_name if actor else "System Admin",
        action="USER_DELETED",
        target_type="user",
        target_id=user_id,
    )
    return {"deleted": True, "user_id": user_id}


@router.get(
    "/jobs",
    response_model=DashboardHistoryResponse,
    status_code=status.HTTP_200_OK,
    summary="Search and monitor analyzed job postings across the platform",
)
async def list_monitored_jobs(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    risk_level: Optional[RiskLevel] = Query(default=None),
    q: Optional[str] = Query(default=None, max_length=120),
    actor: Optional[UserPublicProfile] = Depends(_guard_optional_admin_header),
    container: AppContainer = Depends(get_container),
) -> DashboardHistoryResponse:
    total, items, storage_mode = await container.analysis_repo.list_analyses_filtered(
        limit=limit, offset=offset, risk_level=risk_level, q=q
    )
    return DashboardHistoryResponse(
        total=total,
        limit=limit,
        offset=offset,
        storage_mode=storage_mode,
        items=items,
    )


@router.get(
    "/datasets",
    response_model=DatasetListResponse,
    status_code=status.HTTP_200_OK,
    summary="List registered datasets and canonical preprocessing columns",
)
async def list_datasets(
    actor: Optional[UserPublicProfile] = Depends(_guard_optional_admin_header),
    container: AppContainer = Depends(get_container),
) -> DatasetListResponse:
    datasets, canonical_columns, storage_mode = (
        await container.platform_repo.list_datasets()
    )
    return DatasetListResponse(
        total=len(datasets),
        datasets=datasets,
        canonical_columns=canonical_columns,
        storage_mode=storage_mode,
    )


@router.post(
    "/datasets",
    response_model=DatasetRecordSchema,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new dataset or upload CSV/JSON labeled rows",
)
async def create_dataset(
    payload: DatasetCreateRequest,
    actor: Optional[UserPublicProfile] = Depends(_guard_optional_admin_header),
    container: AppContainer = Depends(get_container),
) -> DatasetRecordSchema:
    try:
        created = await container.platform_repo.create_dataset(payload)
        await container.admin_intel_repo.append_audit_log(
            actor_id=actor.id if actor else "system-admin",
            actor_name=actor.full_name if actor else "System Admin",
            action="DATASET_REGISTERED",
            target_type="dataset",
            target_id=created.id,
            updated_value=f"{created.name} ({created.row_count} rows)",
        )
        return created
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid dataset payload: {exc}",
        ) from exc


@router.delete(
    "/datasets/{dataset_id}",
    status_code=status.HTTP_200_OK,
    summary="Remove a custom dataset entry",
)
async def delete_dataset(
    dataset_id: str,
    actor: Optional[UserPublicProfile] = Depends(_guard_optional_admin_header),
    container: AppContainer = Depends(get_container),
) -> dict:
    ok, err = await container.platform_repo.delete_dataset(dataset_id)
    if not ok:
        code = (
            status.HTTP_400_BAD_REQUEST
            if err and "cannot" in err.lower()
            else status.HTTP_404_NOT_FOUND
        )
        raise HTTPException(status_code=code, detail=err or "Dataset not found.")
    return {"deleted": True, "dataset_id": dataset_id}


@router.get(
    "/models",
    response_model=AdminModelTelemetryResponse,
    status_code=status.HTTP_200_OK,
    summary="Inspect live ML artifact status and score distributions",
)
async def get_model_telemetry(
    actor: Optional[UserPublicProfile] = Depends(_guard_optional_admin_header),
    container: AppContainer = Depends(get_container),
) -> AdminModelTelemetryResponse:
    artifact = container.model_loader.get_artifact()
    stats = await container.analysis_repo.get_aggregated_stats()
    score_buckets = await container.analysis_repo.get_score_distribution()
    admin_cfg = await container.platform_repo.get_admin_settings()

    return AdminModelTelemetryResponse(
        model_name=artifact.model_name,
        model_status=artifact.model_status,
        is_demo_fallback=artifact.is_demo_fallback,
        supports_predict_proba=artifact.supports_predict_proba,
        load_error=artifact.load_error,
        loaded_at=artifact.loaded_at,
        expected_features=list(artifact.expected_features or []),
        canonical_features=list(CANONICAL_KAGGLE_FEATURE_ORDER),
        storage_mode=container.db_manager.storage_mode,
        total_analyses=stats["total_analyses"],
        average_risk_score=stats["average_risk_score"],
        fraud_prediction_threshold=admin_cfg.fraud_prediction_threshold,
        ml_enable_shap=admin_cfg.ml_enable_shap,
        score_buckets=score_buckets,
        top_indicator_categories=stats["top_indicator_categories"],
    )


@router.post(
    "/models/reload",
    response_model=AdminModelTelemetryResponse,
    status_code=status.HTTP_200_OK,
    summary="Reload configured ML model artifacts without restarting the server",
)
async def reload_model_artifact(
    actor: Optional[UserPublicProfile] = Depends(_guard_optional_admin_header),
    container: AppContainer = Depends(get_container),
) -> AdminModelTelemetryResponse:
    container.model_loader.load(force_reload=True)
    return await get_model_telemetry(actor=actor, container=container)


@router.get(
    "/settings",
    response_model=AdminSettingsSchema,
    status_code=status.HTTP_200_OK,
    summary="Read global platform thresholds and flags",
)
async def get_admin_settings(
    actor: Optional[UserPublicProfile] = Depends(_guard_optional_admin_header),
    container: AppContainer = Depends(get_container),
) -> AdminSettingsSchema:
    return await container.platform_repo.get_admin_settings()


@router.patch(
    "/settings",
    response_model=AdminSettingsSchema,
    status_code=status.HTTP_200_OK,
    summary="Update global platform thresholds and registration settings",
)
async def update_admin_settings(
    payload: AdminSettingsUpdateRequest,
    actor: Optional[UserPublicProfile] = Depends(_guard_optional_admin_header),
    container: AppContainer = Depends(get_container),
) -> AdminSettingsSchema:
    updated = await container.platform_repo.update_admin_settings(payload)
    await container.admin_intel_repo.append_audit_log(
        actor_id=actor.id if actor else "system-admin",
        actor_name=actor.full_name if actor else "System Admin",
        action="SETTINGS_UPDATED",
        target_type="admin_settings",
        target_id="global",
        updated_value=f"high={updated.high_risk_threshold}, pred={updated.fraud_prediction_threshold}",
    )
    return updated
