.PHONY: help frontend-install frontend-dev frontend-build backend-test backend-dev

help:
	@echo "Available targets:"
	@echo "  make frontend-install  Install frontend npm dependencies"
	@echo "  make frontend-dev      Run Vite dev server (frontend/)"
	@echo "  make frontend-build    Build production frontend bundle"
	@echo "  make backend-dev       Run FastAPI dev server (backend/)"
	@echo "  make backend-test      Run backend pytest suite"

frontend-install:
	cd frontend && npm ci

frontend-dev:
	cd frontend && npm run dev

frontend-build:
	cd frontend && npm run build

backend-dev:
	cd backend && uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload

backend-test:
	cd backend && pytest
