"""Archivo horario de pronóstico (contrato de la sección 3 del diseño de Joel).

Un .npz por hora válida con: hora válida UTC, coordenadas y orientación,
máscara de celdas válidas, resolución, la grilla ARGON (70×35×4), la grilla
GFS de entrada (17×13×4, para el Laboratorio), unidades, niveles y la
identificación del modelo y sus pesos.
"""
from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from functools import lru_cache
from pathlib import Path

import numpy as np

from .errors import ArgonError
from .geometry import GFS_SHAPE, WRF_SHAPE, Geometry

VARIABLES = ["RH", "T", "U", "V"]
UNITS = {"RH": "%", "T": "K", "U": "m/s", "V": "m/s"}
LEVELS = {"RH": "2 m", "T": "2 m", "U": "10 m", "V": "10 m"}
CRS = "EPSG:4326"


def write_artifact(path: Path, *, valid_time: datetime, argon: np.ndarray, gfs: np.ndarray,
                   geo: Geometry, model_version: str, weights_sha256: str,
                   gfs_issued: datetime) -> str:
    """Escribe de forma atómica y devuelve 'completo' o 'parcial'."""
    mask = np.isfinite(argon).all(axis=-1)
    meta = {
        "valid_time_utc": valid_time.astimezone(timezone.utc).isoformat(),
        "gfs_issued_utc": gfs_issued.astimezone(timezone.utc).isoformat(),
        "variables": VARIABLES, "units": UNITS, "levels": LEVELS, "crs": CRS,
        "argon_row0": "south", "gfs_row0": "north", "column0": "west",
        "resolution_km": geo.resolution_km, "official_geometry": geo.is_official,
        "model_version": model_version, "weights_sha256": weights_sha256,
    }
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.stem + ".tmp.npz")
    np.savez_compressed(tmp, argon=argon.astype(np.float32), gfs=gfs.astype(np.float32), mask=mask,
                        wrf_lats=geo.wrf_lats, wrf_lons=geo.wrf_lons,
                        gfs_lats=geo.gfs_lats, gfs_lons=geo.gfs_lons,
                        meta=np.array(json.dumps(meta)))
    os.replace(tmp, path)
    return "completo" if mask.all() else "parcial"


@lru_cache(maxsize=256)
def _read(path: str, mtime: float):
    z = np.load(path, allow_pickle=False)
    return {k: z[k] for k in z.files}


def load_artifact(path: str, *, expected_valid: datetime | None = None,
                  expected_version: str | None = None, expected_sha: str | None = None) -> dict:
    """cargar_artifacto_pronostico: lee y valida; lanza ARTIFACT_* o MODEL_VERSION_MISMATCH."""
    p = Path(path)
    try:
        data = dict(_read(str(p), p.stat().st_mtime))
        meta = json.loads(str(data["meta"]))
    except Exception as exc:                                   # ausente, corrupto, ilegible
        raise ArgonError("ARTIFACT_UNREADABLE") from exc
    problems = []
    if data["argon"].shape != (*WRF_SHAPE, 4) or data["gfs"].shape != (*GFS_SHAPE, 4):
        problems.append("dimensiones")
    if meta.get("variables") != VARIABLES or meta.get("units") != UNITS:
        problems.append("variables o unidades")
    if meta.get("argon_row0") != "south" or meta.get("gfs_row0") != "north":
        problems.append("orientación")
    if expected_valid is not None and \
            datetime.fromisoformat(meta["valid_time_utc"]) != expected_valid.astimezone(timezone.utc):
        problems.append("hora válida")
    if problems:
        raise ArgonError("ARTIFACT_INVALID", f"El archivo del pronóstico no coincide en: {', '.join(problems)}.")
    if (expected_version and meta["model_version"] != expected_version) or \
            (expected_sha and meta["weights_sha256"] != expected_sha):
        raise ArgonError("MODEL_VERSION_MISMATCH")
    data["meta_dict"] = meta
    return data
