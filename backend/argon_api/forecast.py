"""Reglas meteorológicas del diseño de Joel: selección, muestreo, conversión y avisos."""
from __future__ import annotations

import math
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

import numpy as np
from sqlalchemy import select

from .artifacts import load_artifact
from .config import settings
from .db import CorridaPronostico, PronosticoHorario, SessionLocal, as_utc
from .errors import ArgonError
from .geometry import CellMatch, nearest_cell

LIMA = timezone(timedelta(hours=-5))
RH, T, U, V = 0, 1, 2, 3


# ---------------------------------------------------------------------------
# 4.1 Tiempo
# ---------------------------------------------------------------------------
def local_to_utc(date: str, time: str) -> datetime | None:
    try:
        local = datetime.strptime(f"{date} {time}", "%Y-%m-%d %H:%M").replace(tzinfo=LIMA)
    except (ValueError, TypeError):
        return None
    return local.astimezone(timezone.utc)


def sample_hour(dt: datetime) -> datetime:
    """Política acordada con el frontend: hora completa anterior, sin interpolación."""
    return dt.replace(minute=0, second=0, microsecond=0)


def iso(dt: datetime | None) -> str | None:
    return None if dt is None else as_utc(dt).astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")


def to_local_parts(dt: datetime) -> tuple[str, str]:
    loc = dt.astimezone(LIMA)
    return loc.strftime("%Y-%m-%d"), loc.strftime("%H:%M")


# ---------------------------------------------------------------------------
# 4.2–4.3 Vigencia y selección
# ---------------------------------------------------------------------------
@dataclass
class Selection:
    corrida: CorridaPronostico
    fila: PronosticoHorario
    age_hours: float
    warnings: list[str]

    @property
    def partial(self) -> bool:
        return self.fila.estado == "parcial"


def _current_rows(session, now: datetime):
    cutoff = now - timedelta(hours=settings.forecast_max_age_hours)
    return (select(PronosticoHorario, CorridaPronostico)
            .join(CorridaPronostico, PronosticoHorario.corrida_id == CorridaPronostico.id)
            .where(CorridaPronostico.gfs_emitido_en_utc >= cutoff))


def seleccionar_pronostico(valid_utc: datetime, now: datetime | None = None) -> Selection | None:
    """Completo más reciente; si no hay, parcial más reciente. None si no hay fila para esa hora.

    Lanza NO_CURRENT_FORECAST si no existe ninguna corrida vigente (≤ 12 h).
    """
    now = now or datetime.now(timezone.utc)
    with SessionLocal() as s:
        if not s.execute(_current_rows(s, now).limit(1)).first():
            raise ArgonError("NO_CURRENT_FORECAST")
        rows = s.execute(_current_rows(s, now).where(PronosticoHorario.hora_valida_utc == valid_utc)).all()
    if not rows:
        return None
    rows.sort(key=lambda r: (r[0].estado == "completo", as_utc(r[1].gfs_emitido_en_utc),
                             as_utc(r[1].generado_en_utc)), reverse=True)
    fila, corrida = rows[0]
    age = (now - as_utc(corrida.gfs_emitido_en_utc)).total_seconds() / 3600
    warnings = []
    if age > settings.forecast_warning_age_hours:
        warnings.append("OLD_CYCLE: se usa una emisión GFS anterior (más de 6 horas).")
    if fila.estado == "parcial":
        warnings.append("RESULT_PARTIAL: el pronóstico de esta hora tiene celdas faltantes.")
    return Selection(corrida, fila, round(age, 2), warnings)


def availability(now: datetime | None = None) -> dict:
    """Horas válidas utilizables (de corridas vigentes) y la emisión más reciente."""
    now = now or datetime.now(timezone.utc)
    with SessionLocal() as s:
        rows = s.execute(_current_rows(s, now)).all()
    if not rows:
        return {"hours": [], "latest": None}
    hours = sorted({as_utc(f.hora_valida_utc) for f, _ in rows})
    latest = max((c for _, c in rows), key=lambda c: (as_utc(c.gfs_emitido_en_utc), as_utc(c.generado_en_utc)))
    return {"hours": hours, "latest": latest}


def load_selection(sel: Selection) -> dict:
    return load_artifact(sel.fila.archivo_resultado,
                         expected_valid=as_utc(sel.fila.hora_valida_utc),
                         expected_version=sel.corrida.version_modelo,
                         expected_sha=sel.corrida.huella_pesos_sha256)


# ---------------------------------------------------------------------------
# 4.4 Muestreo espacial y conversiones
# ---------------------------------------------------------------------------
def obtener_dato_para_punto(grid: dict, lat: float, lon: float) -> tuple[CellMatch, np.ndarray] | None:
    cell = nearest_cell(lat, lon, valid_mask=grid["mask"])
    if cell is None:
        return None
    return cell, grid["argon"][cell.row, cell.column]


def convertir_variables(values: np.ndarray) -> dict:
    t_k, rh, u, v = (float(x) for x in (values[T], values[RH], values[U], values[V]))
    speed = math.hypot(u, v)
    direction = (math.degrees(math.atan2(-u, -v)) + 360) % 360   # de dónde viene, como el front
    return {"temperatureC": round(t_k - 273.15, 3), "humidityPct": round(rh, 3),
            "windKmh": round(speed * 3.6, 3), "uMps": round(u, 3), "vMps": round(v, 3),
            "windDirectionDegrees": round(direction, 1), "windMps": round(speed, 3)}


# ---------------------------------------------------------------------------
# 4.5–4.6 Avisos e índice orientativo por viento
# ---------------------------------------------------------------------------
def wind_chill_c(t_c: float, v_ms: float) -> float | None:
    """Fórmula NWS (unidades imperiales). Solo si T ≤ 10 °C y viento > 1,34 m/s."""
    if not (t_c <= 10 and v_ms > 1.34):
        return None
    t_f = t_c * 9 / 5 + 32
    v_mph = v_ms * 2.23694
    w_f = 35.74 + 0.6215 * t_f - 35.75 * v_mph ** 0.16 + 0.4275 * t_f * v_mph ** 0.16
    return round((w_f - 32) * 5 / 9, 1)


def generar_avisos(cond: dict, niveles_confirmados: bool = True) -> tuple[list[dict], float | None]:
    avisos = []
    if cond["temperatureC"] < settings.temperature_below_zero_threshold_c:
        avisos.append({"code": "BELOW_ZERO", "label": "Temperatura del aire bajo cero",
                       "note": "Temperatura del aire a 2 m; no es una medición de helada en superficie."})
    if cond["windMps"] >= settings.wind_very_strong_threshold_m_s:
        avisos.append({"code": "WIND_VERY_STRONG", "label": "Viento muy fuerte (etiqueta informativa ARGON)",
                       "note": "Viento medio a 10 m inspirado en rangos Beaufort; no es ráfaga ni límite de seguridad."})
    elif cond["windMps"] >= settings.wind_strong_threshold_m_s:
        avisos.append({"code": "WIND_STRONG", "label": "Viento fuerte (etiqueta informativa ARGON)",
                       "note": "Viento medio a 10 m inspirado en rangos Beaufort; no es ráfaga ni límite de seguridad."})
    index = wind_chill_c(cond["temperatureC"], cond["windMps"]) if niveles_confirmados else None
    return avisos, index
