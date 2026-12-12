"""Explainable AI service preparing SHAP integration with honest fallbacks."""

import logging
from typing import Any, List, Optional

import numpy as np

from app.core.config import Settings
from app.ml.model_loader import ModelArtifact
from app.ml.predictor import PredictionResult
from app.schemas.analysis import (
    ExplainabilityFeature,
    ExplainabilityResult,
    PredictionLabel,
    SuspiciousIndicator,
)

logger = logging.getLogger("ai_jobguard.services.explanation")


def _load_shap_module() -> Optional[Any]:
    """Lazily import shap so missing or blocked native extensions never break startup."""
    try:
        import shap  # type: ignore

        return shap
    except Exception as exc:  # pragma: no cover - environment-dependent
        logger.debug("SHAP unavailable (%s).", type(exc).__name__)
        return None


class ExplanationService:
    """Generates feature-level explanations using SHAP when supported, or honest fallbacks."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    def explain(
        self,
        *,
        prediction_result: PredictionResult,
        artifact: ModelArtifact,
        indicators: List[SuspiciousIndicator],
        final_prediction: PredictionLabel,
        fraud_risk_score: int,
    ) -> tuple[str, ExplainabilityResult]:
        """Build human-readable summary and structured explainability metadata."""
        explainability = self._compute_feature_attribution(
            prediction_result=prediction_result,
            artifact=artifact,
            indicators=indicators,
        )

        explanation_text = self._build_narrative_explanation(
            final_prediction=final_prediction,
            fraud_risk_score=fraud_risk_score,
            indicators=indicators,
            prediction_result=prediction_result,
            explainability=explainability,
        )
        return explanation_text, explainability

    def _compute_feature_attribution(
        self,
        *,
        prediction_result: PredictionResult,
        artifact: ModelArtifact,
        indicators: List[SuspiciousIndicator],
    ) -> ExplainabilityResult:
        # 1. Demo fallback mode: never fabricate SHAP or ML feature attributions
        if prediction_result.is_demo_fallback or artifact.model is None:
            top_features = [
                ExplainabilityFeature(
                    feature=ind.code,
                    value=ind.evidence,
                    impact=ind.score_impact,
                    direction="increases_risk",
                    description=f"{ind.title} (+{ind.score_impact:.0f} rule points)",
                )
                for ind in sorted(
                    indicators, key=lambda x: x.score_impact, reverse=True
                )[:6]
            ]
            summary = (
                "Explainability is using heuristic rule attribution because the "
                "trained AutoScientist ML model is not loaded (demo fallback mode)."
                if top_features
                else "No heuristic fraud warning signs were triggered in demo fallback mode."
            )
            return ExplainabilityResult(
                method="heuristic_rule_attribution",
                available=bool(top_features),
                summary=summary,
                top_features=top_features,
                note=(
                    "Demo fallback mode active: SHAP values are not generated without a "
                    "loaded ML model."
                ),
            )

        # 2. Real ML model loaded: attempt SHAP if enabled & supported
        if self.settings.ML_ENABLE_SHAP:
            shap_module = _load_shap_module()
            if shap_module is not None:
                shap_result = self._try_shap_explanation(
                    prediction_result, artifact, shap_module
                )
                if shap_result is not None:
                    return shap_result

        # 3. Fallback to native model feature importances / coefficients if available
        native_result = self._try_native_feature_importance(prediction_result, artifact)
        if native_result is not None:
            return native_result

        # 4. Honest unavailability when neither SHAP nor native importances apply
        return ExplainabilityResult(
            method="unavailable",
            available=False,
            summary=(
                "Feature-level ML explanation is unavailable for the currently loaded "
                f"model ({artifact.model_name})."
            ),
            top_features=[],
            note=(
                "The loaded model or pipeline structure does not expose compatible SHAP "
                "or linear/tree feature attributions for this input."
            ),
        )

    @staticmethod
    def _unwrap_pipeline_estimator(model: Any, model_input: Any) -> tuple[Any, Any, Optional[List[str]]]:
        """Extract final estimator, transformed matrix, and feature names if Pipeline."""
        if hasattr(model, "steps") and len(model.steps) >= 2:
            transformer = model[:-1]
            estimator = model.steps[-1][1]
            transformed = transformer.transform(model_input)
            feature_names: Optional[List[str]] = None
            if hasattr(transformer, "get_feature_names_out"):
                try:
                    feature_names = [str(n) for n in transformer.get_feature_names_out()]
                except Exception:
                    feature_names = None
            return estimator, transformed, feature_names

        feature_names = None
        if hasattr(model_input, "columns"):
            feature_names = [str(c) for c in model_input.columns]
        return model, model_input, feature_names

    def _try_shap_explanation(
        self,
        prediction_result: PredictionResult,
        artifact: ModelArtifact,
        shap_module: Any,
    ) -> Optional[ExplainabilityResult]:
        """Attempt real SHAP calculation without fabricating values on incompatibility."""
        try:
            estimator, transformed, feature_names = self._unwrap_pipeline_estimator(
                artifact.model,
                prediction_result.transformed_input
                if prediction_result.transformed_input is not None
                else prediction_result.model_input,
            )
            if transformed is None:
                return None

            # Convert sparse or DataFrame inputs to dense numeric array only when small enough
            if hasattr(transformed, "toarray"):
                if transformed.shape[1] > 5000:
                    return None
                matrix = transformed.toarray()
            elif hasattr(transformed, "to_numpy"):
                matrix = transformed.to_numpy()
            else:
                matrix = np.asarray(transformed)

            if matrix.dtype.kind not in {"i", "u", "f", "b"}:
                return None

            explainer = shap_module.Explainer(estimator, matrix)
            shap_values = explainer(matrix)
            vals = np.asarray(shap_values.values)
            if vals.ndim == 3:
                # Binary/multi-class: select positive class (index 1 if present)
                class_idx = 1 if vals.shape[2] > 1 else 0
                row_vals = vals[0, :, class_idx]
            elif vals.ndim == 2:
                row_vals = vals[0]
            else:
                return None

            if not feature_names or len(feature_names) != len(row_vals):
                feature_names = [f"feature_{i}" for i in range(len(row_vals))]

            indexed = sorted(
                enumerate(row_vals),
                key=lambda pair: abs(float(pair[1])),
                reverse=True,
            )[:6]

            top_features: List[ExplainabilityFeature] = []
            for idx, val in indexed:
                impact = round(float(val), 6)
                if impact == 0.0:
                    continue
                direction = (
                    "increases_risk"
                    if impact > 0
                    else ("decreases_risk" if impact < 0 else "neutral")
                )
                fname = feature_names[idx]
                top_features.append(
                    ExplainabilityFeature(
                        feature=fname,
                        value=float(matrix[0, idx]),
                        impact=impact,
                        direction=direction,
                        description=(
                            f"SHAP contribution for '{fname}': {impact:+.4f} "
                            f"({direction.replace('_', ' ')})."
                        ),
                    )
                )

            return ExplainabilityResult(
                method="shap",
                available=True,
                summary=(
                    f"Generated SHAP feature attributions for model '{artifact.model_name}'."
                ),
                top_features=top_features,
                note="SHAP values reflect model sensitivity to input features, not causal proof.",
            )
        except Exception as exc:
            logger.debug("SHAP explanation skipped (%s).", type(exc).__name__)
            return None

    def _try_native_feature_importance(
        self,
        prediction_result: PredictionResult,
        artifact: ModelArtifact,
    ) -> Optional[ExplainabilityResult]:
        """Fallback to genuine sklearn feature_importances_ or coef_ if present."""
        try:
            estimator, transformed, feature_names = self._unwrap_pipeline_estimator(
                artifact.model,
                prediction_result.transformed_input
                if prediction_result.transformed_input is not None
                else prediction_result.model_input,
            )
            weights: Optional[np.ndarray] = None
            if hasattr(estimator, "feature_importances_"):
                weights = np.asarray(estimator.feature_importances_, dtype=float).ravel()
            elif hasattr(estimator, "coef_"):
                coef = np.asarray(estimator.coef_, dtype=float)
                weights = (coef[0] if coef.ndim > 1 else coef).ravel()

            if weights is None or len(weights) == 0:
                return None

            if not feature_names or len(feature_names) != len(weights):
                feature_names = [f"feature_{i}" for i in range(len(weights))]

            indexed = sorted(
                enumerate(weights),
                key=lambda pair: abs(float(pair[1])),
                reverse=True,
            )[:6]

            top_features = [
                ExplainabilityFeature(
                    feature=feature_names[idx],
                    value=None,
                    impact=round(float(val), 6),
                    direction="increases_risk" if val > 0 else "decreases_risk",
                    description=(
                        f"Model weight/importance for '{feature_names[idx]}': {float(val):.4f}."
                    ),
                )
                for idx, val in indexed
                if float(val) != 0.0
            ]
            if not top_features:
                return None

            return ExplainabilityResult(
                method="model_feature_importance",
                available=True,
                summary=(
                    f"SHAP was unsupported for this pipeline; showing model feature "
                    f"weights/importances for '{artifact.model_name}'."
                ),
                top_features=top_features,
                note="Global model feature weights shown instead of per-instance SHAP values.",
            )
        except Exception:
            return None

    @staticmethod
    def _build_narrative_explanation(
        *,
        final_prediction: PredictionLabel,
        fraud_risk_score: int,
        indicators: List[SuspiciousIndicator],
        prediction_result: PredictionResult,
        explainability: ExplainabilityResult,
    ) -> str:
        mode_label = (
            "heuristic rule analyzer (no trained ML model loaded)"
            if prediction_result.is_demo_fallback
            else f"ML model '{prediction_result.model_name}' combined with deterministic evidence checks"
        )
        actionable_indicators = [ind for ind in indicators if ind.score_impact > 0]

        if not actionable_indicators:
            if indicators:
                return (
                    f"Assessed using the {mode_label} with an indicator index of {fraud_risk_score}/100. "
                    "No suspicious fraud patterns were found, though omitted employer or compensation details "
                    "limit independent verification."
                )
            return (
                f"Assessed as '{final_prediction.value}' using the {mode_label} (indicator index {fraud_risk_score}/100). "
                "No suspicious recruitment patterns were detected in the submitted text or metadata, though "
                "applicants should confirm employer details on official company channels."
            )

        top_titles = "; ".join(ind.title for ind in actionable_indicators[:3])
        return (
            f"Assessed as '{final_prediction.value}' (indicator index {fraud_risk_score}/100, not a fraud probability) "
            f"using the {mode_label}. Detected {len(actionable_indicators)} risk signal(s), led by: {top_titles}."
        )

