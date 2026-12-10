# JobSentinel-AI Architecture

JobSentinel-AI is organized as a modular monorepo with strict separation between client UI, HTTP API serving, persistence, and offline ML experimentation:

```text
JobSentinel-AI/
├── frontend/   # React 18 + Vite + Tailwind v4 SPA (feature-based src/features + shared src/components)
├── backend/    # FastAPI REST API + Scikit-learn runtime inference + MongoDB/in-memory repositories
├── ml/         # Offline notebooks, training/evaluation scripts, and local datasets
└── docs/       # Architecture notes and frontend <-> backend API contract mapping
```

## Frontend Layers (`frontend/src/`)
- `app/`: Application shell configuration (`env.js`, `navigation.js`), split React context providers (`AuthContext`, `PreferencesContext`, `AppProvider`), router (`AppRoutes.jsx`), and theme CSS (`globals.css`).
- `components/`: Domain-agnostic primitives (`ui/`, `common/`, `layout/`, `motion/`, `charts/`).
- `features/`: Feature slices co-locating route pages with feature-specific components and services (`analyze/`, `results/`, `dashboard/`, `history/`, `saved/`, `awareness/`, `auth/`, `settings/`, `support/`, `landing/`).
- `services/`: API HTTP client, FastAPI `/api/v1` endpoint definitions, request/response mappers, and browser `localStorage` persistence.
- `domain/`: Shared domain constants (`opportunity.js`) and demo fixtures (`mockData.js`).

## Backend Layers (`backend/app/`)
- `core/`: Settings (`config.py`), DI container (`container.py`), logging (`logging.py`), and HTTP security middleware (`security.py`).
- `api/`: System health endpoints (`health.py`), FastAPI dependency providers (`dependencies.py`), and versioned routers (`api/v1/endpoints/` aggregated via `api/v1/router.py`).
- `services/`: Single-responsibility services (`AnalysisService`, `DashboardService`, `ReportService`, `RiskService`, `ExplanationService`).
- `ml/`: Safe model loading (`model_loader.py`), preprocessing (`preprocessing.py`), and inference (`predictor.py`).
- `db/`: Motor MongoDB connection (`client.py`), document schemas (`documents.py`), and repositories (`repositories/analysis_repo.py`, `repositories/report_repo.py`).
