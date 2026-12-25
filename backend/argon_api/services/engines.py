"""Motores de inferencia intercambiables (MockEngine, TorchEngine y ExternalEngine)."""
from __future__ import annotations

import hashlib
import importlib.util
from pathlib import Path
from typing import Protocol

import numpy as np

from ..core.config import settings
from .geometry import Geometry, bilinear_gfs_to_wrf, load_geometry, smooth

RH, T, U, V = 0, 1, 2, 3


class Engine(Protocol):
    name: str
    version: str
    weights_sha256: str
    is_demo: bool

    def predict(self, Xw: np.ndarray, times: np.ndarray) -> np.ndarray: ...


def _hour(times) -> np.ndarray:
    return np.array([int(str(t)[-2:]) for t in times])


class MockEngine:
    """Interpolación + corrección por altura + reglas físicas deterministas para desarrollo y CI."""

    name = "mock-rules"
    version = "mock-rules-v1"
    weights_sha256 = hashlib.sha256(b"argon-mock-rules-v1").hexdigest()
    is_demo = True

    def __init__(self, geo: Geometry | None = None):
        self.geo = geo or load_geometry()
        dem = self.geo.dem.astype(np.float32)
        self.dz = dem - smooth(dem, 9)
        self.rel = dem - smooth(dem, 3)

    def predict(self, Xw, times):
        Y = bilinear_gfs_to_wrf(0.8 * Xw[:, -1] + 0.2 * Xw[:, -2], self.geo).astype(np.float64)
        t_c = Y[..., T] - 273.15
        rh = np.clip(Y[..., RH], 1, 100)
        g = np.log(rh / 100) + 17.67 * t_c / (t_c + 243.5)
        td = 243.5 * g / (17.67 - g)
        speed = np.hypot(Y[..., U], Y[..., V])

        t_new = t_c - 0.0065 * self.dz
        night = np.isin((_hour(times) - 5) % 24, [19, 20, 21, 22, 23, 0, 1, 2, 3, 4, 5, 6])
        pool = 0.8 * np.clip(-self.rel, 0, None) / 100 * np.clip(1 - speed / 3, 0, 1)
        t_new -= night[:, None, None] * pool
        td_new = np.minimum(td - 0.0018 * self.dz, t_new)

        def es(x):
            return 6.112 * np.exp(17.67 * x / (x + 243.5))

        factor = np.clip(1 + 0.06 * self.rel / 100, 0.55, 1.6)
        Y[..., T] = t_new + 273.15
        Y[..., RH] = np.clip(100 * es(td_new) / es(t_new), 1, 100)
        Y[..., U] *= factor
        Y[..., V] *= factor
        return Y.astype(np.float32)


class TorchEngine:
    """Red base PyTorch con carga segura (weights_only=True)."""

    name = "torch"
    is_demo = False

    def __init__(self, geo: Geometry | None = None):
        import torch

        self.torch, self.geo = torch, geo or load_geometry()
        if not self.geo.is_official:
            raise RuntimeError("El modelo real necesita data/static.npz (coordenadas y DEM oficiales).")
        weights, stats = settings.model_weights, settings.model_stats
        if not weights.exists() or not stats.exists():
            raise RuntimeError(f"Faltan {weights} o {stats}.")
        self.weights_sha256 = hashlib.sha256(weights.read_bytes()).hexdigest()
        self.version = settings.model_version or f"argon-cnn-{self.weights_sha256[:12]}"

        with np.load(stats) as st:
            self.mu_x, self.sd_x = st["mu_x"].astype(np.float32), st["sd_x"].astype(np.float32)
            self.clim = torch.tensor(st["clim"], dtype=torch.float32)
            self.asd = torch.tensor(st["anom_sd"], dtype=torch.float32)

        g = self.geo
        lat, lon = np.meshgrid(g.wrf_lats, g.wrf_lons, indexing="ij")
        gy = (lat - g.gfs_lats[0]) / (g.gfs_lats[-1] - g.gfs_lats[0]) * 2 - 1
        gx = (lon - g.gfs_lons[0]) / (g.gfs_lons[-1] - g.gfs_lons[0]) * 2 - 1
        grid_t = torch.tensor(np.stack([gx, gy], -1)[None], dtype=torch.float32)
        dem_t = torch.tensor((g.dem - g.dem.mean()) / g.dem.std(), dtype=torch.float32)[None, None]

        net_cls = starter_net_class(grid_t, dem_t)
        self.net = net_cls()
        self.net.load_state_dict(torch.load(weights, map_location="cpu", weights_only=True))
        self.net.eval()

    def predict(self, Xw, times):
        torch = self.torch
        out = []
        with torch.no_grad():
            for s in range(0, len(Xw), 64):
                x = torch.tensor((Xw[s : s + 64] - self.mu_x) / self.sd_x, dtype=torch.float32)
                h = torch.tensor(_hour(times[s : s + 64]), dtype=torch.long)
                out.append((self.clim[h] + self.net(x, h.float()) * self.asd).numpy())
        return np.concatenate(out).astype(np.float32)


def starter_net_class(grid, dem):
    import torch
    import torch.nn as nn
    import torch.nn.functional as F

    class Net(nn.Module):
        def __init__(self, w=64):
            super().__init__()
            self.enc = nn.Sequential(
                nn.Conv2d(14, w, 3, padding=1),
                nn.GELU(),
                nn.Conv2d(w, w, 3, padding=1),
                nn.GELU(),
            )
            self.static = nn.Parameter(torch.zeros(1, 8, 70, 35))
            self.dec = nn.Sequential(
                nn.Conv2d(w + 9, w, 3, padding=1),
                nn.GELU(),
                nn.Conv2d(w, w, 3, padding=1),
                nn.GELU(),
                nn.Conv2d(w, 4, 1),
            )

        def forward(self, x, h):
            b = x.shape[0]
            x = x.permute(0, 1, 4, 2, 3).reshape(b, 12, 17, 13)
            ang = 2 * np.pi * h / 24
            hh = torch.stack([torch.sin(ang), torch.cos(ang)], 1)[..., None, None].expand(b, 2, 17, 13)
            f = self.enc(torch.cat([x, hh], 1))
            f = F.grid_sample(f, grid.expand(b, -1, -1, -1), align_corners=True)
            f = torch.cat([f, dem.expand(b, -1, -1, -1), self.static.expand(b, -1, -1, -1)], 1)
            return self.dec(f).permute(0, 2, 3, 1)

    return Net


class ExternalEngine:
    """Carga models/argon_model.py (ensamble final de Kaggle) respetando el contrato de inferencia."""

    name = "externo"
    is_demo = False

    def __init__(self, module_path: Path, geo: Geometry | None = None):
        self.geo = geo or load_geometry()
        if not self.geo.is_official:
            raise RuntimeError("El modelo real necesita data/static.npz (coordenadas y DEM oficiales).")
        spec = importlib.util.spec_from_file_location("argon_model_equipo", module_path)
        if spec is None or spec.loader is None:
            raise RuntimeError(f"No se pudo cargar el módulo externo en {module_path}")
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        folder = module_path.parent
        static = {
            "dem": self.geo.dem,
            "gfs_lats": self.geo.gfs_lats,
            "gfs_lons": self.geo.gfs_lons,
            "wrf_lats": self.geo.wrf_lats,
            "wrf_lons": self.geo.wrf_lons,
        }
        self._mod, self._state = mod, mod.cargar(static, folder)
        digest = hashlib.sha256(module_path.read_bytes())
        for f in sorted(folder.glob("*")):
            if f.suffix in {".pt", ".pth", ".npz", ".ckpt", ".bin"}:
                digest.update(f.read_bytes())
        self.weights_sha256 = digest.hexdigest()
        self.version = settings.model_version or getattr(mod, "VERSION", f"argon-{self.weights_sha256[:12]}")

    def predict(self, Xw, times):
        Y = np.asarray(self._mod.predecir(self._state, Xw, np.asarray(times)), dtype=np.float32)
        if Y.shape != (len(Xw), 70, 35, 4):
            raise RuntimeError(f"predecir() debe devolver (N,70,35,4); devolvió {Y.shape}")
        return Y


_ENGINE: Engine | None = None


def build_engine(kind: str | None = None) -> Engine:
    kind = kind or settings.engine
    if kind == "mock":
        return MockEngine()
    external = settings.model_weights.parent / "argon_model.py"
    if kind in ("torch", "externo") and external.exists():
        return ExternalEngine(external)
    if kind == "torch":
        return TorchEngine()
    raise ValueError(f"ARGON_ENGINE desconocido: {kind}")


def get_engine() -> Engine:
    global _ENGINE
    if _ENGINE is None:
        _ENGINE = build_engine()
    return _ENGINE
