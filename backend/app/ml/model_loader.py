"""Safe ML model loading with graceful demo fallback when artifacts are absent."""

import logging
import pickle
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, List, Optional

import joblib

from app.core.config import BACKEND_ROOT, Settings
from app.ml.preprocessing import FeatureSchemaConfig

logger = logging.getLogger("ai_jobguard.ml.loader")

DEMO_FALLBACK_MODEL_NAME = "heuristic-demo-fallback"


@dataclass
class ModelArtifact:
    """Loaded ML model container and associated metadata."""

    model: Optional[Any] = None
    preprocessor: Optional[Any] = None
    feature_schema: Optional[FeatureSchemaConfig] = None
    model_name: str = DEMO_FALLBACK_MODEL_NAME
    model_status: str = "demo_fallback"  # "loaded", "demo_fallback", "error_fallback"
    is_demo_fallback: bool = True
    load_error: Optional[str] = None
    loaded_at: Optional[datetime] = None
    supports_predict_proba: bool = False
    expected_features: Optional[List[str]] = None


class ModelLoader:
    """Loads exported AutoScientist / Scikit-learn models without crashing if missing."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self._artifact: Optional[ModelArtifact] = None

    @staticmethod
    def _resolve_path(raw_path: Optional[str]) -> Optional[Path]:
        if not raw_path or not raw_path.strip():
            return None
        candidate = Path(raw_path.strip())
        if not candidate.is_absolute():
            candidate = (BACKEND_ROOT / candidate).resolve()
        return candidate

    @staticmethod
    def _load_serialized_object(path: Path) -> Any:
        try:
            return joblib.load(path)
        except Exception:
            with path.open("rb") as fh:
                return pickle.load(fh)

    @staticmethod
    def _infer_expected_features(
        model: Any, preprocessor: Optional[Any]
    ) -> Optional[List[str]]:
        for obj in (preprocessor, model):
            if obj is None:
                continue
            feature_names = getattr(obj, "feature_names_in_", None)
            if feature_names is not None:
                return [str(name) for name in feature_names]
        return None

    def load(self, force_reload: bool = False) -> ModelArtifact:
        """Load ML artifact from configured paths or return demo fallback cleanly."""
        if self._artifact is not None and not force_reload:
            return self._artifact

        model_path = self._resolve_path(self.settings.ML_MODEL_PATH)
        if model_path is None:
            logger.info(
                "ML_MODEL_PATH is not configured; starting in demo fallback mode."
            )
            self._artifact = ModelArtifact(
                model_name=DEMO_FALLBACK_MODEL_NAME,
                model_status="demo_fallback",
                is_demo_fallback=True,
                load_error=None,
            )
            return self._artifact

        if not model_path.exists() or not model_path.is_file():
            logger.warning(
                "Configured ML model file not found at '%s'; falling back to demo mode.",
                model_path,
            )
            self._artifact = ModelArtifact(
                model_name=DEMO_FALLBACK_MODEL_NAME,
                model_status="demo_fallback",
                is_demo_fallback=True,
                load_error=f"Model file not found at {model_path.name}.",
            )
            return self._artifact

        try:
            model = self._load_serialized_object(model_path)

            preprocessor = None
            preproc_path = self._resolve_path(self.settings.ML_PREPROCESSOR_PATH)
            if preproc_path is not None and preproc_path.exists() and preproc_path.is_file():
                preprocessor = self._load_serialized_object(preproc_path)

            feature_schema: Optional[FeatureSchemaConfig] = None
            schema_path = self._resolve_path(self.settings.ML_FEATURE_SCHEMA_PATH)
            if schema_path is not None and schema_path.exists() and schema_path.is_file():
                feature_schema = FeatureSchemaConfig.from_json_file(schema_path)

            expected_features = self._infer_expected_features(model, preprocessor)
            if feature_schema is None and expected_features:
                feature_schema = FeatureSchemaConfig(feature_names=expected_features)

            supports_proba = callable(getattr(model, "predict_proba", None))
            model_name = (
                self.settings.ML_MODEL_NAME.strip()
                if self.settings.ML_MODEL_NAME
                else model_path.stem
            )

            self._artifact = ModelArtifact(
                model=model,
                preprocessor=preprocessor,
                feature_schema=feature_schema,
                model_name=model_name,
                model_status="loaded",
                is_demo_fallback=False,
                load_error=None,
                loaded_at=datetime.now(timezone.utc),
                supports_predict_proba=supports_proba,
                expected_features=expected_features,
            )
            logger.info("Loaded ML model '%s' from '%s'.", model_name, model_path)
            return self._artifact

        except Exception as exc:
            logger.exception("Failed to load ML model from '%s'; using demo fallback.", model_path)
            detail = str(exc).strip().splitlines()[0] if str(exc).strip() else ""
            summary = f"{type(exc).__name__}: {detail}" if detail else type(exc).__name__
            if len(summary) > 220:
                summary = summary[:217] + "..."
            self._artifact = ModelArtifact(
                model=None,
                preprocessor=None,
                feature_schema=None,
                model_name=DEMO_FALLBACK_MODEL_NAME,
                model_status="error_fallback",
                is_demo_fallback=True,
                load_error=f"Failed to load model artifact ({summary}).",
            )
            return self._artifact

    def get_artifact(self) -> ModelArtifact:
        """Return currently loaded artifact, loading lazily if needed."""
        if self._artifact is None:
            return self.load()
        return self._artifact

