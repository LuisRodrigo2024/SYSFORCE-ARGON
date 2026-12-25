"""Entorno aislado de pruebas: SQLite temporal, sin red y sin auto-refresh."""
from __future__ import annotations

import os
import sys
import tempfile
from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest

_TMP = tempfile.mkdtemp(prefix="argon-test-")
os.environ.update(
    {
        "ARGON_APP_ENV": "test",
        "ARGON_DATABASE_URL": f"sqlite:///{_TMP}/argon.db",
        "ARGON_STORAGE_DIR": f"{_TMP}/pronosticos",
        "ARGON_AUTO_REFRESH": "0",
        "ARGON_ENGINE": "mock",
        "ARGON_STATIC_NPZ": f"{_TMP}/no-existe.npz",
        "ARGON_ADMIN_TOKEN": "secreto-test-token",
        "ARGON_JWT_SECRET": "test-jwt-secret-key-with-at-least-32-chars",
        "ARGON_SEED_DEMO_USERS": "true",
        "ARGON_DEMO_ADMIN_EMAIL": "admin@argon.pe",
        "ARGON_DEMO_ADMIN_PASSWORD": "ArgonAdmin#2026",
        "ARGON_DEMO_OPERATOR_EMAIL": "operador@argon.pe",
        "ARGON_DEMO_OPERATOR_PASSWORD": "ArgonOperador#2026",
    }
)
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from argon_api.demo_data import fake_gfs  # noqa: E402,F401


@pytest.fixture(scope="session")
def client():
    from fastapi.testclient import TestClient

    from argon_api.main import app
    from argon_api.services import pipeline_service

    with TestClient(app) as c:
        pipeline_service.gfs_issued_time = lambda now=None: (
            datetime.now(UTC).replace(minute=0, second=0, microsecond=0) - timedelta(hours=3),
            "test",
        )
        pipeline_service.run_forecast(fetch=lambda h: fake_gfs(48))
        yield c


@pytest.fixture(scope="session")
def operator_headers(client) -> dict[str, str]:
    resp = client.post(
        "/api/auth/login",
        json={"email": "operador@argon.pe", "password": "ArgonOperador#2026"},
    )
    assert resp.status_code == 200, resp.text
    token = resp.json()["accessToken"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture(scope="session")
def admin_headers(client) -> dict[str, str]:
    resp = client.post(
        "/api/auth/login",
        json={"email": "admin@argon.pe", "password": "ArgonAdmin#2026"},
    )
    assert resp.status_code == 200, resp.text
    token = resp.json()["accessToken"]
    return {"Authorization": f"Bearer {token}"}
