"""Job de pronóstico: Open-Meteo (gfs_forecast.py oficial) → modelo → archivos → BD.

Se ejecuta cada ~6 h (hilo interno, GitHub Action o `python -m scripts.correr_pronostico`).
Implementa registrar_corrida_y_resultados del diseño de Joel.
"""
from __future__ import annotations

import json
import logging
import shutil
import sys
import threading
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

import numpy as np

from .artifacts import load_artifact, write_artifact
from .config import BACKEND_DIR, settings
from .db import CorridaPronostico, PronosticoHorario, SessionLocal
from .engines import Engine, get_engine
from .errors import ArgonError
from .geometry import load_geometry

log = logging.getLogger("argon.pipeline")
_lock = threading.Lock()


def fetch_gfs(forecast_hours: int, past_hours: int | None = None):
    """Usa el script oficial de ingesta GFS para mantener paridad con el modelo."""
    if str(BACKEND_DIR) not in sys.path:
        sys.path.insert(0, str(BACKEND_DIR))
    from gfs_forecast import get_gfs_forecast              # backend/gfs_forecast.py
    return get_gfs_forecast(forecast_hours=forecast_hours,
                            past_hours=settings.past_hours if past_hours is None else past_hours)


def gfs_issued_time(now: datetime | None = None) -> tuple[datetime, str]:
    """Hora de emisión del ciclo GFS usado: metadatos de Open-Meteo o estimación por ciclo."""
    try:
        with urllib.request.urlopen(
                "https://api.open-meteo.com/data/ncep_gfs025/static/meta.json", timeout=10) as r:
            ts = json.load(r)["last_run_initialisation_time"]
        return datetime.fromtimestamp(int(ts), timezone.utc), "open-meteo-meta"
    except Exception:
        now = now or datetime.now(timezone.utc)
        ready = now - timedelta(hours=5)                    # un ciclo suele publicarse 4–6 h después
        return ready.replace(hour=ready.hour - ready.hour % 6, minute=0, second=0, microsecond=0), "estimada"


def windows_by_timestamp(X: np.ndarray, times: np.ndarray):
    """Ventanas [t-2, t-1, t] buscadas por hora UTC. Solo se devuelven horas con ventana completa."""
    ts = [datetime.strptime(str(t), "%Y%m%d%H").replace(tzinfo=timezone.utc) for t in times]
    pos = {t: i for i, t in enumerate(ts)}
    keep, win = [], []
    for i, t in enumerate(ts):
        idx = [pos.get(t - timedelta(hours=lag)) for lag in (2, 1, 0)]
        if None in idx:
            continue
        keep.append(i)
        win.append(X[idx])
    if not win:
        return np.empty((0, 3, *X.shape[1:]), np.float32), [], np.array([])
    return np.stack(win).astype(np.float32), [ts[i] for i in keep], np.asarray(times)[keep]


def registrar_corrida_y_resultados(*, engine: Engine, gfs_issued: datetime, generated: datetime,
                                   valid_times: list[datetime], Y: np.ndarray, gfs_now: np.ndarray,
                                   issued_source: str = "estimada") -> int:
    """Guarda archivos, verifica que se lean y registra todo en una sola transacción."""
    if not engine.version or len(engine.weights_sha256) != 64:
        raise ArgonError("MODEL_VERSION_MISMATCH", "Versión del modelo o huella SHA-256 inválida.")
    geo = load_geometry()
    folder = settings.storage_dir / f"corrida_{generated:%Y%m%dT%H%M%SZ}"
    rows = []
    try:
        for k, vt in enumerate(valid_times):
            path = folder / f"{vt:%Y%m%d%H}.npz"
            estado = write_artifact(path, valid_time=vt, argon=Y[k], gfs=gfs_now[k], geo=geo,
                                    model_version=engine.version, weights_sha256=engine.weights_sha256,
                                    gfs_issued=gfs_issued)
            load_artifact(str(path), expected_valid=vt, expected_version=engine.version,
                          expected_sha=engine.weights_sha256)          # se puede leer
            rows.append((vt, estado, str(path)))
        with SessionLocal.begin() as s:                                # transacción
            corrida = CorridaPronostico(version_modelo=engine.version,
                                        huella_pesos_sha256=engine.weights_sha256,
                                        gfs_emitido_en_utc=gfs_issued, generado_en_utc=generated,
                                        fuente_emision=issued_source[:20], motor=engine.name[:20])
            s.add(corrida)
            s.flush()
            s.add_all([PronosticoHorario(corrida_id=corrida.id, hora_valida_utc=vt, estado=e,
                                         archivo_resultado=p) for vt, e, p in rows])
            return corrida.id
    except Exception:
        shutil.rmtree(folder, ignore_errors=True)                     # limpieza de archivos sin referencia
        raise


def run_forecast(fetch=fetch_gfs, now: datetime | None = None) -> dict:
    """Una corrida completa. Devuelve un resumen para logs y para /api/admin/corridas."""
    if not _lock.acquire(blocking=False):
        raise ArgonError("REFRESH_IN_PROGRESS")
    try:
        engine = get_engine()
        try:
            X, times = fetch(settings.forecast_hours)
        except Exception as exc:
            raise ArgonError("PROVIDER_FAILURE") from exc
        if X.ndim != 4 or X.shape[1:] != (17, 13, 4) or len(X) < 3:
            raise ArgonError("ARTIFACT_INVALID", f"Open-Meteo devolvió una forma inesperada: {X.shape}.")
        gfs_issued, issued_source = gfs_issued_time(now)
        Xw, valid_times, t_keep = windows_by_timestamp(X, times)
        Y = engine.predict(Xw, t_keep)
        generated = now or datetime.now(timezone.utc)
        corrida_id = registrar_corrida_y_resultados(
            engine=engine, gfs_issued=gfs_issued, generated=generated,
            valid_times=valid_times, Y=Y, gfs_now=Xw[:, -1], issued_source=issued_source)
        purge_old_runs()
        summary = {"status": "publicado", "corridaId": corrida_id, "horas": len(valid_times),
                   "desde": valid_times[0].isoformat(), "hasta": valid_times[-1].isoformat(),
                   "gfsEmitidoEnUtc": gfs_issued.isoformat(), "fuenteEmision": issued_source,
                   "versionModelo": engine.version, "motor": engine.name}
        log.info("Corrida publicada: %s", summary)
        return summary
    finally:
        _lock.release()


def purge_old_runs(keep_hours: float = 48) -> int:
    """Borra corridas cuya emisión GFS tiene más de `keep_hours` (ya no son vigentes) y sus archivos."""
    cutoff = datetime.now(timezone.utc) - timedelta(hours=keep_hours)
    removed = 0
    with SessionLocal.begin() as s:
        for c in s.query(CorridaPronostico).filter(CorridaPronostico.gfs_emitido_en_utc < cutoff).all():
            folders = {Path(h.archivo_resultado).parent for h in c.horas}
            s.delete(c)
            for f in folders:
                shutil.rmtree(f, ignore_errors=True)
            removed += 1
    if removed:
        log.info("Corridas antiguas eliminadas: %d", removed)
    return removed


def latest_generated() -> datetime | None:
    with SessionLocal() as s:
        c = s.query(CorridaPronostico).order_by(CorridaPronostico.generado_en_utc.desc()).first()
        if c is None:
            return None
        g = c.generado_en_utc
        return g if g.tzinfo else g.replace(tzinfo=timezone.utc)


def start_auto_refresh(stop: threading.Event) -> threading.Thread:
    """Hilo que corre el job al iniciar y luego cada `refresh_every_hours`."""
    def loop():
        while not stop.is_set():
            last = latest_generated()
            due = last is None or datetime.now(timezone.utc) - last > timedelta(hours=settings.refresh_every_hours)
            if due:
                try:
                    run_forecast()
                except Exception as exc:                    # se reintenta en el próximo ciclo
                    log.warning("No se pudo actualizar el pronóstico: %s", exc)
            stop.wait(30 * 60)
    th = threading.Thread(target=loop, name="argon-auto-refresh", daemon=True)
    th.start()
    return th
