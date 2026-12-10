# Offline ML Workspace

This directory isolates **offline** dataset preparation, AutoScientist / Scikit-learn model training, evaluation, and artifact export from the runtime FastAPI inference code inside `backend/app/ml/`.

## Layout
- `notebooks/` — Exploratory analysis and training notebooks.
- `scripts/` — CLI scripts for training, evaluating, and exporting `.joblib` models plus `feature_schema.json`.
- `data/` — Local raw/processed datasets (gitignored).

## Exporting a Model for Backend Serving
Place exported `.joblib` / `.pkl` artifacts and optional `feature_schema.json` into `backend/models/` and point `backend/.env` (`ML_MODEL_PATH`, `ML_FEATURE_SCHEMA_PATH`) to them.
