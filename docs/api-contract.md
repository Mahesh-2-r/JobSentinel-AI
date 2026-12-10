# Frontend ↔ Backend API Contract

Base URL: `VITE_API_BASE_URL` (default `http://127.0.0.1:8000/api/v1`)

## Endpoints

| Purpose | Method & Path | Frontend Module | Backend Endpoint |
| :--- | :--- | :--- | :--- |
| Health check | `GET /health` | — | `app/api/health.py` |
| Structured job analysis | `POST /api/v1/analyze` | `frontend/src/features/analyze/services/analysisService.js` | `backend/app/api/v1/endpoints/analysis.py` |
| Raw text job analysis | `POST /api/v1/analyze/text` | `frontend/src/services/api/endpoints.js` | `backend/app/api/v1/endpoints/analysis.py` |
| Retrieve analysis by ID | `GET /api/v1/analyze/{analysis_id}` | `frontend/src/services/api/endpoints.js` | `backend/app/api/v1/endpoints/analysis.py` |
| Dashboard metrics | `GET /api/v1/dashboard/stats` | `frontend/src/services/api/endpoints.js` | `backend/app/api/v1/endpoints/dashboard.py` |
| Paginated history | `GET /api/v1/dashboard/history` | `frontend/src/services/api/endpoints.js` | `backend/app/api/v1/endpoints/dashboard.py` |
| Submit / list reports | `POST / GET /api/v1/reports` | `frontend/src/services/api/endpoints.js` | `backend/app/api/v1/endpoints/reports.py` |

## Payload Mapping (`frontend/src/services/api/mappers.js`)
- `toBackendJobRequest(input)` transforms frontend camelCase fields (`jobTitle`, `companyName`, `jobDescription`, `recruiterEmail`, `salaryAmount`, `jobLocation`, `jobType`, `experienceRequired`, `applicationUrl`) into FastAPI `JobAnalysisRequest` snake_case fields (`job_title`, `company_name`, `job_description`, `recruiter_email`, `salary`, `location`, `employment_type`, `experience_required`, `application_url`).
- `fromBackendAnalysisResponse(payload, originalInput)` converts `JobAnalysisResponse` (`analysis_id`, `fraud_risk_score`, `suspicious_indicators`, `recommendations`, `model_info`) into the frontend analysis view model consumed by `ResultsPage`, `DashboardPage`, and `HistoryPage`.
