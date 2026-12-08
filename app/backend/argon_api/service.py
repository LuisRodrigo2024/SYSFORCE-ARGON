"""Operaciones OP01–OP06 con los mismos campos que app/frontend/src/types/domain.ts.

Las respuestas agregan campos opcionales (alerts, windChillIndexC, cell, warnings…)
que no rompen los tipos del frontend; el adaptador puede usarlos o ignorarlos.
"""
from __future__ import annotations

import json
import math
import uuid
from datetime import datetime, timedelta, timezone

import numpy as np

from .catalog_seed import ILUSTRACION
from .config import settings
from .db import RutaCatalogo, SessionLocal, as_utc
from .engines import get_engine
from .errors import ArgonError
from .forecast import (
    availability, convertir_variables, generar_avisos, iso, load_selection, local_to_utc,
    sample_hour, seleccionar_pronostico, to_local_parts,
)
from .geometry import load_geometry, nearest_cell

DECLARATIONS = {"confirmed", "unavailable", "unknown"}
VARIABLE_INFO = {   # mismas escalas visuales que app/frontend/src/config/weather.ts
    "temperature": {"unit": "°C", "min": -8, "max": 22},
    "humidity": {"unit": "%", "min": 20, "max": 100},
    "u": {"unit": "m/s", "min": -5, "max": 8},
    "v": {"unit": "m/s", "min": -5, "max": 8},
    "wind": {"unit": "km/h", "min": 0, "max": 35},
}


def _is_demo_version(version: str | None) -> bool:
    return (version or "").startswith("mock") or not load_geometry().is_official


def _source(version: str | None) -> str:
    base = "GFS (NOAA) vía Open-Meteo → modelo ARGON de downscaling a 3 km"
    if (version or "").startswith("mock"):
        base += " · MOTOR SIMULADO de desarrollo, no es el modelo de Kaggle"
    if not load_geometry().is_official:
        base += " · geometría sintética (falta static.npz)"
    return base


# ---------------------------------------------------------------------------
# OP01 · Catálogo
# ---------------------------------------------------------------------------
def _stage(ruta_key: str, p) -> dict:
    lat, lon = float(p.latitud), float(p.longitud)
    cell = nearest_cell(lat, lon)
    return {
        "id": p.codigo or f"{ruta_key}-{p.orden}",
        "name": p.nombre or f"Punto {p.orden}",
        "elapsedMinutes": int(p.minutos_desde_salida),
        "coordinates": {"latitude": lat, "longitude": lon},
        "elevationMeters": None if p.elevacion_metros is None else float(p.elevacion_metros),
        "syntheticCell": {"row": cell.row, "column": cell.column} if cell else None,
        "cell": None if cell is None else {
            "row": cell.row, "column": cell.column, "latitude": round(cell.latitude, 5),
            "longitude": round(cell.longitude, 5), "distanceKm": cell.distance_km,
            "elevationMeters": round(cell.elevation_m)},
    }


def _itinerary(r: RutaCatalogo) -> dict:
    key = r.codigo or str(r.id)
    stages = [_stage(key, p) for p in r.puntos]
    outside = any(s["cell"] is None for s in stages)
    official = load_geometry().is_official
    return {
        "id": key, "name": r.nombre, "description": r.descripcion or "",
        "durationMinutes": int(r.duracion_minutos),
        "kind": r.tipo,
        # verified solo si el dominio es oficial Y la ruta fue revisada; si no, pending.
        "coverage": "outside" if outside else ("verified" if official and r.verificada else "pending"),
        "source": r.fuente, "isDemo": False, "stages": stages,
        "illustration": ILUSTRACION.get(r.tipo, "ridge"),
        "routeVerified": bool(r.verificada),
    }


def list_itineraries() -> list[dict]:
    with SessionLocal() as s:
        rutas = s.query(RutaCatalogo).order_by(RutaCatalogo.nombre).all()
        return [_itinerary(r) for r in rutas if len(r.puntos) >= 2]


def get_itinerary(itinerary_id: str) -> dict:
    with SessionLocal() as s:
        r = s.query(RutaCatalogo).filter(RutaCatalogo.codigo == str(itinerary_id)).first()
        if r is None and str(itinerary_id).isdigit():
            r = s.get(RutaCatalogo, int(itinerary_id))
        if r is None:
            raise ArgonError("ROUTE_NOT_FOUND", "El itinerario no existe en el catálogo.")
        if len(r.puntos) < 2:
            raise ArgonError("ROUTE_INCOMPLETE")
        return _itinerary(r)


# ---------------------------------------------------------------------------
# Consulta de una etapa a una hora (base de OP02 y OP03)
# ---------------------------------------------------------------------------
def _metadata(valid_at: datetime, sel=None) -> dict:
    c = sel.corrida if sel else None
    version = c.version_modelo if c else None
    return {
        "isDemo": _is_demo_version(version), "source": _source(version),
        "issuedAt": iso(c.gfs_emitido_en_utc) if c else None,
        "generatedAt": iso(c.generado_en_utc) if c else None,
        "modelVersion": version, "validAt": iso(valid_at),
        "samplingPolicy": settings.sampling_policy,
        "spatialReference": "geographic-grid" if load_geometry().is_official else "synthetic-grid",
        "issuedAgeHours": sel.age_hours if sel else None,
        "warnings": sel.warnings if sel else [],
    }


def _sample_stage(itinerary_id: str, stage: dict, estimated: datetime, cache: dict, strict: bool) -> dict:
    """strict=True (OP02): la falta de hora o cobertura es un error.
    strict=False (OP03): la etapa se conserva con condition=None y su motivo."""
    valid_at = sample_hour(estimated)
    base = {"isDemo": True, "itineraryId": itinerary_id, "stageId": stage["id"],
            "estimatedAt": iso(estimated), "syntheticCell": stage["syntheticCell"],
            "cell": stage["cell"], "condition": None, "alerts": [], "windChillIndexC": None}

    def missing(reason, sel=None):
        md = _metadata(valid_at, sel)
        return {**base, "isDemo": md["isDemo"], "dataState": "missing", "reason": reason, "metadata": md}

    if stage["cell"] is None:
        if strict:
            raise ArgonError("POINT_OUTSIDE_COVERAGE")
        return missing("Sin pronóstico para este punto: fuera de la grilla del modelo; no se extrapola.")

    key = valid_at.isoformat()
    if key not in cache:
        sel = seleccionar_pronostico(valid_at)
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
    return {**base, "isDemo": md["isDemo"], "dataState": "available", "reason": None,
            "condition": cond, "alerts": alerts, "windChillIndexC": chill, "metadata": md}


def _validated_datetime(date: str, time: str, field: str = "departure") -> datetime:
    dt = local_to_utc(date, time)
    if dt is None:
        raise ArgonError("VALIDATION", "Fecha u hora inválida. Usa la hora de Perú (YYYY-MM-DD y HH:mm).",
                         {field: "Indica una fecha y hora válidas en Perú."})
    return dt


# ---------------------------------------------------------------------------
# OP02 · Consulta puntual
# ---------------------------------------------------------------------------
def local_weather(req: dict) -> dict:
    estimated = _validated_datetime(req.get("date"), req.get("time"))
    itin = get_itinerary(req.get("itineraryId", ""))
    stage = next((s for s in itin["stages"] if s["id"] == req.get("stageId")), None)
    if stage is None:
        raise ArgonError("ROUTE_NOT_FOUND", "La etapa no existe en el itinerario.")
    if itin["coverage"] == "outside" and stage["cell"] is None:
        raise ArgonError("POINT_OUTSIDE_COVERAGE")
    return _sample_stage(itin["id"], stage, estimated, {}, strict=True)


# ---------------------------------------------------------------------------
# OP03 · Evaluación de alternativas
# ---------------------------------------------------------------------------
def _finite(x) -> bool:
    return isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x)


def _minutes(hhmm: str) -> int | None:
    try:
        h, m = (int(x) for x in hhmm.split(":"))
        return h * 60 + m if 0 <= h < 24 and 0 <= m < 60 else None
    except Exception:
        return None


def _validate(request: dict, catalog: dict[str, dict], status: dict) -> dict[str, str]:
    """Mismas reglas y claves que app/frontend/src/features/planning/validation.ts."""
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
                errors[f"{key}.horizon"] = ("La salida y el recorrido completo deben estar dentro del "
                                            "horizonte del pronóstico disponible.")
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
    if ah and (_minutes(ah.get("start", "")) is None or _minutes(ah.get("end", "")) is None
               or _minutes(ah["start"]) >= _minutes(ah["end"])):
        errors["allowedHours"] = "Completa una ventana de inicio a fin dentro del mismo día."
    return errors


def _evaluate_alternative(alt: dict, itin: dict, prefs: dict, rest: dict, cache: dict) -> dict:
    dep = local_to_utc(alt["date"], alt["time"])
    finish = dep + timedelta(minutes=itin["durationMinutes"])
    t_min, w_max = prefs.get("minTemperatureC"), prefs.get("maxWindKmh")
    configured = t_min is not None or w_max is not None
    stages = []
    for st in itin["stages"]:
        s = _sample_stage(itin["id"], st, dep + timedelta(minutes=st["elapsedMinutes"]), cache, strict=False)
        c, reasons = s["condition"], []
        if c and t_min is not None and c["temperatureC"] < t_min:
            reasons.append("Temperatura inferior a la preferencia.")
        if c and w_max is not None and c["windKmh"] > w_max:
            reasons.append("Viento superior a la preferencia.")
        pref = ("not_configured" if not configured else "unavailable" if not c
                else "outside" if reasons else "meets")
        stages.append({**s, "name": st["name"], "elapsedMinutes": st["elapsedMinutes"],
                       "preference": pref, "preferenceReasons": reasons})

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
    summary_pref = ("not_configured" if not configured else "unavailable" if not valid
                    else "outside" if any(s["preference"] == "outside" for s in stages)
                    else "unavailable" if missing else "meets")
    return {
        "id": alt["id"], "itineraryId": itin["id"], "itineraryName": itin["name"],
        "departureAt": iso(dep), "finishAt": iso(finish), "durationMinutes": itin["durationMinutes"],
        "dataState": data_state, "stages": stages,
        "summary": {
            "minTemperatureC": min(v["temperatureC"] for v in valid) if valid else None,
            "maxWindKmh": max(v["windKmh"] for v in valid) if valid else None,
            "meanHumidityPct": sum(v["humidityPct"] for v in valid) / len(valid) if valid else None,
            "totalStages": len(stages), "evaluatedStages": len(valid), "missingStages": missing,
            "preference": summary_pref,
            "meetingStages": sum(s["preference"] == "meets" for s in stages),
            "alertCount": sum(len(s["alerts"]) for s in stages),
        },
        "operational": {
            "state": "incompatible" if incompatible else
                     "unknown" if "unknown" in (alt["resources"], alt["access"]) else "compatible",
            "reasons": reasons or ["Cumple las restricciones declaradas; no equivale a una autorización oficial."],
        },
    }


def evaluate(request: dict) -> dict:
    status = service_status()
    if status["state"] != "available":
        raise ArgonError("NO_CURRENT_FORECAST")
    catalog = {i["id"]: i for i in list_itineraries()}
    errors = _validate(request, catalog, status)
    if errors:
        raise ArgonError("VALIDATION", "Revisa la configuración antes de evaluar.", errors)
    prefs, rest, cache = request.get("preferences") or {}, request.get("restrictions") or {}, {}
    alts = [_evaluate_alternative(a, catalog[str(a["itineraryId"])], prefs, rest, cache)
            for a in request["alternatives"]]
    first = sample_hour(datetime.fromisoformat(alts[0]["departureAt"].replace("Z", "+00:00")))
    sel = cache.get(first.isoformat(), (None, None))[0]
    md = _metadata(first, sel)
    return {"isDemo": md["isDemo"], "id": f"eval-{uuid.uuid4().hex[:12]}", "request": request,
            "alternatives": alts, "metadata": md}


# ---------------------------------------------------------------------------
# OP04 · Grillas GFS y ARGON
# ---------------------------------------------------------------------------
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


def grids(req: dict) -> dict:
    variable = req.get("variable")
    if variable not in VARIABLE_INFO:
        raise ArgonError("VALIDATION", "Variable meteorológica no disponible.",
                         {"variable": "Usa temperature, humidity, u, v o wind."})
    valid_at = sample_hour(_validated_datetime(req.get("date"), req.get("time"), "time"))
    sel = seleccionar_pronostico(valid_at)
    if sel is None:
        raise ArgonError("FORECAST_HOUR_MISSING")
    g, geo, info = load_selection(sel), load_geometry(), VARIABLE_INFO[variable]
    argon = _convert_grid(g["argon"], variable)
    argon = np.where(g["mask"], argon, np.nan)
    return {
        "isDemo": _is_demo_version(sel.corrida.version_modelo), "variable": variable,
        "unit": info["unit"], "metadata": _metadata(valid_at, sel),
        "scale": {"min": info["min"], "max": info["max"]},
        "grids": [
            {"kind": "gfs", "rows": 17, "columns": 13, "resolutionKm": 27, "rowZero": "north",
             "columnZero": "west", "values": _matrix(_convert_grid(g["gfs"], variable)),
             "coordinates": {"latitudes": [round(float(x), 4) for x in g["gfs_lats"]],
                             "longitudes": [round(float(x), 4) for x in g["gfs_lons"]], "crs": "EPSG:4326"}},
            {"kind": "argon", "rows": 70, "columns": 35, "resolutionKm": 3, "rowZero": "south",
             "columnZero": "west", "values": _matrix(argon),
             "coordinates": {"latitudes": [round(float(x), 4) for x in g["wrf_lats"]],
                             "longitudes": [round(float(x), 4) for x in g["wrf_lons"]], "crs": "EPSG:4326"}},
        ],
    }


# ---------------------------------------------------------------------------
# OP05 · Disponibilidad
# ---------------------------------------------------------------------------
def service_status() -> dict:
    av = availability()
    hours, latest = av["hours"], av["latest"]
    version = latest.version_modelo if latest else None
    today = to_local_parts(datetime.now(timezone.utc))[0]
    suggested = today
    if hours:
        first_local, last_local = to_local_parts(hours[0])[0], to_local_parts(hours[-1])[0]
        suggested = today if first_local <= today <= last_local else first_local
    age = None
    if latest:
        age = round((datetime.now(timezone.utc) - as_utc(latest.gfs_emitido_en_utc)).total_seconds() / 3600, 2)
    return {
        "state": "available" if hours else "unavailable",
        "isDemo": _is_demo_version(version), "source": _source(version) if latest else None,
        "issuedAt": iso(latest.gfs_emitido_en_utc) if latest else None,
        "generatedAt": iso(latest.generado_en_utc) if latest else None,
        "modelVersion": version,
        "validFrom": iso(hours[0]) if hours else None, "validTo": iso(hours[-1]) if hours else None,
        "timeZone": "America/Lima", "suggestedDate": suggested,
        "availableTimes": [iso(h) for h in hours],
        "samplingPolicy": settings.sampling_policy,
        "geographicCoverage": "verified" if load_geometry().is_official else "unverified",
        "issuedAgeHours": age,
        "warnings": (["OLD_CYCLE: se usa una emisión GFS anterior (más de 6 horas)."]
                     if age is not None and age > settings.forecast_warning_age_hours else []),
    }


# ---------------------------------------------------------------------------
# OP06 · Información del modelo
# ---------------------------------------------------------------------------
def model_information() -> dict:
    av = availability()
    latest = av["latest"]
    engine = get_engine()
    version = latest.version_modelo if latest else engine.version
    metrics = None
    if settings.model_metrics.exists():
        metrics = json.loads(settings.model_metrics.read_text(encoding="utf-8"))
    demo = _is_demo_version(version)
    return {
        "isDemo": demo, "modelVersion": version,
        "weightsSha256": latest.huella_pesos_sha256 if latest else engine.weights_sha256,
        "metrics": metrics, "officialNotices": "not_consulted",
        "explanation": (
            "ARGON recibe el pronóstico GFS de ~27 km (17×13 celdas, horas t−2, t−1 y t) desde "
            "Open-Meteo y lo transforma con una red neuronal en mapas de ~3 km (70×35 celdas) de "
            "temperatura, humedad y viento, usando el relieve. "
            + ("Ahora corre un motor SIMULADO de desarrollo, no el modelo de Kaggle."
               if version.startswith("mock") else
               "Usa los mismos pesos del envío final a Kaggle.")
            + " Mayor resolución no garantiza mayor exactitud."),
    }
