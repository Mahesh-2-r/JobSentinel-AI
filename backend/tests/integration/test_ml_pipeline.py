"""Integration tests for ML model loading, fallback safety, and inference."""

from pathlib import Path

import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

from tests.conftest import make_test_client


def test_missing_model_file_uses_demo_fallback_safely() -> None:
    with make_test_client(ML_MODEL_PATH="models/does_not_exist.joblib") as client:
        health = client.get("/health").json()
        assert health["ml_model"]["model_status"] == "demo_fallback"
        assert health["ml_model"]["is_demo_fallback"] is True

        res = client.post(
            "/api/v1/analyze",
            json={
                "job_title": "Python Developer",
                "company_name": "Northwind Labs",
                "job_description": "Develop backend APIs and maintain PostgreSQL schemas.",
                "recruiter_email": "jobs@northwindlabs.com",
            },
        )
        assert res.status_code == 200
        body = res.json()
        assert body["model_status"] == "demo_fallback"
        assert body["explainability"]["method"] == "heuristic_rule_attribution"


def test_corrupt_model_file_does_not_crash_backend(tmp_path: Path) -> None:
    bad_file = tmp_path / "corrupt_model.joblib"
    bad_file.write_text("not a valid pickle or joblib file", encoding="utf-8")

    with make_test_client(ML_MODEL_PATH=str(bad_file)) as client:
        health = client.get("/health").json()
        assert health["status"] == "healthy"
        assert health["ml_model"]["model_status"] == "error_fallback"
        assert health["ml_model"]["is_demo_fallback"] is True


def test_loaded_sklearn_pipeline_runs_inference_with_exact_features(
    tmp_path: Path,
) -> None:
    train_df = pd.DataFrame(
        {
            "title": [
                "Senior Backend Engineer",
                "Data Scientist",
                "Work From Home Pay Registration Fee",
                "Earn Cash Fast Security Deposit",
            ],
            "description": [
                "Build scalable Python services with unit tests and CI/CD pipelines.",
                "Analyze telemetry datasets using pandas and scikit-learn models.",
                "Pay registration fee via telegram and earn $5000 weekly no interview.",
                "Send upfront security deposit via gift card for guaranteed job.",
            ],
            "telecommuting": [0, 0, 1, 1],
        }
    )
    y = [0, 0, 1, 1]

    preproc = ColumnTransformer(
        transformers=[
            ("title_tfidf", TfidfVectorizer(), "title"),
            ("desc_tfidf", TfidfVectorizer(), "description"),
            ("num", "passthrough", ["telecommuting"]),
        ]
    )
    pipeline = Pipeline(
        [
            ("preprocessor", preproc),
            ("classifier", LogisticRegression(max_iter=500)),
        ]
    )
    pipeline.fit(train_df, y)

    model_file = tmp_path / "autoscientist_test.joblib"
    joblib.dump(pipeline, model_file)

    with make_test_client(
        ML_MODEL_PATH=str(model_file),
        ML_MODEL_NAME="AutoScientist-TestPipeline",
    ) as client:
        health = client.get("/health").json()
        assert health["ml_model"]["model_status"] == "loaded"
        assert health["ml_model"]["is_demo_fallback"] is False

        res = client.post(
            "/api/v1/analyze",
            json={
                "job_title": "Pay Registration Fee Remote",
                "job_description": (
                    "Pay registration fee upfront and earn weekly via telegram."
                ),
            },
        )
        assert res.status_code == 200
        body = res.json()
        assert body["model_status"] == "loaded"
        assert body["model_name"] == "AutoScientist-TestPipeline"
        assert body["model_info"]["is_demo_fallback"] is False
        assert body["model_info"]["raw_model_score"] is not None
        assert "uncalibrated" in body["model_info"]["score_calibration_note"].lower()
