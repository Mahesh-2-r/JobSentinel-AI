# JobSentinel AI — Frontend

**"Detect Fake Jobs. Protect Your Future."**

React + TypeScript + Vite + Tailwind CSS v4 frontend for JobSentinel AI, an AI-powered job and internship fraud detection platform.

---

## Quick Start

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Build for production:

```bash
cd frontend
npm run build
```

Typecheck:

```bash
cd frontend
npm run typecheck
```

---

## Environment Configuration (`frontend/.env.example`)

- `VITE_USE_MOCK=true` — Uses local mock data and simulated phrase-level risk evaluation (default). Set to `false` to send requests to the FastAPI backend.
- `VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1` — Base URL for the Axios HTTP client inside `src/services/api.ts`.

All HTTP calls live exclusively inside `src/services/api.ts` using Axios, including human-readable FastAPI `422` validation error formatting (`formatFastApiError`). Components and pages never import Axios or `src/mocks/*` directly.

---

## Demo Credentials (Frontend Simulation Only)

- **Student Portal (`/login`):** `student@jobsentinel.demo` / `Student@123` (or create a new account at `/register`)
- **Admin Portal (`/admin/login`):** `admin@jobsentinel.demo` / `Admin@123` (no public admin registration)

> **Important:** Authentication and simulated scan scores in mock mode are frontend-only demonstrations and do not represent production authentication or verified employer legitimacy.

---

## Implemented Functionality (Phases 1–4)

- **Phase 1 — Setup, Design System & Landing Page:** Brand palette (`#101B36` Navy, `#315EF5` Blue, `#16A36A` Low Risk, `#F2A93B` Medium Risk, `#E5484D` High Risk, `#F6F8FC` Background), sticky responsive Navbar with mobile drawer, Hero with interactive risk preview, Trust/Features/How It Works/Safety Guide/CTA sections, Footer, Contact, Privacy Policy, and Terms pages.
- **Phase 2 — Public Scanner & Result Page:** Login-free `/scan` (`Job Title`, `Company Name`, `Job URL`, `Recruiter Email`, `Company Website`, `Salary Offered`, `"Were you asked to pay a fee?"`, `Job Description`, `Try Sample Job`, `Clear Form`, `Analyse Job`) and `/analysis/:id` displaying `Low / Medium / High Risk`, demo confidence, inline highlighted suspicious phrases inside the original job description with reasons, warning signs, and recommendations.
- **Phase 3 — Student Portal:** Student Login (`/login`), Registration with password strength meter (`/register`), role-protected Student Overview (`/student/dashboard`) with KPI cards & Recharts charts, Scan History (`/student/history`) with search/filter/sort/pagination/delete confirmation, and Report a Scam (`/student/report-scam`) with evidence upload UI and live report history.
- **Phase 4 — Admin Portal:** Admin Login (`/admin/login`), Admin Overview (`/admin/dashboard`) with KPI cards and 4 Recharts visualizations, and Scam Reports Moderation (`/admin/scam-reports`) with filtering, report detail inspection, and live mock status transitions (`Pending`, `Under Review`, `Resolved`).

## Coming Soon / Awaiting Additional Backend Contracts

- Student: `Saved Jobs` (`/student/saved-jobs`), `Safety Guidelines` (`/student/safety-guidelines`), `My Profile` (`/student/profile`), `Settings` (`/student/settings`)
- Admin: `User Management` (`/admin/users`), `Job Monitoring` (`/admin/jobs`), `Dataset Management` (`/admin/datasets`), `Model Monitoring` (`/admin/models`), `Settings` (`/admin/settings`)
- Production JWT authentication & database-backed user/admin management APIs.
