"""Servicio meteorológico y operacional de ARGON (OP02–OP06 + reglas meteorológicas)."""
from __future__ import annotations

import json
import math
import uuid
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta, timezone

import numpy as np
from sqlalchemy.orm import Session

from ..core.config import settings
from ..core.errors import ArgonError
from ..db.models import CorridaPronostico, PronosticoHorario
from ..db.session import as_utc
from ..repositories.forecast_repository import ForecastRepository
from .artifacts import load_artifact
from .catalog_service import get_itinerary, list_itineraries
from .engines import get_engine
from .geometry import load_geometry

LIMA = timezone(timedelta(hours=-5))
RH, T, U, V = 0, 1, 2, 3
DECLARATIONS = {"confirmed", "unavailable", "unknown"}
VARIABLE_INFO = {
    "temperature": {"unit": "°C", "min": -8.0, "max": 22.0},
    "humidity": {"unit": "%", "min": 20.0, "max": 100.0},
    "u": {"unit": "m/s", "min": -5.0, "max": 8.0},
    "v": {"unit": "m/s", "min": -5.0, "max": 8.0},
    "wind": {"unit": "km/h", "min": 0.0, "max": 35.0},
}


# ---------------------------------------------------------------------------
# Utilidades temporales
# ---------------------------------------------------------------------------
def local_to_utc(date: str | None, time: str | None) -> datetime | None:
    try:
        local = datetime.strptime(f"{date} {time}", "%Y-%m-%d %H:%M").replace(tzinfo=LIMA)
    except (ValueError, TypeError):
        return None
    return local.astimezone(UTC)


def sample_hour(dt: datetime) -> datetime:
    """Política de muestreo: hora completa anterior, sin interpolación."""
    return dt.replace(minute=0, second=0, microsecond=0)


def iso(dt: datetime | None) -> str | None:
    return None if dt is None else as_utc(dt).astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%S.000Z")


def to_local_parts(dt: datetime) -> tuple[str, str]:
    loc = dt.astimezone(LIMA)
    return loc.strftime("%Y-%m-%d"), loc.strftime("%H:%M")


# ---------------------------------------------------------------------------
# Vigencia, selección y lectura de artefactos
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


def seleccionar_pronostico(
    db: Session,
    valid_utc: datetime,
    now: datetime | None = None,
) -> Selection | None:
    now = now or datetime.now(UTC)
    cutoff = now - timedelta(hours=settings.forecast_max_age_hours)
    repo = ForecastRepository(db)
    if not repo.has_current_rows(cutoff):
        raise ArgonError("NO_CURRENT_FORECAST")
    rows = repo.rows_for_valid_time(cutoff, valid_utc)
    if not rows:
        return None
    rows.sort(
        key=lambda r: (
            r[0].estado == "completo",
            as_utc(r[1].gfs_emitido_en_utc),
            as_utc(r[1].generado_en_utc),
        ),
        reverse=True,
    )
    fila, corrida = rows[0]
    age = (now - as_utc(corrida.gfs_emitido_en_utc)).total_seconds() / 3600
    warnings = []
    if age > settings.forecast_warning_age_hours:
        warnings.append("OLD_CYCLE: se usa una emisión GFS anterior (más de 6 horas).")
    if fila.estado == "parcial":
        warnings.append("RESULT_PARTIAL: el pronóstico de esta hora tiene celdas faltantes.")
    return Selection(corrida, fila, round(age, 2), warnings)


def availability(db: Session, now: datetime | None = None) -> dict:
    now = now or datetime.now(UTC)
    cutoff = now - timedelta(hours=settings.forecast_max_age_hours)
    rows = ForecastRepository(db).current_rows(cutoff)
    if not rows:
        return {"hours": [], "latest": None}
    hours = sorted({as_utc(f.hora_valida_utc) for f, _ in rows})
    latest = max(
        (c for _, c in rows),
        key=lambda c: (as_utc(c.gfs_emitido_en_utc), as_utc(c.generado_en_utc)),
    )
    return {"hours": hours, "latest": latest}


def load_selection(sel: Selection) -> dict:
    return load_artifact(
        sel.fila.archivo_resultado,
        expected_valid=as_utc(sel.fila.hora_valida_utc),
        expected_version=sel.corrida.version_modelo,
        expected_sha=sel.corrida.huella_pesos_sha256,
    )


# ---------------------------------------------------------------------------
# Conversiones, avisos e índice NWS
# ---------------------------------------------------------------------------
def convertir_variables(values: np.ndarray) -> dict:
    t_k, rh, u, v = (float(x) for x in (values[T], values[RH], values[U], values[V]))
    speed = math.hypot(u, v)
    direction = (math.degrees(math.atan2(-u, -v)) + 360) % 360
    return {
        "temperatureC": round(t_k - 273.15, 3),
        "humidityPct": round(rh, 3),
        "windKmh": round(speed * 3.6, 3),
        "uMps": round(u, 3),
        "vMps": round(v, 3),
        "windDirectionDegrees": round(direction, 1),
        "windMps": round(speed, 3),
    }


def wind_chill_c(t_c: float, v_ms: float) -> float | None:
    """Fórmula NWS (unidades imperiales). Solo si T <= 10 °C y viento > 1.34 m/s."""
    if not (t_c <= 10 and v_ms > 1.34):
        return None
    t_f = t_c * 9 / 5 + 32
    v_mph = v_ms * 2.23694
    w_f = 35.74 + 0.6215 * t_f - 35.75 * v_mph**0.16 + 0.4275 * t_f * v_mph**0.16
    return round((w_f - 32) * 5 / 9, 1)


def generar_avisos(cond: dict, niveles_confirmados: bool = True) -> tuple[list[dict], float | None]:
    avisos = []
    if cond["temperatureC"] < settings.temperature_below_zero_threshold_c:
        avisos.append(
            {
                "code": "BELOW_ZERO",
                "label": "Temperatura del aire bajo cero",
                "note": "Temperatura del aire a 2 m; no es una medición de helada en superficie.",
            }
        )
    if cond["windMps"] >= settings.wind_very_strong_threshold_m_s:
        avisos.append(
            {
                "code": "WIND_VERY_STRONG",
                "label": "Viento muy fuerte (etiqueta informativa ARGON)",
                "note": "Viento medio a 10 m inspirado en rangos Beaufort; no es ráfaga ni límite de seguridad.",
            }
        )
    elif cond["windMps"] >= settings.wind_strong_threshold_m_s:
        avisos.append(
            {
                "code": "WIND_STRONG",
                "label": "Viento fuerte (etiqueta informativa ARGON)",
                "note": "Viento medio a 10 m inspirado en rangos Beaufort; no es ráfaga ni límite de seguridad.",
            }
        )
    index = wind_chill_c(cond["temperatureC"], cond["windMps"]) if niveles_confirmados else None
    return avisos, index


# ---------------------------------------------------------------------------
# Metadatos y muestreo por etapa
# ---------------------------------------------------------------------------
def _is_demo_version(version: str | None) -> bool:
    return (version or "").startswith("mock") or not load_geometry().is_official


def _source(version: str | None) -> str:
    base = "GFS (NOAA) vía Open-Meteo → modelo ARGON de downscaling a 3 km"
    if (version or "").startswith("mock"):
        base += " · MOTOR SIMULADO de desarrollo, no es el modelo de Kaggle"
    if not load_geometry().is_official:
        base += " · geometría sintética (falta static.npz)"
    return base


def _metadata(valid_at: datetime, sel: Selection | None = None) -> dict:
    c = sel.corrida if sel else None
    version = c.version_modelo if c else None
    return {
        "isDemo": _is_demo_version(version),
        "source": _source(version),
        "issuedAt": iso(c.gfs_emitido_en_utc) if c else None,
        "generatedAt": iso(c.generado_en_utc) if c else None,
        "modelVersion": version,
        "validAt": iso(valid_at),
        "samplingPolicy": settings.sampling_policy,
        "spatialReference": "geographic-grid" if load_geometry().is_official else "synthetic-grid",
        "issuedAgeHours": sel.age_hours if sel else None,
        "warnings": sel.warnings if sel else [],
    }


def _sample_stage(
    db: Session,
    itinerary_id: str,
    stage: dict,
    estimated: datetime,
    cache: dict,
    strict: bool,
) -> dict:
    valid_at = sample_hour(estimated)
    base = {
        "isDemo": True,
        "itineraryId": itinerary_id,
        "stageId": stage["id"],
        "estimatedAt": iso(estimated),
        "syntheticCell": stage["syntheticCell"],
        "cell": stage["cell"],
        "condition": None,
        "alerts": [],
        "windChillIndexC": None,
    }

    def missing(reason: str, sel: Selection | None = None) -> dict:
        md = _metadata(valid_at, sel)
        return {**base, "isDemo": md["isDemo"], "dataState": "missing", "reason": reason, "metadata": md}

    if stage["cell"] is None:
        if strict:
            raise ArgonError("POINT_OUTSIDE_COVERAGE")
        return missing("Sin pronóstico para este punto: fuera de la grilla del modelo; no se extrapola.")

    key = valid_at.isoformat()
    if key not in cache:
        sel = seleccionar_pronostico(db, valid_at)
        cache[key] = (sel, load_selection(sel) if sel else None)
    sel, grid = cache[key]
    if sel is None:
        if strict:
            raise ArgonError("FORECAST_HOUR_MISSING")
        return missing("No hay pronóstico para esta hora válida dentro de la vigencia.")

    r, c = stage["cell"]["row"], stage["cell"]["column"]
    if not grid["mask"][r, c]:
        return missing("Pronóstico parcial: la celda de esta etapa no tiene datos; no se interpola.", sel)
    cond = convertir_variables(grid["argon"][r, c])
    alerts, chill = generar_avisos(cond)
    md = _metadata(valid_at, sel)
    return {
        **base,
        "isDemo": md["isDemo"],
        "dataState": "available",
        "reason": None,
        "condition": cond,
        "alerts": alerts,
        "windChillIndexC": chill,
        "metadata": md,
    }


def _validated_datetime(date: str | None, time: str | None, field: str = "departure") -> datetime:
    dt = local_to_utc(date, time)
    if dt is None:
        raise ArgonError(
            "VALIDATION",
            "Fecha u hora inválida. Usa la hora de Perú (YYYY-MM-DD y HH:mm).",
            {field: "Indica una fecha y hora válidas en Perú."},
        )
    return dt


# ---------------------------------------------------------------------------
# Operaciones públicas OP02–OP06
# ---------------------------------------------------------------------------
def local_weather(db: Session, req: dict) -> dict:
    estimated = _validated_datetime(req.get("date"), req.get("time"))
    itin = get_itinerary(db, req.get("itineraryId", ""))
    stage = next((s for s in itin["stages"] if s["id"] == req.get("stageId")), None)
    if stage is None:
        raise ArgonError("ROUTE_NOT_FOUND", "La etapa no existe en el itinerario.")
    if itin["coverage"] == "outside" and stage["cell"] is None:
        raise ArgonError("POINT_OUTSIDE_COVERAGE")
    return _sample_stage(db, itin["id"], stage, estimated, {}, strict=True)


def _finite(x) -> bool:
    return isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x)


def _minutes(hhmm: str) -> int | None:
    try:
        h, m = (int(x) for x in hhmm.split(":"))
        return h * 60 + m if 0 <= h < 24 and 0 <= m < 60 else None
    except Exception:
        return None


def _validate_evaluation(request: dict, catalog: dict[str, dict], status: dict) -> dict[str, str]:
    errors: dict[str, str] = {}
    alts = request.get("alternatives") or []
    if not alts:
        errors["alternatives"] = "Agrega al menos una alternativa."
    seen, ids = set(), [a.get("id") for a in alts]
    vf = status["validFrom"] and datetime.fromisoformat(status["validFrom"].replace("Z", "+00:00"))
    vt = status["validTo"] and datetime.fromisoformat(status["validTo"].replace("Z", "+00:00"))
    for i, a in enumerate(alts):
        key = f"alternative.{i}"
        itin = catalog.get(str(a.get("itineraryId")))
        dep = local_to_utc(a.get("date"), a.get("time"))
        if not itin:
            errors[f"{key}.itineraryId"] = "Selecciona un itinerario del catálogo."
        if not dep:
            errors[f"{key}.departure"] = "Indica una fecha y hora válidas en Perú."
        if a.get("resources") not in DECLARATIONS or a.get("access") not in DECLARATIONS:
            errors[f"{key}.declaration"] = "Revisa las declaraciones de recursos y acceso."
        if itin and dep:
            if itin["coverage"] == "outside":
                errors[f"{key}.coverage"] = "Itinerario fuera de cobertura; no se extrapolan datos."
            finish = dep + timedelta(minutes=itin["durationMinutes"])
            if not vf or not vt or sample_hour(dep) < vf or sample_hour(finish) > vt:
                errors[f"{key}.horizon"] = (
                    "La salida y el recorrido completo deben estar dentro del horizonte del pronóstico disponible."
                )
        fp = f"{a.get('itineraryId')}|{dep}"
        if fp in seen:
            errors[f"{key}.duplicate"] = "Alternativa duplicada: cambia itinerario, fecha u hora."
        seen.add(fp)
        if not a.get("id") or ids.count(a.get("id")) > 1:
            errors[f"{key}.id"] = "Cada alternativa debe tener un identificador distinto."
    prefs = request.get("preferences") or {}
    t_min, w_max = prefs.get("minTemperatureC"), prefs.get("maxWindKmh")
    if t_min is not None and (not _finite(t_min) or not -100 <= t_min <= 60):
        errors["minTemperature"] = "Indica una temperatura entre −100 y 60 °C, o deja el campo vacío."
    if w_max is not None and (not _finite(w_max) or not 0 <= w_max <= 500):
        errors["maxWind"] = "Indica un viento entre 0 y 500 km/h, o deja el campo vacío."
    rest = request.get("restrictions") or {}
    md = rest.get("maxDurationMinutes")
    if md is not None and (not _finite(md) or md <= 0):
        errors["maxDuration"] = "La duración máxima debe ser mayor que cero."
    ah = rest.get("allowedHours")
    if ah and (
        _minutes(ah.get("start", "")) is None
        or _minutes(ah.get("end", "")) is None
        or _minutes(ah["start"]) >= _minutes(ah["end"])
    ):
        errors["allowedHours"] = "Completa una ventana de inicio a fin dentro del mismo día."
    return errors


def _evaluate_alternative(
    db: Session,
    alt: dict,
    itin: dict,
    prefs: dict,
    rest: dict,
    cache: dict,
) -> dict:
    dep = local_to_utc(alt["date"], alt["time"])
    assert dep is not None
    finish = dep + timedelta(minutes=itin["durationMinutes"])
    t_min, w_max = prefs.get("minTemperatureC"), prefs.get("maxWindKmh")
    configured = t_min is not None or w_max is not None
    stages = []
    for st in itin["stages"]:
        s = _sample_stage(db, itin["id"], st, dep + timedelta(minutes=st["elapsedMinutes"]), cache, strict=False)
        c, reasons = s["condition"], []
        if c and t_min is not None and c["temperatureC"] < t_min:
            reasons.append("Temperatura inferior a la preferencia.")
        if c and w_max is not None and c["windKmh"] > w_max:
            reasons.append("Viento superior a la preferencia.")
        pref = (
            "not_configured"
            if not configured
            else "unavailable"
            if not c
            else "outside"
            if reasons
            else "meets"
        )
        stages.append(
            {
                **s,
                "name": st["name"],
                "elapsedMinutes": st["elapsedMinutes"],
                "preference": pref,
                "preferenceReasons": reasons,
            }
        )

    valid = [s["condition"] for s in stages if s["condition"]]
    missing = len(stages) - len(valid)
    data_state = "complete" if missing == 0 else "partial" if valid else "unavailable"
    reasons: list[str] = []
    if rest.get("maxDurationMinutes") is not None and itin["durationMinutes"] > rest["maxDurationMinutes"]:
        reasons.append("El recorrido supera la duración máxima declarada.")
    if alt["resources"] == "unavailable":
        reasons.append("Recursos declarados no disponibles.")
    if alt["access"] == "unavailable":
        reasons.append("Acceso declarado no disponible por el operador; no es un cierre oficial.")
    ah = rest.get("allowedHours")
    if ah:
        (d0, t0), (d1, t1) = to_local_parts(dep), to_local_parts(finish)
        if d0 != d1 or _minutes(t0) < _minutes(ah["start"]) or _minutes(t1) > _minutes(ah["end"]):
            reasons.append("El recorrido no cabe en la ventana horaria declarada.")
    incompatible = bool(reasons)
    if alt["resources"] == "unknown":
        reasons.append("Disponibilidad de recursos desconocida.")
    if alt["access"] == "unknown":
        reasons.append("Estado de acceso desconocido.")
    summary_pref = (
        "not_configured"
        if not configured
        else "unavailable"
        if not valid
        else "outside"
        if any(s["preference"] == "outside" for s in stages)
        else "unavailable"
        if missing
        else "meets"
    )
    return {
        "id": alt["id"],
        "itineraryId": itin["id"],
        "itineraryName": itin["name"],
        "departureAt": iso(dep),
        "finishAt": iso(finish),
        "durationMinutes": itin["durationMinutes"],
        "dataState": data_state,
        "stages": stages,
        "summary": {
            "minTemperatureC": min(v["temperatureC"] for v in valid) if valid else None,
            "maxWindKmh": max(v["windKmh"] for v in valid) if valid else None,
            "meanHumidityPct": sum(v["humidityPct"] for v in valid) / len(valid) if valid else None,
            "totalStages": len(stages),
            "evaluatedStages": len(valid),
            "missingStages": missing,
            "preference": summary_pref,
            "meetingStages": sum(s["preference"] == "meets" for s in stages),
            "alertCount": sum(len(s["alerts"]) for s in stages),
        },
        "operational": {
            "state": "incompatible"
            if incompatible
            else "unknown"
            if "unknown" in (alt["resources"], alt["access"])
            else "compatible",
            "reasons": reasons
            or ["Cumple las restricciones declaradas; no equivale a una autorización oficial."],
        },
    }


def evaluate(db: Session, request: dict) -> dict:
    status = service_status(db)
    if status["state"] != "available":
        raise ArgonError("NO_CURRENT_FORECAST")
    catalog = {i["id"]: i for i in list_itineraries(db)}
    errors = _validate_evaluation(request, catalog, status)
    if errors:
        raise ArgonError("VALIDATION", "Revisa la configuración antes de evaluar.", errors)
    prefs, rest, cache = request.get("preferences") or {}, request.get("restrictions") or {}, {}
    alts = [
        _evaluate_alternative(db, a, catalog[str(a["itineraryId"])], prefs, rest, cache)
        for a in request["alternatives"]
    ]
    first = sample_hour(datetime.fromisoformat(alts[0]["departureAt"].replace("Z", "+00:00")))
    sel = cache.get(first.isoformat(), (None, None))[0]
    md = _metadata(first, sel)
    return {
        "isDemo": md["isDemo"],
        "id": f"eval-{uuid.uuid4().hex[:12]}",
        "request": request,
        "alternatives": alts,
        "metadata": md,
    }


def _convert_grid(a: np.ndarray, variable: str) -> np.ndarray:
    if variable == "temperature":
        return a[..., 1] - 273.15
    if variable == "humidity":
        return a[..., 0]
    if variable == "u":
        return a[..., 2]
    if variable == "v":
        return a[..., 3]
    return np.hypot(a[..., 2], a[..., 3]) * 3.6


def _matrix(m: np.ndarray) -> list:
    return [[None if not np.isfinite(x) else round(float(x), 3) for x in row] for row in m]


def grids(db: Session, req: dict) -> dict:
    variable = req.get("variable")
    if variable not in VARIABLE_INFO:
        raise ArgonError(
            "VALIDATION",
            "Variable meteorológica no disponible.",
            {"variable": "Usa temperature, humidity, u, v o wind."},
        )
    valid_at = sample_hour(_validated_datetime(req.get("date"), req.get("time"), "time"))
    sel = seleccionar_pronostico(db, valid_at)
    if sel is None:
        raise ArgonError("FORECAST_HOUR_MISSING")
    g, info = load_selection(sel), VARIABLE_INFO[variable]
    argon = _convert_grid(g["argon"], variable)
    argon = np.where(g["mask"], argon, np.nan)
    return {
        "isDemo": _is_demo_version(sel.corrida.version_modelo),
        "variable": variable,
        "unit": info["unit"],
        "metadata": _metadata(valid_at, sel),
        "scale": {"min": info["min"], "max": info["max"]},
        "grids": [
            {
                "kind": "gfs",
                "rows": 17,
                "columns": 13,
                "resolutionKm": 27,
                "rowZero": "north",
                "columnZero": "west",
                "values": _matrix(_convert_grid(g["gfs"], variable)),
                "coordinates": {
                    "latitudes": [round(float(x), 4) for x in g["gfs_lats"]],
                    "longitudes": [round(float(x), 4) for x in g["gfs_lons"]],
                    "crs": "EPSG:4326",
                },
            },
            {
                "kind": "argon",
                "rows": 70,
                "columns": 35,
                "resolutionKm": 3,
                "rowZero": "south",
                "columnZero": "west",
                "values": _matrix(argon),
                "coordinates": {
                    "latitudes": [round(float(x), 4) for x in g["wrf_lats"]],
                    "longitudes": [round(float(x), 4) for x in g["wrf_lons"]],
                    "crs": "EPSG:4326",
                },
            },
        ],
    }


def service_status(db: Session) -> dict:
    av = availability(db)
    hours, latest = av["hours"], av["latest"]
    version = latest.version_modelo if latest else None
    today = to_local_parts(datetime.now(UTC))[0]
    suggested = today
    if hours:
        first_local, last_local = to_local_parts(hours[0])[0], to_local_parts(hours[-1])[0]
        suggested = today if first_local <= today <= last_local else first_local
    age = None
    if latest:
        age = round(
            (datetime.now(UTC) - as_utc(latest.gfs_emitido_en_utc)).total_seconds() / 3600,
            2,
        )
    return {
        "state": "available" if hours else "unavailable",
        "isDemo": _is_demo_version(version),
        "source": _source(version) if latest else None,
        "issuedAt": iso(latest.gfs_emitido_en_utc) if latest else None,
        "generatedAt": iso(latest.generado_en_utc) if latest else None,
        "modelVersion": version,
        "validFrom": iso(hours[0]) if hours else None,
        "validTo": iso(hours[-1]) if hours else None,
        "timeZone": "America/Lima",
        "suggestedDate": suggested,
        "availableTimes": [iso(h) for h in hours],
        "samplingPolicy": settings.sampling_policy,
        "geographicCoverage": "verified" if load_geometry().is_official else "unverified",
        "issuedAgeHours": age,
        "warnings": (
            ["OLD_CYCLE: se usa una emisión GFS anterior (más de 6 horas)."]
            if age is not None and age > settings.forecast_warning_age_hours
            else []
        ),
    }


def model_information(db: Session) -> dict:
    av = availability(db)
    latest = av["latest"]
    engine = get_engine()
    version = latest.version_modelo if latest else engine.version
    metrics = None
    if settings.model_metrics.exists():
        metrics = json.loads(settings.model_metrics.read_text(encoding="utf-8"))
    demo = _is_demo_version(version)
    return {
        "isDemo": demo,
        "modelVersion": version,
        "weightsSha256": latest.huella_pesos_sha256 if latest else engine.weights_sha256,
        "metrics": metrics,
        "officialNotices": "not_consulted",
        "explanation": (
            "ARGON recibe el pronóstico GFS de ~27 km (17×13 celdas, horas t−2, t−1 y t) desde "
            "Open-Meteo y lo transforma con una red neuronal en mapas de ~3 km (70×35 celdas) de "
            "temperatura, humedad y viento, usando el relieve. "
            + (
                "Ahora corre un motor SIMULADO de desarrollo, no el modelo de Kaggle."
                if (version or "").startswith("mock")
                else "Usa los mismos pesos del envío final a Kaggle."
            )
            + " Mayor resolución no garantiza mayor exactitud."
        ),
    }
