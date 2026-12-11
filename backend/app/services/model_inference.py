"""Module wrapper isolating existing Adaption / AutoScientist ML model inference."""

from dataclasses import dataclass

from app.ml.model_loader import ModelArtifact, ModelLoader
from app.ml.predictor import MLPredictor, PredictionResult
from app.schemas.analysis import (
    ExplainabilityResult,
    ModelStatusInfo,
    PredictionLabel,
    SuspiciousIndicator,
)
from app.schemas.job import JobAnalysisRequest
from app.services.explanation_service import ExplanationService


@dataclass
class MLInferenceBundle:
    """Raw ML prediction + model metadata kept separate from heuristic modules."""

    artifact: ModelArtifact
    prediction_result: PredictionResult
    model_info: ModelStatusInfo


class ModelInferenceService:
    """Preserves and executes the configured AutoScientist / Adaption ML classifier."""

    def __init__(
        self,
        *,
        model_loader: ModelLoader,
        predictor: MLPredictor,
        explanation_service: ExplanationService,
    ) -> None:
        self.model_loader = model_loader
        self.predictor = predictor
        self.explanation_service = explanation_service

    def run_inference(self, job: JobAnalysisRequest) -> MLInferenceBundle:
        """Execute trained ML model inference (or explicit demo fallback if unconfigured)."""
        artifact = self.model_loader.get_artifact()
        prediction_result = self.predictor.predict(job)

        calibration_note = (
            "Demo fallback mode active: score is derived strictly from heuristic risk rules "
            "and is not an ML probability."
            if prediction_result.is_demo_fallback
            else (
                "Raw ML score is an uncalibrated model output emitted separately from salary "
                "benchmarking and trust graph heuristics; it is not a verified fraud probability."
            )
        )

        model_info = ModelStatusInfo(
            model_name=prediction_result.model_name,
            model_status=prediction_result.model_status,
            is_demo_fallback=prediction_result.is_demo_fallback,
            raw_model_score=prediction_result.raw_score,
            score_calibration_note=calibration_note,
        )

        return MLInferenceBundle(
            artifact=artifact,
            prediction_result=prediction_result,
            model_info=model_info,
        )

    def build_explanation(
        self,
        *,
        bundle: MLInferenceBundle,
        indicators: list[SuspiciousIndicator],
        final_prediction: PredictionLabel,
        fraud_risk_score: int,
    ) -> tuple[str, ExplainabilityResult]:
        """Generate SHAP / native feature importances or honest fallback explanation."""
        return self.explanation_service.explain(
            prediction_result=bundle.prediction_result,
            artifact=bundle.artifact,
            indicators=indicators,
            final_prediction=final_prediction,
            fraud_risk_score=fraud_risk_score,
        )

