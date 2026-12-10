# JobSentinel-AI (ScamShield AI)

AI-powered platform for detecting fraudulent job and internship opportunities.

## Overview

**ScamShield AI** ("Your First Line of Defense Against Recruitment Fraud") helps students and job seekers evaluate suspicious job postings, internship opportunities, and recruitment messages before applying or sharing sensitive personal information.

> **Demo Notice:** This frontend prototype runs an isolated client-side heuristic scoring engine (`src/services/analysis/scoringEngine.js`) and `localStorage` persistence (`src/services/storage/storageService.js`). Risk scores are indicative demo assessments, not guarantees of legitimacy or fraud.

## Tech Stack

- **React 18 + Vite**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Watermelon UI + shadcn/ui primitives** (`https://registry.watermelon.sh`)
- **React Router DOM**
- **Lucide React**
- **Recharts**
- **Motion / Framer Motion** (`reducedMotion="user"`)
- **React Hot Toast**

## Routes

- `/` — Landing page with interactive threat-analysis preview, bento feature showcase, 3-stage workflow, and scam awareness preview
- `/login`, `/register`, `/forgot-password` — Authentication screens with frontend validation (demo mode)
- `/dashboard` — Security intelligence dashboard with KPI cards, Recharts visualizations, quick actions, and paginated recent analyses
- `/analyze` — 4-section opportunity analyzer with progress bar, character counters, demo presets, and 6-stage scanning overlay
- `/results/:id` — Animated Watermelon UI risk gauge, 6 indicator cards with evidence and per-indicator actions, explainable AI section, breakdown chart, and downloadable report
- `/history` — Searchable, filterable, sortable, paginated history with confirmation-protected deletion
- `/saved` — Searchable & filterable saved opportunities persisted in `localStorage`
- `/awareness` — Scam Awareness Center with interactive category tabs and expandable educational guides
- `/settings` — Tabbed settings (Profile, Security, Notifications, Appearance, Account)
- `/support` — Help & Support Center with FAQ accordion, contact support form, and suspicious opportunity reporting

## Running Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```
