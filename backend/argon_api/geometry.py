"""Grillas, relieve y asociación coordenada → celda.

Convenciones del reto (README de la plantilla):
  GFS 17×13: fila 0 = norte · WRF/ARGON 70×35: fila 0 = sur · columna 0 = oeste.
Con data/static.npz se usan las coordenadas y el DEM oficiales. Sin él se usa
una geometría SINTÉTICA de respaldo y todo se marca como no verificado.
"""
from __future__ import annotations

import math
from dataclasses import dataclass
from functools import lru_cache

import numpy as np

from .config import settings

GFS_SHAPE = (17, 13)
WRF_SHAPE = (70, 35)
EARTH_KM = 6371.0


@dataclass(frozen=True)
class Geometry:
    gfs_lats: np.ndarray   # (17,) decreciente (norte → sur)
    gfs_lons: np.ndarray   # (13,)
    wrf_lats: np.ndarray   # (70,) creciente (sur → norte)
    wrf_lons: np.ndarray   # (35,)
    dem: np.ndarray        # (70, 35) metros
    is_official: bool      # True si viene de static.npz

    @property
    def cell_half_diagonal_km(self) -> float:
        """Distancia máxima de un punto al centro de su celda (≈2,12 km para 3 km)."""
        dlat = float(np.abs(np.diff(self.wrf_lats)).mean())
        dlon = float(np.abs(np.diff(self.wrf_lons)).mean())
        lat0 = math.radians(float(self.wrf_lats.mean()))
        dy = dlat * math.pi / 180 * EARTH_KM
        dx = dlon * math.pi / 180 * EARTH_KM * math.cos(lat0)
        return math.hypot(dx / 2, dy / 2)

    @property
    def resolution_km(self) -> float:
        dlat = float(np.abs(np.diff(self.wrf_lats)).mean())
        return round(dlat * math.pi / 180 * EARTH_KM, 2)


def _synthetic() -> Geometry:
    gfs_lats = np.round(np.arange(-7.25, -11.25 - 1e-9, -0.25), 2)    # igual que gfs_forecast.py
    gfs_lons = np.round(np.arange(-79.0, -76.0 + 1e-9, 0.25), 2)
    wrf_lats = np.linspace(-10.48, -8.58, WRF_SHAPE[0])
    wrf_lons = np.linspace(-78.00, -77.05, WRF_SHAPE[1])
    la, lo = np.meshgrid(wrf_lats, wrf_lons, indexing="ij")
    axis = (lo + 77.55) + 0.25 * (la + 9.5)                          # eje NNO–SSE del Callejón
    dem = (3000 + 600 * np.tanh((lo + 77.6) * 3)
           + 1500 * np.exp(-((axis + 0.22) / 0.12) ** 2)              # Cordillera Negra
           + 2500 * np.exp(-((axis - 0.20) / 0.10) ** 2)              # Cordillera Blanca
           - 900 * np.exp(-(axis / 0.08) ** 2))                       # valle del Santa
    return Geometry(gfs_lats, gfs_lons, wrf_lats, wrf_lons, np.maximum(dem, 50).astype(np.float32), False)


@lru_cache(maxsize=1)
def load_geometry() -> Geometry:
    path = settings.static_npz
    if not path.exists():                       # copia junto a los pesos para el despliegue
        alt = settings.model_weights.parent / "static.npz"
        path = alt if alt.exists() and "ARGON_STATIC_NPZ" not in __import__("os").environ else path
    if path.exists():
        s = np.load(path)
        return Geometry(np.asarray(s["gfs_lats"], float), np.asarray(s["gfs_lons"], float),
                        np.asarray(s["wrf_lats"], float), np.asarray(s["wrf_lons"], float),
                        np.asarray(s["dem"], np.float32), True)
    return _synthetic()


def haversine_km(lat1, lon1, lat2, lon2):
    p1, p2 = np.radians(lat1), np.radians(lat2)
    dphi, dlmb = p2 - p1, np.radians(lon2 - lon1)
    a = np.sin(dphi / 2) ** 2 + np.cos(p1) * np.cos(p2) * np.sin(dlmb / 2) ** 2
    return 2 * EARTH_KM * np.arcsin(np.sqrt(a))


@dataclass(frozen=True)
class CellMatch:
    row: int
    column: int
    latitude: float
    longitude: float
    distance_km: float
    elevation_m: float


def nearest_cell(lat: float, lon: float, geo: Geometry | None = None,
                 valid_mask: np.ndarray | None = None) -> CellMatch | None:
    """Celda nativa válida más cercana por distancia geográfica, sin interpolar.

    Devuelve None si el punto cae fuera de la cobertura o más lejos del límite
    geométrico de la celda (regla 4.4 del diseño de Joel).
    """
    geo = geo or load_geometry()
    la, lo = np.meshgrid(geo.wrf_lats, geo.wrf_lons, indexing="ij")
    d = haversine_km(lat, lon, la, lo)
    if valid_mask is not None:
        d = np.where(valid_mask, d, np.inf)
    i, j = np.unravel_index(int(np.argmin(d)), d.shape)
    if not np.isfinite(d[i, j]) or d[i, j] > geo.cell_half_diagonal_km * 1.01:
        return None
    return CellMatch(int(i), int(j), float(la[i, j]), float(lo[i, j]),
                     round(float(d[i, j]), 3), float(geo.dem[i, j]))


def bilinear_gfs_to_wrf(Xt: np.ndarray, geo: Geometry) -> np.ndarray:
    """(N,17,13,C) GFS → (N,70,35,C) por coordenadas (misma lógica que ejemplo_producto.py)."""
    lat_g = geo.gfs_lats[::-1]
    Xs = Xt[:, ::-1]
    fi = np.interp(geo.wrf_lats, lat_g, np.arange(len(lat_g)))
    fj = np.interp(geo.wrf_lons, geo.gfs_lons, np.arange(len(geo.gfs_lons)))
    i0 = np.clip(np.floor(fi).astype(int), 0, len(lat_g) - 2); di = (fi - i0)[None, :, None, None]
    j0 = np.clip(np.floor(fj).astype(int), 0, len(geo.gfs_lons) - 2); dj = (fj - j0)[None, None, :, None]
    A = Xs[:, i0][:, :, j0]; B = Xs[:, i0][:, :, j0 + 1]
    C = Xs[:, i0 + 1][:, :, j0]; D = Xs[:, i0 + 1][:, :, j0 + 1]
    return ((A * (1 - dj) + B * dj) * (1 - di) + (C * (1 - dj) + D * dj) * di).astype(np.float32)


def smooth(a: np.ndarray, k: int = 9) -> np.ndarray:
    p = k // 2
    ap = np.pad(a, p, mode="edge")
    out = np.zeros_like(a, dtype=np.float32)
    for di in range(k):
        for dj in range(k):
            out += ap[di:di + a.shape[0], dj:dj + a.shape[1]]
    return out / (k * k)
