"""ML predictor decoupling inference from API routes with safe fallback."""

import logging
import math
from dataclasses import dataclass, field
from typing import Any, Dict, Optional

import numpy as np

from app.ml.model_loader import DEMO_FALLBACK_MODEL_NAME, ModelArtifact, ModelLoader
from app.ml.preprocessing import build_model_input
from app.schemas.job import JobAnalysisRequest

logger = logging.getLogger("ai_jobguard.ml.predictor")


@dataclass
class PredictionResult:
    """Output produced by MLPredictor (either real ML inference or demo fallback)."""

    is_demo_fallback: bool
    model_name: str
    model_status: str
    raw_score: Optional[float] = None
    predicted_class: Optional[int] = None
    model_input: Optional[Any] = None
    transformed_input: Optional[Any] = None
    preprocessed_features: Dict[str, Any] = field(default_factory=dict)
    error: Optional[str] = None


class MLPredictor:
    """Executes fraud prediction using a loaded Scikit-learn/AutoScientist model."""

    def __init__(self, model_loader: ModelLoader) -> None:
        self.model_loader = model_loader

    @staticmethod
    def _extract_positive_score(model: Any, model_input: Any) -> tuple[float, int]:
        """Extract an uncalibrated [0, 1] fraud score and binary class label."""
        if callable(getattr(model, "predict_proba", None)):
            probs = model.predict_proba(model_input)
            classes = list(getattr(model, "classes_", [0, 1]))
            pos_index = classes.index(1) if 1 in classes else (probs.shape[1] - 1)
            raw_score = float(np.clip(probs[0, pos_index], 0.0, 1.0))
            pred_label = int(model.predict(model_input)[0])
            return raw_score, pred_label

        if callable(getattr(model, "decision_function", None)):
            margin = float(np.asarray(model.decision_function(model_input)).ravel()[0])
            # Logistic squashing of margin; explicitly uncalibrated
            raw_score = float(1.0 / (1.0 + math.exp(-max(-20.0, min(20.0, margin)))))
            pred_label = int(model.predict(model_input)[0])
            return raw_score, pred_label

        pred_label = int(model.predict(model_input)[0])
        return (1.0 if pred_label == 1 else 0.0), pred_label

    def predict(self, job: JobAnalysisRequest) -> PredictionResult:
        """Run preprocessing and model inference, or return demo fallback metadata."""
        artifact: ModelArtifact = self.model_loader.get_artifact()
        model_input, feature_dict = build_model_input(job, schema=artifact.feature_schema)

        if artifact.model is None or artifact.is_demo_fallback:
            return PredictionResult(
                is_demo_fallback=True,
                model_name=artifact.model_name or DEMO_FALLBACK_MODEL_NAME,
                model_status=artifact.model_status,
                raw_score=None,
                predicted_class=None,
                model_input=model_input,
                preprocessed_features=feature_dict,
                error=artifact.load_error,
            )

        try:
            inference_input = model_input
            transformed_input = None
            if artifact.preprocessor is not None:
                transformed_input = artifact.preprocessor.transform(model_input)
                inference_input = transformed_input

            raw_score, pred_label = self._extract_positive_score(
                artifact.model, inference_input
            )
            return PredictionResult(
                is_demo_fallback=False,
                model_name=artifact.model_name,
                model_status="loaded",
                raw_score=raw_score,
                predicted_class=pred_label,
                model_input=model_input,
                transformed_input=transformed_input,
                preprocessed_features=feature_dict,
            )
        except Exception as exc:
            logger.exception("ML inference failed; falling back to heuristic demo mode.")
            return PredictionResult(
                is_demo_fallback=True,
                model_name=DEMO_FALLBACK_MODEL_NAME,
                model_status="error_fallback",
                raw_score=None,
                predicted_class=None,
                model_input=model_input,
                preprocessed_features=feature_dict,
                error=f"Inference error ({type(exc).__name__}); demo fallback applied.",
            )

