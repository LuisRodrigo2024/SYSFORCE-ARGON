"""Entorno aislado: BD y archivos temporales, sin red y sin refresco automático."""
import os
import sys
import tempfile
from datetime import datetime, timedelta, timezone
from pathlib import Path

import numpy as np
import pytest

_TMP = tempfile.mkdtemp(prefix="argon-test-")
os.environ.update({
    "ARGON_DATABASE_URL": f"sqlite:///{_TMP}/argon.db",
    "ARGON_STORAGE_DIR": f"{_TMP}/pronosticos",
    "ARGON_AUTO_REFRESH": "0",
    "ARGON_ENGINE": "mock",
    "ARGON_STATIC_NPZ": f"{_TMP}/no-existe.npz",
    "ARGON_ADMIN_TOKEN": "secreto",
})
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


from argon_api.demo_data import fake_gfs  # noqa: E402,F401


@pytest.fixture(scope="session")
def client():
    from fastapi.testclient import TestClient
    from argon_api.main import app
    from argon_api import pipeline
    with TestClient(app) as c:
        pipeline.gfs_issued_time = lambda now=None: (
            datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0) - timedelta(hours=3), "test")
        pipeline.run_forecast(fetch=lambda h: fake_gfs(48))
        yield c
