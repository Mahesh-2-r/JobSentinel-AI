"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path
from typing import List, Optional

from dotenv import load_dotenv
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_ROOT = Path(__file__).resolve().parents[2]
ENV_FILE = BACKEND_ROOT / ".env"

if ENV_FILE.exists():
    load_dotenv(dotenv_path=ENV_FILE, override=False)


def _parse_origins(raw: str) -> List[str]:
    """Parse comma-separated or JSON-like origin strings into clean URLs."""
    cleaned = raw.strip()
    if not cleaned:
        return []
    if cleaned.startswith("[") and cleaned.endswith("]"):
        cleaned = cleaned[1:-1]
    origins: List[str] = []
    for item in cleaned.split(","):
        origin = item.strip().strip('"').strip("'").rstrip("/")
        if origin:
            origins.append(origin)
    return origins


class Settings(BaseSettings):
    """Central configuration for the AI JobGuard backend."""

    model_config = SettingsConfigDict(
        env_file=str(ENV_FILE) if ENV_FILE.exists() else None,
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    APP_NAME: str = "AI JobGuard Backend"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = False
    API_V1_PREFIX: str = "/api/v1"
    HOST: str = "127.0.0.1"
    PORT: int = 8000

    # Request limits
    MAX_REQUEST_SIZE_BYTES: int = Field(default=1_048_576, ge=1024, le=10_485_760)

    # CORS configuration
    ALLOWED_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"
    ADDITIONAL_FRONTEND_ORIGINS: str = ""

    # Machine learning configuration
    ML_MODEL_PATH: Optional[str] = None
    ML_PREPROCESSOR_PATH: Optional[str] = None
    ML_FEATURE_SCHEMA_PATH: Optional[str] = None
    ML_MODEL_NAME: str = "AutoScientist-FakeJobDetector"
    ML_ENABLE_SHAP: bool = True
    FRAUD_PREDICTION_THRESHOLD: int = Field(default=45, ge=1, le=99)

    # MongoDB configuration (optional for v1)
    MONGODB_URI: Optional[str] = None
    MONGODB_DB_NAME: str = "ai_jobguard"
    MONGODB_CONNECT_TIMEOUT_MS: int = Field(default=3000, ge=500, le=30000)

    # Recruitment Intelligence verification, caching & optional provider credentials
    ENABLE_EXTERNAL_VERIFICATION: bool = False
    ALLOW_URL_FETCH: bool = True
    URL_FETCH_TIMEOUT_SECONDS: float = Field(default=5.0, ge=1.0, le=15.0)
    EXTERNAL_HTTP_TIMEOUT_SECONDS: float = Field(default=3.0, ge=0.5, le=15.0)
    VERIFICATION_CACHE_TTL_SECONDS: int = Field(default=3600, ge=60, le=86400)
    VERIFICATION_MAX_CONCURRENT_REQUESTS: int = Field(default=4, ge=1, le=20)
    ADZUNA_APP_ID: Optional[str] = None
    ADZUNA_APP_KEY: Optional[str] = None
    OPENCORPORATES_API_TOKEN: Optional[str] = None
    CLEARBIT_API_KEY: Optional[str] = None

    @property
    def cors_origins(self) -> List[str]:
        """Return deduplicated list of permitted CORS origins."""
        origins = _parse_origins(self.ALLOWED_ORIGINS)
        origins.extend(_parse_origins(self.ADDITIONAL_FRONTEND_ORIGINS))
        for default_origin in (
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://[::1]:5173",
            "http://localhost:4173",
            "http://127.0.0.1:4173",
        ):
            if default_origin not in origins:
                origins.append(default_origin)
        deduplicated: List[str] = []
        for origin in origins:
            if origin not in deduplicated:
                deduplicated.append(origin)
        return deduplicated


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()

