"""Unified persistence repository for users, workspace data, datasets, and settings."""

import asyncio
import csv
import hashlib
import hmac
import io
import json
import secrets
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

from app.db.client import DatabaseManager
from app.ml.preprocessing import CANONICAL_FEATURE_TYPES, CANONICAL_KAGGLE_FEATURE_ORDER
from app.schemas.platform import (
    AdminSettingsSchema,
    AdminSettingsUpdateRequest,
    AdminUserUpdateRequest,
    DatasetCreateRequest,
    DatasetRecordSchema,
    JobDraftSchema,
    JobDraftUpsertRequest,
    PasswordChangeRequest,
    ProfileUpdateRequest,
    UserPublicProfile,
    WorkspaceSettingsSchema,
    WorkspaceSettingsUpdateRequest,
)

COLLECTION_USERS = "users"
COLLECTION_SAVED_JOBS = "saved_jobs"
COLLECTION_JOB_DRAFTS = "job_drafts"
COLLECTION_SAFETY_CHECKLISTS = "safety_checklists"
COLLECTION_WORKSPACE_SETTINGS = "workspace_settings"
COLLECTION_ADMIN_SETTINGS = "admin_settings"
COLLECTION_DATASETS = "datasets"


def _hash_password(password: str, salt: Optional[str] = None) -> str:
    salt_val = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt_val.encode("utf-8"), 120_000
    ).hex()
    return f"pbkdf2_sha256${salt_val}${digest}"


def _verify_password(password: str, encoded: str) -> bool:
    parts = encoded.split("$")
    if len(parts) != 3 or parts[0] != "pbkdf2_sha256":
        return hmac.compare_digest(password, encoded)
    _, salt_val, expected_digest = parts
    candidate = _hash_password(password, salt=salt_val)
    return hmac.compare_digest(candidate, f"pbkdf2_sha256${salt_val}${expected_digest}")


def _now_utc() -> datetime:
    return datetime.now(timezone.utc)


def _initial_users() -> List[Dict[str, Any]]:
    return [
        {
            "id": "usr-job-seeker-01",
            "full_name": "Aarav Mehta",
            "email": "jobseeker@jobsentinel.demo",
            "role": "job_seeker",
            "status": "active",
            "institution": "Job Seeker Demo Workspace",
            "headline": "Computer Science Undergraduate",
            "phone": None,
            "bio": "Reviewing internship and full-time software listings prior to applying.",
            "avatar_url": None,
            "joined_at": datetime(2026, 10, 14, 9, 0, tzinfo=timezone.utc),
            "scans_count": 4,
            "password_hash": _hash_password("User@123"),
        },
        {
            "id": "usr-admin-01",
            "full_name": "Security Operations Lead",
            "email": "admin@jobsentinel.demo",
            "role": "admin",
            "status": "active",
            "institution": "JobSentinel AI Moderation",
            "headline": "Trust & Safety Administrator",
            "phone": None,
            "bio": "Monitors fraud patterns, scam reports, and ML pipeline status.",
            "avatar_url": None,
            "joined_at": datetime(2026, 9, 1, 8, 0, tzinfo=timezone.utc),
            "scans_count": 0,
            "password_hash": _hash_password("Admin@123"),
        },
        {
            "id": "usr-job-seeker-02",
            "full_name": "Priya Nair",
            "email": "priya.nair@campus.demo",
            "role": "job_seeker",
            "status": "active",
            "institution": "National Institute of Technology",
            "headline": "Final-Year Electronics & AI Student",
            "phone": None,
            "bio": None,
            "avatar_url": None,
            "joined_at": datetime(2026, 11, 2, 11, 30, tzinfo=timezone.utc),
            "scans_count": 6,
            "password_hash": _hash_password("Campus@123"),
        },
        {
            "id": "usr-job-seeker-03",
            "full_name": "Rohan Kulkarni",
            "email": "rohan.k@gradportal.demo",
            "role": "job_seeker",
            "status": "active",
            "institution": "Pune Career Center",
            "headline": "Data Analytics Graduate",
            "phone": None,
            "bio": None,
            "avatar_url": None,
            "joined_at": datetime(2026, 11, 18, 15, 15, tzinfo=timezone.utc),
            "scans_count": 2,
            "password_hash": _hash_password("Grad@123"),
        },
        {
            "id": "usr-job-seeker-04",
            "full_name": "Maya Chen",
            "email": "maya.chen@university.demo",
            "role": "job_seeker",
            "status": "suspended",
            "institution": "Pacific State University",
            "headline": "Product Design Intern Candidate",
            "phone": None,
            "bio": None,
            "avatar_url": None,
            "joined_at": datetime(2026, 12, 1, 10, 0, tzinfo=timezone.utc),
            "scans_count": 1,
            "password_hash": _hash_password("Design@123"),
        },
    ]


def _initial_datasets() -> List[Dict[str, Any]]:
    return [
        {
            "id": "ds-emscad-schema",
            "name": "EMSCAD / Fake Job Postings Schema v1",
            "source": "Built-in Canonical Feature Schema",
            "description": (
                "Reference 16-feature preprocessing schema aligned with Kaggle Fake Job Postings "
                "for AutoScientist model inference and CSV validation."
            ),
            "row_count": 0,
            "fraudulent_count": 0,
            "genuine_count": 0,
            "columns": list(CANONICAL_KAGGLE_FEATURE_ORDER),
            "is_builtin": True,
            "created_at": datetime(2026, 9, 15, 12, 0, tzinfo=timezone.utc),
        }
    ]


class PlatformRepository:
    """Persists users, bookmarks, checklists, datasets, and runtime settings."""

    def __init__(self, db_manager: DatabaseManager) -> None:
        self.db_manager = db_manager
        self._lock = asyncio.Lock()
        self._users: Dict[str, Dict[str, Any]] = {
            u["id"]: u for u in _initial_users()
        }
        self._saved_jobs: Dict[str, List[str]] = {}
        self._drafts: Dict[str, Dict[str, Any]] = {}
        self._checklists: Dict[str, List[str]] = {}
        self._workspace_settings: Dict[str, Dict[str, Any]] = {}
        self._admin_settings: Dict[str, Any] = {
            "high_risk_threshold": 65,
            "medium_risk_threshold": 30,
            "fraud_prediction_threshold": 45,
            "allow_public_registration": True,
            "ml_enable_shap": True,
            "updated_at": _now_utc(),
        }
        self._datasets: List[Dict[str, Any]] = _initial_datasets()

    @staticmethod
    def _to_public_user(doc: Dict[str, Any]) -> UserPublicProfile:
        clean = dict(doc)
        clean.pop("password_hash", None)
        clean.pop("_id", None)
        clean.setdefault("role_tier", "super_admin" if clean.get("role") == "admin" else "user")
        return UserPublicProfile.model_validate(clean)
        return UserPublicProfile.model_validate(clean)

    # ---------------- Users & Authentication ----------------

    async def ensure_seed_users_in_db(self) -> None:
        """Seed initial demo accounts into MongoDB if collection is empty."""
        db = self.db_manager.database
        if db is None:
            return
        count = await db[COLLECTION_USERS].count_documents({})
        if count == 0:
            await db[COLLECTION_USERS].insert_many([dict(u) for u in _initial_users()])

    async def authenticate_user(
        self,
        email: str,
        password: str,
        expected_role: Optional[str] = None,
    ) -> Tuple[Optional[UserPublicProfile], Optional[str], str]:
        """Validate email/password; return (profile, error_detail, storage_mode)."""
        normalized = email.strip().lower()
        db = self.db_manager.database
        if db is not None:
            await self.ensure_seed_users_in_db()
            doc = await db[COLLECTION_USERS].find_one({"email": normalized}, {"_id": 0})
            storage_mode = "mongodb"
        else:
            async with self._lock:
                doc = next(
                    (
                        u
                        for u in self._users.values()
                        if u["email"].lower() == normalized
                    ),
                    None,
                )
            storage_mode = "in_memory"

        if not doc or not _verify_password(password, doc.get("password_hash", "")):
            return None, "Invalid email or password.", storage_mode

        if expected_role and doc.get("role") != expected_role:
            return (
                None,
                f"This account does not have {expected_role.replace('_', ' ')} access.",
                storage_mode,
            )

        if doc.get("status") == "suspended":
            return None, "This account is currently suspended.", storage_mode

        return self._to_public_user(doc), None, storage_mode

    async def register_job_seeker(
        self,
        *,
        full_name: str,
        email: str,
        password: str,
        institution: Optional[str] = None,
    ) -> Tuple[Optional[UserPublicProfile], Optional[str], str]:
        """Register a new job seeker account safely (never admin)."""
        normalized = email.strip().lower()
        db = self.db_manager.database
        if db is not None:
            await self.ensure_seed_users_in_db()
            existing = await db[COLLECTION_USERS].find_one({"email": normalized})
            if existing:
                return (
                    None,
                    "An account with this email already exists. Please sign in instead.",
                    "mongodb",
                )
            doc = {
                "id": f"usr-js-{uuid.uuid4().hex[:10]}",
                "full_name": full_name.strip(),
                "email": normalized,
                "role": "job_seeker",
                "status": "active",
                "institution": (institution or "").strip() or None,
                "headline": None,
                "phone": None,
                "bio": None,
                "avatar_url": None,
                "joined_at": _now_utc(),
                "scans_count": 0,
                "password_hash": _hash_password(password),
            }
            await db[COLLECTION_USERS].insert_one(dict(doc))
            return self._to_public_user(doc), None, "mongodb"

        async with self._lock:
            if any(u["email"].lower() == normalized for u in self._users.values()):
                return (
                    None,
                    "An account with this email already exists. Please sign in instead.",
                    "in_memory",
                )
            doc = {
                "id": f"usr-js-{uuid.uuid4().hex[:10]}",
                "full_name": full_name.strip(),
                "email": normalized,
                "role": "job_seeker",
                "status": "active",
                "institution": (institution or "").strip() or None,
                "headline": None,
                "phone": None,
                "bio": None,
                "avatar_url": None,
                "joined_at": _now_utc(),
                "scans_count": 0,
                "password_hash": _hash_password(password),
            }
            self._users[doc["id"]] = doc
            return self._to_public_user(doc), None, "in_memory"

    async def get_user_by_id(self, user_id: str) -> Optional[UserPublicProfile]:
        """Fetch a user profile by user_id."""
        db = self.db_manager.database
        if db is not None:
            await self.ensure_seed_users_in_db()
            doc = await db[COLLECTION_USERS].find_one({"id": user_id}, {"_id": 0})
            return self._to_public_user(doc) if doc else None

        async with self._lock:
            doc = self._users.get(user_id)
            return self._to_public_user(doc) if doc else None

    async def update_profile(
        self, payload: ProfileUpdateRequest
    ) -> Optional[UserPublicProfile]:
        """Update editable profile metadata for a user."""
        updates = {
            "full_name": payload.full_name.strip(),
            "institution": (payload.institution or "").strip() or None,
            "headline": (payload.headline or "").strip() or None,
            "phone": (payload.phone or "").strip() or None,
            "bio": (payload.bio or "").strip() or None,
        }
        db = self.db_manager.database
        if db is not None:
            await self.ensure_seed_users_in_db()
            res = await db[COLLECTION_USERS].update_one(
                {"id": payload.user_id}, {"$set": updates}
            )
            if res.matched_count == 0:
                return None
            doc = await db[COLLECTION_USERS].find_one({"id": payload.user_id}, {"_id": 0})
            return self._to_public_user(doc) if doc else None

        async with self._lock:
            doc = self._users.get(payload.user_id)
            if not doc:
                return None
            doc.update(updates)
            return self._to_public_user(doc)

    async def change_password(self, payload: PasswordChangeRequest) -> Tuple[bool, Optional[str]]:
        """Verify current password and update password hash."""
        db = self.db_manager.database
        if db is not None:
            await self.ensure_seed_users_in_db()
            doc = await db[COLLECTION_USERS].find_one({"id": payload.user_id}, {"_id": 0})
            if not doc:
                return False, "Account not found."
            if not _verify_password(payload.current_password, doc.get("password_hash", "")):
                return False, "Current password is incorrect."
            await db[COLLECTION_USERS].update_one(
                {"id": payload.user_id},
                {"$set": {"password_hash": _hash_password(payload.new_password)}},
            )
            return True, None

        async with self._lock:
            doc = self._users.get(payload.user_id)
            if not doc:
                return False, "Account not found."
            if not _verify_password(payload.current_password, doc.get("password_hash", "")):
                return False, "Current password is incorrect."
            doc["password_hash"] = _hash_password(payload.new_password)
            return True, None

    async def list_users_for_admin(self) -> Tuple[List[UserPublicProfile], str]:
        """Return full user directory ordered newest-first."""
        db = self.db_manager.database
        if db is not None:
            await self.ensure_seed_users_in_db()
            docs = await (
                db[COLLECTION_USERS]
                .find({}, {"_id": 0})
                .sort("joined_at", -1)
                .to_list(length=500)
            )
            return [self._to_public_user(d) for d in docs], "mongodb"

        async with self._lock:
            docs = sorted(
                self._users.values(),
                key=lambda u: u["joined_at"],
                reverse=True,
            )
            return [self._to_public_user(d) for d in docs], "in_memory"

    async def admin_update_user(
        self, user_id: str, payload: AdminUserUpdateRequest
    ) -> Tuple[Optional[UserPublicProfile], Optional[str]]:
        """Allow administrators to suspend/activate non-admin accounts."""
        db = self.db_manager.database
        if db is not None:
            doc = await db[COLLECTION_USERS].find_one({"id": user_id}, {"_id": 0})
            if not doc:
                return None, "User not found."
            if doc.get("role") == "admin" and payload.status == "suspended":
                return None, "Administrator accounts cannot be suspended."
            updates: Dict[str, Any] = {}
            if payload.status is not None:
                updates["status"] = payload.status
            if payload.institution is not None:
                updates["institution"] = payload.institution.strip() or None
            if payload.role_tier is not None:
                if doc.get("id") == "usr-admin-01" and payload.role_tier != "super_admin":
                    return None, "Primary Super Admin role tier cannot be demoted."
                updates["role_tier"] = payload.role_tier
                updates["role"] = "admin" if payload.role_tier in ("super_admin", "admin", "moderator") else "job_seeker"
            if updates:
                await db[COLLECTION_USERS].update_one({"id": user_id}, {"$set": updates})
            updated = await db[COLLECTION_USERS].find_one({"id": user_id}, {"_id": 0})
            return (self._to_public_user(updated) if updated else None), None

        async with self._lock:
            doc = self._users.get(user_id)
            if not doc:
                return None, "User not found."
            if doc.get("role") == "admin" and payload.status == "suspended":
                return None, "Administrator accounts cannot be suspended."
            if payload.status is not None:
                doc["status"] = payload.status
            if payload.institution is not None:
                doc["institution"] = payload.institution.strip() or None
            if payload.role_tier is not None:
                if doc.get("id") == "usr-admin-01" and payload.role_tier != "super_admin":
                    return None, "Primary Super Admin role tier cannot be demoted."
                doc["role_tier"] = payload.role_tier
                doc["role"] = "admin" if payload.role_tier in ("super_admin", "admin", "moderator") else "job_seeker"
            return self._to_public_user(doc), None

    async def admin_delete_user(self, user_id: str) -> Tuple[bool, Optional[str]]:
        """Delete a non-admin account."""
        db = self.db_manager.database
        if db is not None:
            doc = await db[COLLECTION_USERS].find_one({"id": user_id}, {"_id": 0})
            if not doc:
                return False, "User not found."
            if doc.get("role") == "admin":
                return False, "Administrator accounts cannot be deleted."
            res = await db[COLLECTION_USERS].delete_one({"id": user_id})
            return bool(res.deleted_count), None

        async with self._lock:
            doc = self._users.get(user_id)
            if not doc:
                return False, "User not found."
            if doc.get("role") == "admin":
                return False, "Administrator accounts cannot be deleted."
            self._users.pop(user_id, None)
            return True, None

    # ---------------- Saved Jobs ----------------

    async def get_saved_job_ids(self, user_id: str) -> Tuple[List[str], str]:
        db = self.db_manager.database
        if db is not None:
            doc = await db[COLLECTION_SAVED_JOBS].find_one({"user_id": user_id}, {"_id": 0})
            return list((doc or {}).get("analysis_ids", [])), "mongodb"

        async with self._lock:
            return list(self._saved_jobs.get(user_id, [])), "in_memory"

    async def save_job_for_user(self, user_id: str, analysis_id: str) -> List[str]:
        db = self.db_manager.database
        if db is not None:
            doc = await db[COLLECTION_SAVED_JOBS].find_one({"user_id": user_id}, {"_id": 0})
            current = list((doc or {}).get("analysis_ids", []))
            if analysis_id not in current:
                current.insert(0, analysis_id)
                await db[COLLECTION_SAVED_JOBS].update_one(
                    {"user_id": user_id},
                    {"$set": {"analysis_ids": current, "updated_at": _now_utc()}},
                    upsert=True,
                )
            return current

        async with self._lock:
            current = list(self._saved_jobs.get(user_id, []))
            if analysis_id not in current:
                current.insert(0, analysis_id)
                self._saved_jobs[user_id] = current
            return current

    async def remove_saved_job_for_user(self, user_id: str, analysis_id: str) -> List[str]:
        db = self.db_manager.database
        if db is not None:
            doc = await db[COLLECTION_SAVED_JOBS].find_one({"user_id": user_id}, {"_id": 0})
            current = [aid for aid in (doc or {}).get("analysis_ids", []) if aid != analysis_id]
            await db[COLLECTION_SAVED_JOBS].update_one(
                {"user_id": user_id},
                {"$set": {"analysis_ids": current, "updated_at": _now_utc()}},
                upsert=True,
            )
            return current

        async with self._lock:
            current = [
                aid for aid in self._saved_jobs.get(user_id, []) if aid != analysis_id
            ]
            self._saved_jobs[user_id] = current
            return current

    # ---------------- Safety Checklist & Workspace Settings ----------------

    async def get_checklist_completed(self, user_id: str) -> List[str]:
        db = self.db_manager.database
        if db is not None:
            doc = await db[COLLECTION_SAFETY_CHECKLISTS].find_one(
                {"user_id": user_id}, {"_id": 0}
            )
            return list((doc or {}).get("completed_ids", []))
        async with self._lock:
            return list(self._checklists.get(user_id, []))

    async def save_checklist_completed(
        self, user_id: str, completed_ids: List[str]
    ) -> List[str]:
        deduped = list(dict.fromkeys(str(item).strip() for item in completed_ids if item))
        db = self.db_manager.database
        if db is not None:
            await db[COLLECTION_SAFETY_CHECKLISTS].update_one(
                {"user_id": user_id},
                {"$set": {"completed_ids": deduped, "updated_at": _now_utc()}},
                upsert=True,
            )
            return deduped
        async with self._lock:
            self._checklists[user_id] = deduped
            return deduped

    async def get_workspace_settings(self, user_id: str) -> WorkspaceSettingsSchema:
        db = self.db_manager.database
        if db is not None:
            doc = await db[COLLECTION_WORKSPACE_SETTINGS].find_one(
                {"user_id": user_id}, {"_id": 0}
            )
            if doc:
                return WorkspaceSettingsSchema.model_validate(doc)
        else:
            async with self._lock:
                doc = self._workspace_settings.get(user_id)
                if doc:
                    return WorkspaceSettingsSchema.model_validate(doc)
        return WorkspaceSettingsSchema(user_id=user_id, updated_at=_now_utc())

    async def update_workspace_settings(
        self, payload: WorkspaceSettingsUpdateRequest
    ) -> WorkspaceSettingsSchema:
        doc = {
            "user_id": payload.user_id,
            "email_alerts": payload.email_alerts,
            "high_risk_auto_save": payload.high_risk_auto_save,
            "default_min_risk_filter": payload.default_min_risk_filter,
            "compact_tables": payload.compact_tables,
            "updated_at": _now_utc(),
        }
        db = self.db_manager.database
        if db is not None:
            await db[COLLECTION_WORKSPACE_SETTINGS].update_one(
                {"user_id": payload.user_id}, {"$set": doc}, upsert=True
            )
        else:
            async with self._lock:
                self._workspace_settings[payload.user_id] = doc
        return WorkspaceSettingsSchema.model_validate(doc)

    # ---------------- Admin Settings ----------------

    def get_admin_settings_sync(self) -> AdminSettingsSchema:
        """Fast synchronous snapshot of active threshold/platform config."""
        return AdminSettingsSchema.model_validate(self._admin_settings)

    async def get_admin_settings(self) -> AdminSettingsSchema:
        db = self.db_manager.database
        if db is not None:
            doc = await db[COLLECTION_ADMIN_SETTINGS].find_one(
                {"key": "global"}, {"_id": 0, "key": 0}
            )
            if doc:
                self._admin_settings.update(doc)
        return AdminSettingsSchema.model_validate(self._admin_settings)

    async def update_admin_settings(
        self, payload: AdminSettingsUpdateRequest
    ) -> AdminSettingsSchema:
        doc = {
            "high_risk_threshold": payload.high_risk_threshold,
            "medium_risk_threshold": min(
                payload.medium_risk_threshold, payload.high_risk_threshold - 1
            ),
            "fraud_prediction_threshold": payload.fraud_prediction_threshold,
            "allow_public_registration": payload.allow_public_registration,
            "ml_enable_shap": payload.ml_enable_shap,
            "updated_at": _now_utc(),
        }
        self._admin_settings = doc
        db = self.db_manager.database
        if db is not None:
            await db[COLLECTION_ADMIN_SETTINGS].update_one(
                {"key": "global"}, {"$set": {**doc, "key": "global"}}, upsert=True
            )
        return AdminSettingsSchema.model_validate(doc)

    # ---------------- Dataset Management ----------------

    @staticmethod
    def _parse_dataset_payload(
        payload: DatasetCreateRequest,
    ) -> Tuple[int, int, int, List[str]]:
        """Parse optional CSV or JSON dataset content into verified row/label counts."""
        raw = (payload.content or "").strip()
        if not raw or payload.format == "metadata":
            return 0, 0, 0, list(CANONICAL_KAGGLE_FEATURE_ORDER)

        rows: List[Dict[str, Any]] = []
        columns: List[str] = []

        if payload.format == "json":
            parsed = json.loads(raw)
            if not isinstance(parsed, list):
                raise ValueError("JSON dataset content must be an array of job objects.")
            rows = [r for r in parsed if isinstance(r, dict)]
            if rows:
                columns = list(rows[0].keys())
        else:
            reader = csv.DictReader(io.StringIO(raw))
            columns = [str(col).strip() for col in (reader.fieldnames or []) if col]
            if not columns:
                raise ValueError("CSV dataset must include a header row with column names.")
            for r in reader:
                if any(str(v or "").strip() for v in r.values()):
                    rows.append(dict(r))

        fraud_count = 0
        genuine_count = 0
        for r in rows:
            raw_label = (
                r.get("fraudulent")
                if "fraudulent" in r
                else r.get("label", r.get("is_fraud"))
            )
            if raw_label is None:
                continue
            val = str(raw_label).strip().lower()
            if val in {"1", "true", "yes", "fraud", "fraudulent", "potentially fraudulent"}:
                fraud_count += 1
            elif val in {"0", "false", "no", "genuine", "legit", "legitimate"}:
                genuine_count += 1

        return len(rows), fraud_count, genuine_count, columns

    async def list_datasets(self) -> Tuple[List[DatasetRecordSchema], Dict[str, str], str]:
        db = self.db_manager.database
        if db is not None:
            if await db[COLLECTION_DATASETS].count_documents({}) == 0:
                await db[COLLECTION_DATASETS].insert_many(
                    [dict(d) for d in _initial_datasets()]
                )
            docs = await (
                db[COLLECTION_DATASETS]
                .find({}, {"_id": 0})
                .sort("created_at", -1)
                .to_list(length=200)
            )
            storage_mode = "mongodb"
        else:
            async with self._lock:
                docs = sorted(
                    self._datasets, key=lambda d: d["created_at"], reverse=True
                )
            storage_mode = "in_memory"

        records = [DatasetRecordSchema.model_validate(d) for d in docs]
        return records, dict(CANONICAL_FEATURE_TYPES), storage_mode

    async def create_dataset(self, payload: DatasetCreateRequest) -> DatasetRecordSchema:
        row_count, fraud_count, genuine_count, columns = self._parse_dataset_payload(
            payload
        )
        doc = {
            "id": f"ds-{uuid.uuid4().hex[:10]}",
            "name": payload.name.strip(),
            "source": payload.source.strip(),
            "description": payload.description.strip()
            or f"Registered {payload.format.upper()} dataset ({row_count} rows).",
            "row_count": row_count,
            "fraudulent_count": fraud_count,
            "genuine_count": genuine_count,
            "columns": columns,
            "is_builtin": False,
            "created_at": _now_utc(),
        }
        db = self.db_manager.database
        if db is not None:
            await db[COLLECTION_DATASETS].insert_one(dict(doc))
        else:
            async with self._lock:
                self._datasets.insert(0, doc)
        return DatasetRecordSchema.model_validate(doc)

    async def delete_dataset(self, dataset_id: str) -> Tuple[bool, Optional[str]]:
        db = self.db_manager.database
        if db is not None:
            doc = await db[COLLECTION_DATASETS].find_one({"id": dataset_id}, {"_id": 0})
            if not doc:
                return False, "Dataset not found."
            if doc.get("is_builtin"):
                return False, "Built-in canonical schema reference cannot be deleted."
            res = await db[COLLECTION_DATASETS].delete_one({"id": dataset_id})
            return bool(res.deleted_count), None

        async with self._lock:
            target = next((d for d in self._datasets if d["id"] == dataset_id), None)
            if not target:
                return False, "Dataset not found."
            if target.get("is_builtin"):
                return False, "Built-in canonical schema reference cannot be deleted."
            self._datasets = [d for d in self._datasets if d["id"] != dataset_id]
            return True, None

    # ---------------- Saved Job Drafts (User-Owned) ----------------

    async def increment_user_scan_count(self, user_id: str) -> None:
        """Increment persisted scans_count for an authenticated user after a scan."""
        db = self.db_manager.database
        if db is not None:
            await db[COLLECTION_USERS].update_one(
                {"id": user_id}, {"$inc": {"scans_count": 1}}
            )
            return
        async with self._lock:
            doc = self._users.get(user_id)
            if doc:
                doc["scans_count"] = int(doc.get("scans_count", 0)) + 1

    async def list_drafts_for_user(
        self, user_id: str
    ) -> Tuple[List[JobDraftSchema], str]:
        db = self.db_manager.database
        if db is not None:
            docs = await (
                db[COLLECTION_JOB_DRAFTS]
                .find({"user_id": user_id}, {"_id": 0})
                .sort("updated_at", -1)
                .to_list(length=50)
            )
            return [JobDraftSchema.model_validate(d) for d in docs], "mongodb"

        async with self._lock:
            docs = [
                d for d in self._drafts.values() if d.get("user_id") == user_id
            ]
            docs.sort(key=lambda d: d["updated_at"], reverse=True)
            return [JobDraftSchema.model_validate(d) for d in docs[:50]], "in_memory"

    async def get_draft_for_user(
        self, draft_id: str, user_id: str
    ) -> Tuple[str, Optional[JobDraftSchema]]:
        """Fetch draft only if owned by user_id; returns ('ok'|'not_found'|'forbidden', draft)."""
        db = self.db_manager.database
        if db is not None:
            doc = await db[COLLECTION_JOB_DRAFTS].find_one(
                {"draft_id": draft_id}, {"_id": 0}
            )
        else:
            async with self._lock:
                doc = self._drafts.get(draft_id)

        if not doc:
            return "not_found", None
        if doc.get("user_id") != user_id:
            return "forbidden", None
        return "ok", JobDraftSchema.model_validate(doc)

    async def create_draft_for_user(
        self, user_id: str, payload: JobDraftUpsertRequest
    ) -> JobDraftSchema:
        now = _now_utc()
        doc = {
            "draft_id": f"drf_{uuid.uuid4().hex[:14]}",
            "user_id": user_id,
            "created_at": now,
            "updated_at": now,
            **payload.model_dump(exclude={"user_id"}, mode="python"),
        }
        db = self.db_manager.database
        if db is not None:
            await db[COLLECTION_JOB_DRAFTS].insert_one(dict(doc))
        else:
            async with self._lock:
                self._drafts[doc["draft_id"]] = doc
        return JobDraftSchema.model_validate(doc)

    async def update_draft_for_user(
        self, draft_id: str, user_id: str, payload: JobDraftUpsertRequest
    ) -> Tuple[str, Optional[JobDraftSchema]]:
        now = _now_utc()
        updates = {
            "updated_at": now,
            **payload.model_dump(exclude={"user_id"}, mode="python"),
        }
        db = self.db_manager.database
        if db is not None:
            existing = await db[COLLECTION_JOB_DRAFTS].find_one(
                {"draft_id": draft_id}, {"_id": 0}
            )
            if not existing:
                return "not_found", None
            if existing.get("user_id") != user_id:
                return "forbidden", None
            await db[COLLECTION_JOB_DRAFTS].update_one(
                {"draft_id": draft_id, "user_id": user_id},
                {"$set": updates},
            )
            updated = await db[COLLECTION_JOB_DRAFTS].find_one(
                {"draft_id": draft_id}, {"_id": 0}
            )
            return "ok", JobDraftSchema.model_validate(updated)

        async with self._lock:
            existing = self._drafts.get(draft_id)
            if not existing:
                return "not_found", None
            if existing.get("user_id") != user_id:
                return "forbidden", None
            existing.update(updates)
            return "ok", JobDraftSchema.model_validate(existing)

    async def delete_draft_for_user(
        self, draft_id: str, user_id: str
    ) -> str:
        db = self.db_manager.database
        if db is not None:
            existing = await db[COLLECTION_JOB_DRAFTS].find_one(
                {"draft_id": draft_id}, {"_id": 0}
            )
            if not existing:
                return "not_found"
            if existing.get("user_id") != user_id:
                return "forbidden"
            await db[COLLECTION_JOB_DRAFTS].delete_one(
                {"draft_id": draft_id, "user_id": user_id}
            )
            return "ok"

        async with self._lock:
            existing = self._drafts.get(draft_id)
            if not existing:
                return "not_found"
            if existing.get("user_id") != user_id:
                return "forbidden"
            self._drafts.pop(draft_id, None)
            return "ok"
