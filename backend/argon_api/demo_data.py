"""GFS sintético con la misma forma que get_gfs_forecast() (solo pruebas y modo demo)."""
from datetime import datetime, timedelta, timezone

import numpy as np


def fake_gfs(hours: int = 48, start: datetime | None = None, nan_at: int | None = None):
    """Imita get_gfs_forecast(): X (H,17,13,4) RH %, T K, U, V m/s · times 'YYYYMMDDHH' UTC."""
    start = start or datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0) - timedelta(hours=2)
    times = [start + timedelta(hours=k) for k in range(hours)]
    lat = np.arange(-7.25, -11.25 - 1e-9, -0.25)[:, None]
    lon = np.arange(-79.0, -76.0 + 1e-9, 0.25)[None, :]
    X = np.zeros((hours, 17, 13, 4), np.float32)
    for k, t in enumerate(times):
        diurnal = np.cos(((t.hour - 5) % 24 - 14) / 24 * 2 * np.pi)
        X[k, ..., 0] = np.clip(70 - 15 * diurnal + 0 * lat, 5, 100)
        X[k, ..., 1] = 273.15 + 12 - 4 * (lon + 77.5) ** 2 + 6 * diurnal + 0 * lat
        X[k, ..., 2] = 4 + 3 * diurnal + 0 * lat + 0 * lon
        X[k, ..., 3] = -1.5 + 0 * lat + 0 * lon
    if nan_at is not None:
        X[nan_at, 5:8, 5:8, :] = np.nan
    return X, np.array([t.strftime("%Y%m%d%H") for t in times])
