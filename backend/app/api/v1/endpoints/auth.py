"""Authentication and user profile management endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api.dependencies import get_platform_repo
from app.db.repositories.platform_repo import PlatformRepository
from app.schemas.platform import (
    AuthLoginRequest,
    AuthRegisterRequest,
    AuthResponse,
    PasswordChangeRequest,
    ProfileUpdateRequest,
    UserPublicProfile,
)

router = APIRouter(tags=["Authentication & Profile"])


@router.post(
    "/auth/login",
    response_model=AuthResponse,
    status_code=status.HTTP_200_OK,
    summary="Authenticate a Job Seeker or Administrator",
)
async def login(
    payload: AuthLoginRequest,
    repo: PlatformRepository = Depends(get_platform_repo),
) -> AuthResponse:
    user, err, storage_mode = await repo.authenticate_user(
        payload.email, payload.password, expected_role=payload.expected_role
    )
    if err or user is None:
        code = (
            status.HTTP_403_FORBIDDEN
            if err and ("access" in err.lower() or "suspended" in err.lower())
            else status.HTTP_401_UNAUTHORIZED
        )
        raise HTTPException(status_code=code, detail=err or "Invalid credentials.")
    return AuthResponse(user=user, storage_mode=storage_mode)


@router.post(
    "/auth/register",
    response_model=AuthResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new Job Seeker account",
)
async def register_job_seeker(
    payload: AuthRegisterRequest,
    repo: PlatformRepository = Depends(get_platform_repo),
) -> AuthResponse:
    admin_cfg = await repo.get_admin_settings()
    if not admin_cfg.allow_public_registration:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Public registration is currently disabled by the platform administrator.",
        )

    user, err, storage_mode = await repo.register_job_seeker(
        full_name=payload.full_name,
        email=payload.email,
        password=payload.password,
        institution=payload.institution,
    )
    if err or user is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=err or "Account could not be created.",
        )
    return AuthResponse(user=user, storage_mode=storage_mode)


@router.get(
    "/users/me",
    response_model=UserPublicProfile,
    status_code=status.HTTP_200_OK,
    summary="Fetch user profile details",
)
async def get_profile(
    user_id: str = Query(..., min_length=2, max_length=80),
    repo: PlatformRepository = Depends(get_platform_repo),
) -> UserPublicProfile:
    user = await repo.get_user_by_id(user_id)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User profile not found.",
        )
    return user


@router.patch(
    "/users/me",
    response_model=UserPublicProfile,
    status_code=status.HTTP_200_OK,
    summary="Update current user profile",
)
async def update_profile(
    payload: ProfileUpdateRequest,
    repo: PlatformRepository = Depends(get_platform_repo),
) -> UserPublicProfile:
    user = await repo.update_profile(payload)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User profile not found.",
        )
    return user


@router.post(
    "/users/me/password",
    status_code=status.HTTP_200_OK,
    summary="Change current account password",
)
async def change_password(
    payload: PasswordChangeRequest,
    repo: PlatformRepository = Depends(get_platform_repo),
) -> dict:
    ok, err = await repo.change_password(payload)
    if not ok:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=err or "Unable to update password.",
        )
    return {"updated": True, "message": "Password updated successfully."}
