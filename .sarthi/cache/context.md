# Sarthi Project Context (v2)

**Project Name:** JobSentinel-AI
**Root Directory:** `/Users/maheshraut/JobSentinel-AI`
**Detected Languages:** css, html, javascript, python, typescript
**Package Managers:** npm
**Test Frameworks:** pytest
**Suggested Profile:** `react-fastapi`

## Active Layers
- **react** (18.3.1) - Confidence: 100%
  - package.json at 'frontend/package.json' declares dependency 'react': '^18.3.1'
  - Found 73 JSX/TSX component files (e.g., frontend/src/context/AppContext.jsx, frontend/src/components/ui/alert-dialog.tsx, frontend/src/components/ui/tabs.tsx)
- **fastapi** (0.115.0) - Confidence: 100%
  - Requirements file at 'backend/requirements.txt' lists 'fastapi'
  - Source file 'backend/app/core/security.py' contains FastAPI import/initialization
- **python-ml** - Confidence: 85%
  - Dependency manifest 'backend/requirements.txt' includes ML libraries: scikit-learn, pandas, numpy

## Quality & Verification Gates
- **Fail on severity:** `high`
- **Require plan:** `True`
- **Require tests:** `True`
