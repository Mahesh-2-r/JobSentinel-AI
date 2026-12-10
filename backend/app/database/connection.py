"""Optional MongoDB connection manager with graceful in-memory fallback."""

import logging
from typing import Any, Dict, Optional

from app.core.config import Settings

logger = logging.getLogger("ai_jobguard.database")

try:
    from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
except ImportError:  # pragma: no cover - optional if motor is unavailable
    AsyncIOMotorClient = None  # type: ignore[assignment]
    AsyncIOMotorDatabase = Any  # type: ignore[assignment,misc]


class DatabaseManager:
    """Manages optional MongoDB connectivity without blocking offline operation."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self._client: Optional[Any] = None
        self._db: Optional[Any] = None
        self._connected: bool = False
        self._last_error: Optional[str] = None

    @property
    def is_connected(self) -> bool:
        """Return True when an active MongoDB database handle is available."""
        return self._connected and self._db is not None

    @property
    def storage_mode(self) -> str:
        """Return active persistence backend ('mongodb' or 'in_memory')."""
        return "mongodb" if self.is_connected else "in_memory"

    @property
    def database(self) -> Optional[Any]:
        """Return Motor database handle if connected, else None."""
        return self._db if self.is_connected else None

    async def connect(self) -> None:
        """Attempt MongoDB connection if MONGODB_URI is set; otherwise use in-memory mode."""
        uri = (self.settings.MONGODB_URI or "").strip()
        if not uri:
            logger.info("MONGODB_URI not configured; using in-memory storage mode.")
            self._connected = False
            self._last_error = None
            return

        if AsyncIOMotorClient is None:
            logger.warning("motor package is not installed; using in-memory storage mode.")
            self._connected = False
            self._last_error = "motor driver not installed."
            return

        try:
            client = AsyncIOMotorClient(
                uri,
                serverSelectionTimeoutMS=self.settings.MONGODB_CONNECT_TIMEOUT_MS,
            )
            await client.admin.command("ping")
            db = client[self.settings.MONGODB_DB_NAME]

            # Prepare indexes for the three collections
            await db["job_analyses"].create_index("analysis_id", unique=True)
            await db["job_analyses"].create_index("created_at")
            await db["analysis_history"].create_index("analysis_id", unique=True)
            await db["analysis_history"].create_index("created_at")
            await db["analysis_history"].create_index("risk_level")
            await db["user_reports"].create_index("report_id", unique=True)
            await db["user_reports"].create_index("created_at")
            await db["user_reports"].create_index("report_reason")

            self._client = client
            self._db = db
            self._connected = True
            self._last_error = None
            logger.info(
                "Connected to MongoDB database '%s'.", self.settings.MONGODB_DB_NAME
            )
        except Exception as exc:
            logger.warning(
                "MongoDB unavailable (%s); continuing in in-memory mode.",
                type(exc).__name__,
            )
            self._client = None
            self._db = None
            self._connected = False
            self._last_error = f"MongoDB connection unavailable ({type(exc).__name__})."

    async def close(self) -> None:
        """Close MongoDB client connection if open."""
        if self._client is not None:
            self._client.close()
        self._client = None
        self._db = None
        self._connected = False

    def get_status(self) -> Dict[str, Any]:
        """Return safe database status metadata for health checks."""
        return {
            "mode": self.storage_mode,
            "configured": bool((self.settings.MONGODB_URI or "").strip()),
            "connected": self.is_connected,
            "database_name": self.settings.MONGODB_DB_NAME if self.is_connected else None,
            "note": (
                "Connected to MongoDB."
                if self.is_connected
                else (
                    self._last_error
                    or "MongoDB not configured; using ephemeral in-memory storage."
                )
            ),
        }

