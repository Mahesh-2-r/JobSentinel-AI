# JobSentinel-AI (ScamShield AI / AI JobGuard)

AI-powered platform for detecting fraudulent job and internship opportunities.
 Live Application

Try JobShield AI: https://jobshield-ai.adaptionlabs.app/

## Repository Structure

```text
JobSentinel-AI/
├── frontend/     # React 18 + Vite + Tailwind CSS v4 SPA
├── backend/      # FastAPI + Scikit-learn / AutoScientist + optional MongoDB API
├── ml/           # Offline ML notebooks, training/export scripts, and local data
├── docs/         # Architecture & API contract documentation
├── Makefile      # Workspace dev/build/test shortcuts
└── docker-compose.yml
```

## Overview

**ScamShield AI** ("Your First Line of Defense Against Recruitment Fraud") helps students and job seekers evaluate suspicious job postings, internship opportunities, and recruitment messages before applying or sharing sensitive personal information.

- **Frontend (`frontend/`):** Runs in simulated demo mode by default (`VITE_USE_MOCK_ANALYSIS=true`) using `frontend/src/features/analyze/services/scoringEngine.js` and `localStorage` persistence, and includes an aligned `/api/v1` client + mapper layer (`frontend/src/services/api/`) for connecting to FastAPI (`VITE_USE_MOCK_ANALYSIS=false`).
- **Backend (`backend/`):** FastAPI service (`AI JobGuard`) combining deterministic recruitment fraud risk checks with an isolated Scikit-learn / AutoScientist model layer, SHAP explainability hooks, and optional MongoDB persistence with automatic in-memory fallback.

## Tech Stack

### Frontend
- **React 18 + Vite**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Watermelon UI + shadcn/ui primitives** (`https://registry.watermelon.sh`)
- **React Router DOM**, **Lucide React**, **Recharts**, **Motion / Framer Motion**, **React Hot Toast**

### Backend
- **Python 3.11+**, **FastAPI**, **Uvicorn**, **Pydantic v2**
- **Scikit-learn**, **Pandas**, **NumPy**, **Joblib**, **SHAP**
- **MongoDB** via **Motor** / **PyMongo** (optional; falls back to in-memory storage)
- **Pytest** & **HTTPX**

## Running Locally

### Frontend
```bash
cd frontend
npm install
npm run dev
```

Build frontend for production:
```bash
cd frontend
npm run build
```

### Backend
See [backend/README.md](backend/README.md) for full setup, `.env` configuration, and AutoScientist model integration:
```bash
cd backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Run backend tests:
```bash
cd backend
pytest
```
