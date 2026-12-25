"""Pipeline de actualización meteorológica: Open-Meteo → modelo → artefactos → BD."""
from __future__ import annotations

import json
import logging
import shutil
import sys
import threading
import urllib.request
from datetime import UTC, datetime, timedelta
from pathlib import Path

import numpy as np
from sqlalchemy.orm import Session

from ..core.config import BACKEND_DIR, settings
from ..core.errors import ArgonError
from ..db.session import SessionLocal, as_utc
from ..repositories.forecast_repository import ForecastRepository
from .artifacts import load_artifact, write_artifact
from .engines import Engine, get_engine
from .forecast_service import iso
from .geometry import load_geometry

log = logging.getLogger("argon.pipeline")
_lock = threading.Lock()


def fetch_gfs(forecast_hours: int, past_hours: int | None = None):
    if str(BACKEND_DIR) not in sys.path:
        sys.path.insert(0, str(BACKEND_DIR))
    from gfs_forecast import get_gfs_forecast

    return get_gfs_forecast(
        forecast_hours=forecast_hours,
        past_hours=settings.past_hours if past_hours is None else past_hours,
    )


def gfs_issued_time(now: datetime | None = None) -> tuple[datetime, str]:
    try:
        with urllib.request.urlopen(
            "https://api.open-meteo.com/data/ncep_gfs025/static/meta.json",
            timeout=10,
        ) as r:
            ts = json.load(r)["last_run_initialisation_time"]
        return datetime.fromtimestamp(int(ts), UTC), "open-meteo-meta"
    except Exception:
        now = now or datetime.now(UTC)
        ready = now - timedelta(hours=5)
        return (
            ready.replace(hour=ready.hour - ready.hour % 6, minute=0, second=0, microsecond=0),
            "estimada",
        )


def windows_by_timestamp(X: np.ndarray, times: np.ndarray):
    ts = [datetime.strptime(str(t), "%Y%m%d%H").replace(tzinfo=UTC) for t in times]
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


def registrar_corrida_y_resultados(
    *,
    db: Session,
    engine: Engine,
    gfs_issued: datetime,
    generated: datetime,
    valid_times: list[datetime],
    Y: np.ndarray,
    gfs_now: np.ndarray,
    issued_source: str = "estimada",
) -> int:
    if not engine.version or len(engine.weights_sha256) != 64:
        raise ArgonError("MODEL_VERSION_MISMATCH", "Versión del modelo o huella SHA-256 inválida.")
    geo = load_geometry()
    folder = settings.storage_dir / f"corrida_{generated:%Y%m%dT%H%M%SZ}"
    rows: list[tuple[datetime, str, str]] = []
    try:
        for k, vt in enumerate(valid_times):
            path = folder / f"{vt:%Y%m%d%H}.npz"
            estado = write_artifact(
                path,
                valid_time=vt,
                argon=Y[k],
                gfs=gfs_now[k],
                geo=geo,
                model_version=engine.version,
                weights_sha256=engine.weights_sha256,
                gfs_issued=gfs_issued,
            )
            load_artifact(
                str(path),
                expected_valid=vt,
                expected_version=engine.version,
                expected_sha=engine.weights_sha256,
            )
            rows.append((vt, estado, str(path)))
        return ForecastRepository(db).create_run_with_hours(
            version_modelo=engine.version,
            huella_pesos_sha256=engine.weights_sha256,
            gfs_emitido_en_utc=gfs_issued,
            generado_en_utc=generated,
            fuente_emision=issued_source,
            motor=engine.name,
            rows=rows,
        )
    except Exception:
        db.rollback()
        shutil.rmtree(folder, ignore_errors=True)
        raise


def purge_old_runs(db: Session, keep_hours: float = 48) -> int:
    cutoff = datetime.now(UTC) - timedelta(hours=keep_hours)
    repo = ForecastRepository(db)
    old_runs = repo.list_runs_before(cutoff)
    if not old_runs:
        return 0
    folders_to_remove: list[Path] = []
    for c in old_runs:
        folders_to_remove.extend({Path(h.archivo_resultado).parent for h in c.horas})
        repo.delete_run(c)
    db.commit()
    for folder in set(folders_to_remove):
        shutil.rmtree(folder, ignore_errors=True)
    log.info("Corridas antiguas eliminadas: %d", len(old_runs))
    return len(old_runs)


def run_forecast(fetch=None, now: datetime | None = None, db: Session | None = None) -> dict:
    if not _lock.acquire(blocking=False):
        raise ArgonError("REFRESH_IN_PROGRESS")
    own_session = db is None
    session = db or SessionLocal()
    fetch_fn = fetch or fetch_gfs
    try:
        engine = get_engine()
        try:
            X, times = fetch_fn(settings.forecast_hours)
        except Exception as exc:
            raise ArgonError("PROVIDER_FAILURE") from exc
        if X.ndim != 4 or X.shape[1:] != (17, 13, 4) or len(X) < 3:
            raise ArgonError(
                "ARTIFACT_INVALID",
                f"Open-Meteo devolvió una forma inesperada: {X.shape}.",
            )
        gfs_issued, issued_source = gfs_issued_time(now)
        Xw, valid_times, t_keep = windows_by_timestamp(X, times)
        Y = engine.predict(Xw, t_keep)
        generated = now or datetime.now(UTC)
        corrida_id = registrar_corrida_y_resultados(
            db=session,
            engine=engine,
            gfs_issued=gfs_issued,
            generated=generated,
            valid_times=valid_times,
            Y=Y,
            gfs_now=Xw[:, -1],
            issued_source=issued_source,
        )
        purge_old_runs(session)
        summary = {
            "status": "publicado",
            "corridaId": corrida_id,
            "horas": len(valid_times),
            "desde": valid_times[0].isoformat(),
            "hasta": valid_times[-1].isoformat(),
            "gfsEmitidoEnUtc": gfs_issued.isoformat(),
            "fuenteEmision": issued_source,
            "versionModelo": engine.version,
            "motor": engine.name,
        }
        log.info("Corrida publicada: %s", summary)
        return summary
    finally:
        if own_session:
            session.close()
        _lock.release()


def list_runs(db: Session, limit: int = 20) -> list[dict]:
    runs = ForecastRepository(db).list_recent_runs(limit=limit)
    return [
        {
            "id": int(r.id),
            "versionModelo": r.version_modelo,
            "weightsSha256": r.huella_pesos_sha256,
            "gfsIssuedAt": iso(r.gfs_emitido_en_utc) or "",
            "generatedAt": iso(r.generado_en_utc) or "",
            "issuedSource": r.fuente_emision,
            "engine": r.motor,
            "hoursCount": len(r.horas),
        }
        for r in runs
    ]


def latest_generated() -> datetime | None:
    with SessionLocal() as s:
        c = ForecastRepository(s).latest_generated()
        return None if c is None else as_utc(c.generado_en_utc)


def start_auto_refresh(stop: threading.Event) -> threading.Thread:
    def loop():
        while not stop.is_set():
            last = latest_generated()
            due = last is None or datetime.now(UTC) - last > timedelta(
                hours=settings.refresh_every_hours
            )
            if due:
                try:
                    run_forecast()
                except Exception as exc:
                    log.warning("No se pudo actualizar el pronóstico: %s", exc)
            stop.wait(30 * 60)

    th = threading.Thread(target=loop, name="argon-auto-refresh", daemon=True)
    th.start()
    return th
