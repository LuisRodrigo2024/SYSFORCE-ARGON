"""El motor real carga pesos con la arquitectura del starter y respeta el contrato de formas."""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pytest

torch = pytest.importorskip("torch")
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

from conftest import fake_gfs  # noqa: E402


def test_torch_engine_end_to_end(tmp_path, monkeypatch):
    gfs_lats = np.round(np.arange(-7.25, -11.25 - 1e-9, -0.25), 2)
    gfs_lons = np.round(np.arange(-79.0, -76.0 + 1e-9, 0.25), 2)
    wrf_lats, wrf_lons = np.linspace(-10.48, -8.58, 70), np.linspace(-78.0, -77.05, 35)
    dem = np.random.default_rng(0).uniform(2000, 6000, (70, 35)).astype(np.float32)
    np.savez(
        tmp_path / "static.npz",
        gfs_lats=gfs_lats,
        gfs_lons=gfs_lons,
        wrf_lats=wrf_lats,
        wrf_lons=wrf_lons,
        dem=dem,
    )

    from exportar_artefacto_modelo import exportar

    from argon_api.core import config
    from argon_api.services import engines, geometry
    from argon_api.services.pipeline_service import windows_by_timestamp

    monkeypatch.setattr(config.settings, "static_npz", tmp_path / "static.npz")
    monkeypatch.setattr(config.settings, "model_weights", tmp_path / "modelo.pt")
    monkeypatch.setattr(config.settings, "model_stats", tmp_path / "modelo_stats.npz")
    geometry.load_geometry.cache_clear()
    geo = geometry.load_geometry()
    assert geo.is_official

    grid = torch.zeros(1, 70, 35, 2)
    dem_t = torch.zeros(1, 1, 70, 35)
    model = engines.starter_net_class(grid, dem_t)()
    clim = np.zeros((24, 70, 35, 4), np.float32)
    clim[..., 0] = 70
    clim[..., 1] = 280
    exportar(
        model,
        mu_x=[70, 280, 2, 0],
        sd_x=[15, 8, 3, 3],
        clim_all=clim,
        anom_sd=[10, 3, 2, 2],
        carpeta=tmp_path,
        version="test-cnn",
    )

    eng = engines.TorchEngine(geo)
    X, t = fake_gfs(5)
    W, _, tk = windows_by_timestamp(X, t)
    Y = eng.predict(W, tk)
    assert Y.shape == (len(W), 70, 35, 4) and np.isfinite(Y).all()
    assert 200 < Y[..., 1].mean() < 350
    assert len(eng.weights_sha256) == 64

    geometry.load_geometry.cache_clear()
