# AI JobGuard – Recruitment Fraud Detection Backend

**AI JobGuard** is a modular, production-oriented FastAPI backend designed to help students and job seekers identify potentially fraudulent job postings and internship opportunities before applying.

It combines deterministic recruitment fraud risk analysis with an isolated machine learning integration layer ready for a trained Scikit-learn / **AutoScientist** model trained on the Kaggle Fake Job Postings dataset, along with SHAP explainability hooks and optional MongoDB persistence.

---

## 1. Project Overview

AI JobGuard analyzes submitted job or internship postings across:
- Job titles and descriptions
- Company information and metadata completeness
- Recruiter email patterns (personal webmail, disposable providers, domain mismatches)
- Salary claims and unrealistic compensation promises
- Application instructions, off-platform chat redirections (WhatsApp/Telegram), and early PII/payment demands
- Application URLs (offline structural checks only; URLs are never auto-fetched)

> **Important Distinction:** When no trained AutoScientist model artifact is configured, the backend operates in a clearly labelled **demo fallback mode** using heuristic risk rules. Detected indicators are automated warning signs rather than independently verified facts about employer legitimacy, and uncalibrated model outputs are never presented as verified fraud probabilities.

---

## 2. Technology Stack

- **Python 3.11+** (verified on Python 3.13)
- **FastAPI** & **Uvicorn**
- **Pydantic v2** & **pydantic-settings**
- **Scikit-learn**, **Pandas**, **NumPy**, **Joblib**
- **SHAP** (explainable AI integration when supported by the loaded model)
- **MongoDB** via **Motor** / **PyMongo** (optional for v1; falls back cleanly to in-memory storage)
- **Pytest** & **HTTPX** (automated API and ML integration testing)
- **python-dotenv** (environment variable configuration)

---

## 3. Folder Structure

```text
backend/
├── app/
│   ├── __init__.py
│   ├── main.py                       # FastAPI entrypoint, middleware, CORS, lifespan
│   ├── core/
│   │   ├── __init__.py
│   │   ├── config.py                 # Environment-based Settings
│   │   ├── container.py              # AppContainer & service/repository DI wiring
│   │   ├── logging.py                # Centralized logging configuration
│   │   └── security.py               # Request size limit, security headers, exception handlers
│   ├── api/
│   │   ├── __init__.py
│   │   ├── dependencies.py           # FastAPI Depends() providers
│   │   ├── health.py                 # GET /, GET /health, GET /favicon.ico
│   │   └── v1/
│   │       ├── __init__.py
│   │       ├── router.py             # Versioned /api/v1 router aggregator
│   │       └── endpoints/
│   │           ├── __init__.py
│   │           ├── analysis.py       # POST /api/v1/analyze, /analyze/text, GET /analyze/{id}
│   │           ├── dashboard.py      # GET /api/v1/dashboard/stats, /history
│   │           └── reports.py        # POST /api/v1/reports, GET /api/v1/reports
│   ├── schemas/
│   │   ├── __init__.py
│   │   ├── job.py                    # JobAnalysisRequest, RawTextAnalysisRequest
│   │   ├── analysis.py               # JobAnalysisResponse, ExplainabilityResult, Dashboard schemas
│   │   └── report.py                 # ReportCreateRequest, ReportResponse, ReportListResponse
│   ├── services/
│   │   ├── __init__.py
│   │   ├── analysis_service.py       # Job & raw-text fraud analysis orchestration
│   │   ├── dashboard_service.py      # Aggregated stats & paginated history service
│   │   ├── report_service.py         # User fraud report submission & listing
│   │   ├── risk_service.py           # Heuristic recruitment fraud indicator detector
│   │   └── explanation_service.py    # SHAP / feature attribution / fallback explainability
│   ├── ml/
│   │   ├── __init__.py
│   │   ├── model_loader.py           # Safe AutoScientist/sklearn model loader with demo fallback
│   │   ├── predictor.py              # Isolated ML inference wrapper
│   │   └── preprocessing.py          # Kaggle Fake Job Postings feature schema & raw text parser
│   ├── db/
│   │   ├── __init__.py
│   │   ├── client.py                 # Optional MongoDB Motor client with graceful fallback
│   │   ├── documents.py              # MongoDB document schemas & collection names
│   │   └── repositories/
│   │       ├── __init__.py
│   │       ├── analysis_repo.py      # Analysis & history persistence repository
│   │       └── report_repo.py        # User report persistence repository
│   └── utils/
│       ├── __init__.py
│       └── validators.py             # Input sanitization, email validation, SSRF-safe URL checks
├── models/                           # Runtime exported ML artifacts (.joblib, feature_schema.json)
├── tests/
│   ├── __init__.py
│   ├── conftest.py                   # Shared TestClient & settings fixtures
│   ├── unit/
│   │   ├── test_risk_service.py
│   │   └── test_validators.py
│   └── integration/
│       ├── test_health.py
│       ├── test_analysis_api.py
│       ├── test_dashboard_api.py
│       ├── test_reports_api.py
│       └── test_ml_pipeline.py
├── pyproject.toml
├── requirements.txt
├── .env.example
├── .gitignore
└── README.md
```

---

## 4. Python Environment Setup

Navigate into the `backend` directory first:

```bash
cd backend
```

### Windows (PowerShell)
```powershell
python -m venv .venv
# Optional: allow Activate.ps1 in the current PowerShell session only
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
.\.venv\Scripts\python.exe -m pip install --upgrade pip
```

> **Windows Application Control Note:** On Windows systems where Application Control blocks `.exe` shims inside `.venv\Scripts\` (e.g., `Program 'pip.exe' failed to run: An Application Control policy has blocked this file`), invoke tools through `.\.venv\Scripts\python.exe -m <module>` (or `python -m <module>` when activated) instead of calling `pip`, `uvicorn`, or `pytest` directly.

### macOS / Linux
```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
```

---

## 5. Dependency Installation

### Windows (PowerShell)
```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

### macOS / Linux
```bash
python -m pip install -r requirements.txt
```

Create your local `.env` configuration file from the example template:

**Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```

**macOS / Linux:**
```bash
cp .env.example .env
```

---

## 6. Running the FastAPI Server

Start the development server from inside `backend/`:

### Windows (PowerShell)
```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### macOS / Linux
```bash
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Default CORS permits the React.js + Vite development server at `http://localhost:5173`. Additional frontend origins can be configured via `ALLOWED_ORIGINS` or `ADDITIONAL_FRONTEND_ORIGINS` in `.env`.

---

## 7. API Endpoint Documentation

### System APIs
| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Service overview, model status, storage mode, and docs link |
| `GET` | `/health` | Detailed health status including ML model and MongoDB connection state |

### Job Analysis APIs
| Method | Path | Description |
| :--- | :--- | :--- |
| `POST` | `/api/v1/analyze` | Analyze structured job posting fields |
| `POST` | `/api/v1/analyze/text` | Extract metadata hints and analyze unstructured job text |
| `GET` | `/api/v1/analyze/{analysis_id}` | Retrieve a previously stored analysis by ID |

### Dashboard APIs
| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/dashboard/stats` | Aggregated metrics computed strictly from stored records |
| `GET` | `/api/v1/dashboard/history` | Paginated analysis history (`limit`, `offset`, optional `risk_level`) |

### Reporting APIs
| Method | Path | Description |
| :--- | :--- | :--- |
| `POST` | `/api/v1/reports` | Submit a user report for a suspicious job posting (`201 Created`) |
| `GET` | `/api/v1/reports` | List submitted reports (`limit`, `offset`, optional `report_reason`) |

---

## 8. Example API Requests and Responses

### `POST /api/v1/analyze`

**Request:**
```json
{
  "job_title": "Remote Data Entry Intern",
  "company_name": "Confidential",
  "job_description": "No interview required! Easy typing job from home 1-2 hours a day. Pay a refundable security deposit and registration fee of $40 via UPI, and message us on WhatsApp.",
  "recruiter_email": "hiring.desk99@gmail.com",
  "salary": "$4000/week",
  "location": "Remote",
  "employment_type": "Internship",
  "experience_required": "No experience required",
  "application_url": "https://example.com/apply"
}
```

**PowerShell Example:**
```powershell
$body = @{
  job_title = "Backend Software Engineering Intern"
  company_name = "Acme Cloud Systems"
  job_description = "Work with our platform team to build FastAPI services and automated Pytest suites."
  recruiter_email = "careers@acmecloud.com"
  salary = "$28/hour"
  location = "Bengaluru, India"
  employment_type = "Internship"
  experience_required = "0-1 years"
  application_url = "https://acmecloud.com/careers/intern"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/analyze" -Method Post -ContentType "application/json" -Body $body
```

**cURL Example (macOS / Linux):**
```bash
curl -X POST "http://127.0.0.1:8000/api/v1/analyze" \
  -H "Content-Type: application/json" \
  -d '{
    "job_title": "Backend Software Engineering Intern",
    "company_name": "Acme Cloud Systems",
    "job_description": "Work with our platform team to build FastAPI services and automated Pytest suites.",
    "recruiter_email": "careers@acmecloud.com",
    "salary": "$28/hour",
    "location": "Bengaluru, India",
    "employment_type": "Internship",
    "experience_required": "0-1 years",
    "application_url": "https://acmecloud.com/careers/intern"
  }'
```

**Sample Response (`200 OK`):**
```json
{
  "analysis_id": "ana_3f8c2a1b9d4e4012",
  "created_at": "2026-12-10T12:20:00Z",
  "job_title": "Backend Software Engineering Intern",
  "company_name": "Acme Cloud Systems",
  "prediction": "Genuine",
  "fraud_risk_score": 0,
  "risk_level": "Low",
  "suspicious_indicators": [],
  "verification_boundary_note": "Detected indicators are automated pattern-based risk signals and/or uncalibrated model outputs. They are not independently verified facts about the company, recruiter identity, or external application URLs.",
  "explanation": "Assessed as 'Genuine' with a fraud risk score of 0/100 using the heuristic demo fallback analyzer (no trained ML model loaded). No suspicious recruitment patterns were detected in the submitted text or metadata, though applicants should still verify employer legitimacy independently.",
  "explainability": {
    "method": "heuristic_rule_attribution",
    "available": false,
    "summary": "No heuristic fraud warning signs were triggered in demo fallback mode.",
    "top_features": [],
    "note": "Demo fallback mode active: SHAP values are not generated without a loaded ML model."
  },
  "recommendations": [
    "No obvious fraud patterns were detected, but always confirm the job listing on the company's official website before sharing sensitive personal documents."
  ],
  "model_name": "heuristic-demo-fallback",
  "model_status": "demo_fallback",
  "model_info": {
    "model_name": "heuristic-demo-fallback",
    "model_status": "demo_fallback",
    "is_demo_fallback": true,
    "raw_model_score": null,
    "score_calibration_note": "Demo fallback mode active: score is derived strictly from heuristic risk rules and is not an ML probability."
  },
  "storage_mode": "in_memory"
}
```

### `POST /api/v1/reports`
```bash
curl -X POST "http://127.0.0.1:8000/api/v1/reports" \
  -H "Content-Type: application/json" \
  -d '{
    "job_title": "Remote Operations Intern",
    "company_name": "Example Org",
    "report_reason": "asked_for_money",
    "details": "Recruiter asked for a $40 training deposit before issuing an offer letter.",
    "reporter_role": "student"
  }'
```

---

## 9. Swagger UI Usage

Once the server is running:
- **Interactive Swagger UI:** `http://127.0.0.1:8000/docs`
- **ReDoc Documentation:** `http://127.0.0.1:8000/redoc`
- **OpenAPI JSON Schema:** `http://127.0.0.1:8000/openapi.json`

Open `/docs` in your browser to inspect every request schema, try endpoints live with **Try it out**, and verify status codes (`200`, `201`, `400`, `404`, `413`, `422`).

---

## 10. Machine Learning Model Integration (AutoScientist)

The ML layer (`app/ml/model_loader.py`, `app/ml/preprocessing.py`, `app/ml/predictor.py`) is decoupled from API routes and ready for a Scikit-learn compatible model exported from **AutoScientist** (trained on the Kaggle Fake Job Postings dataset).

### Steps to Integrate Your Exported Model

1. Place your exported `.joblib` or `.pkl` model file in `backend/models/` (for example, `backend/models/autoscientist_fake_job_model.joblib`).
2. Configure `.env`:
   ```env
   ML_MODEL_PATH="models/autoscientist_fake_job_model.joblib"
   ML_MODEL_NAME="AutoScientist-FakeJobDetector"
   ML_ENABLE_SHAP=true
   ```
3. **Preserving Exact Feature Schema:**
   - If your AutoScientist export is a Scikit-learn `Pipeline` with `feature_names_in_`, `ModelLoader` inspects the expected column names automatically.
   - If your model was saved alongside a separate preprocessor or requires a specific feature order, missing-value fill strategy, or a combined text column, configure:
     ```env
     ML_PREPROCESSOR_PATH="models/preprocessor.joblib"
     ML_FEATURE_SCHEMA_PATH="models/feature_schema.json"
     ```
   - Example `feature_schema.json`:
     ```json
     {
       "input_format": "dataframe",
       "feature_names": [
         "title",
         "location",
         "department",
         "company_profile",
         "description",
         "requirements",
         "benefits",
         "telecommuting",
         "has_company_logo",
         "has_questions",
         "employment_type",
         "required_experience",
         "required_education",
         "industry",
         "function",
         "salary_range"
       ],
       "feature_types": {
         "telecommuting": "int",
         "has_company_logo": "int",
         "has_questions": "int"
       },
       "missing_values": {
         "title": "",
         "description": ""
       }
     }
     ```
   - If your model expects a 1D list/series of combined text instead of a multi-column `DataFrame`, set `"input_format": "text_series"`.
4. Restart the FastAPI server and verify `GET /health` shows `"model_status": "loaded"` and `"is_demo_fallback": false`.

---

## 11. MongoDB Configuration (Optional for v1)

When `MONGODB_URI` is unset, the backend uses thread/async-safe in-memory repositories (`job_analyses`, `analysis_history`, `user_reports`) without errors.

To enable MongoDB persistence:
1. Ensure a MongoDB instance is running locally or via MongoDB Atlas.
2. Update `.env`:
   ```env
   MONGODB_URI="mongodb://localhost:27017"
   MONGODB_DB_NAME="ai_jobguard"
   MONGODB_CONNECT_TIMEOUT_MS=3000
   ```
3. Restart the server. Indexes for `job_analyses`, `analysis_history`, and `user_reports` are created automatically on startup. If MongoDB is unreachable, the server logs a warning and falls back gracefully to `in_memory` mode.

---

## 12. Running Tests

Tests run completely offline without a real ML model file or a running MongoDB instance.

### Windows (PowerShell)
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

### macOS / Linux
```bash
cd backend
pytest -v
```

