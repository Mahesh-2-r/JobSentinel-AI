"""Shared pytest fixtures and test client helpers."""

from contextlib import contextmanager
from typing import Iterator

from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app


@contextmanager
def make_test_client(**setting_overrides) -> Iterator[TestClient]:
    """Create a FastAPI TestClient running in isolated offline in-memory mode."""
    defaults = {"ML_MODEL_PATH": "", "MONGODB_URI": ""}
    defaults.update(setting_overrides)
    app = create_app(Settings(**defaults))
    with TestClient(app) as client:
        yield client
