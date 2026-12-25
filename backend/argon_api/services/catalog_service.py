"""Servicio del catálogo de itinerarios (OP01 y gestión administrativa)."""
from __future__ import annotations

from sqlalchemy.orm import Session

from ..core.errors import ArgonError
from ..db.models import RutaCatalogo
from ..db.seed import ILUSTRACION
from ..repositories.catalog_repository import CatalogRepository
from ..schemas.catalog import ItineraryCreateRequest
from .geometry import load_geometry, nearest_cell


def serialize_stage(ruta_key: str, p) -> dict:
    lat, lon = float(p.latitud), float(p.longitud)
    cell = nearest_cell(lat, lon)
    return {
        "id": p.codigo or f"{ruta_key}-{p.orden}",
        "name": p.nombre or f"Punto {p.orden}",
        "elapsedMinutes": int(p.minutos_desde_salida),
        "coordinates": {"latitude": lat, "longitude": lon},
        "elevationMeters": None if p.elevacion_metros is None else float(p.elevacion_metros),
        "syntheticCell": {"row": cell.row, "column": cell.column} if cell else None,
        "cell": None
        if cell is None
        else {
            "row": cell.row,
            "column": cell.column,
            "latitude": round(cell.latitude, 5),
            "longitude": round(cell.longitude, 5),
            "distanceKm": cell.distance_km,
            "elevationMeters": round(cell.elevation_m),
        },
    }


def serialize_itinerary(r: RutaCatalogo) -> dict:
    key = r.codigo or str(r.id)
    stages = [serialize_stage(key, p) for p in r.puntos]
    outside = any(s["cell"] is None for s in stages)
    official = load_geometry().is_official
    return {
        "id": key,
        "name": r.nombre,
        "description": r.descripcion or "",
        "durationMinutes": int(r.duracion_minutos),
        "kind": r.tipo,
        "coverage": "outside" if outside else ("verified" if official and r.verificada else "pending"),
        "source": r.fuente,
        "isDemo": False,
        "stages": stages,
        "illustration": ILUSTRACION.get(r.tipo, "ridge"),
        "routeVerified": bool(r.verificada),
    }


def list_itineraries(db: Session) -> list[dict]:
    routes = CatalogRepository(db).list_routes()
    return [serialize_itinerary(r) for r in routes if len(r.puntos) >= 2]


def get_itinerary(db: Session, itinerary_id: str) -> dict:
    route = CatalogRepository(db).get_by_code_or_id(itinerary_id)
    if route is None:
        raise ArgonError("ROUTE_NOT_FOUND", "El itinerario no existe en el catálogo.")
    if len(route.puntos) < 2:
        raise ArgonError("ROUTE_INCOMPLETE")
    return serialize_itinerary(route)


def create_itinerary(db: Session, payload: ItineraryCreateRequest) -> dict:
    repo = CatalogRepository(db)
    if repo.get_by_code_or_id(payload.id) is not None:
        raise ArgonError("ROUTE_ALREADY_EXISTS")
    elapsed = [stage.elapsedMinutes for stage in payload.stages]
    if elapsed != sorted(elapsed) or elapsed[-1] > payload.durationMinutes:
        raise ArgonError(
            "VALIDATION",
            "Los tiempos de etapa deben ser crecientes y caber dentro de la duración del itinerario.",
            {"stages": "Revisa el orden cronológico de elapsedMinutes respecto a durationMinutes."},
        )
    route = repo.create_route(
        codigo=payload.id,
        nombre=payload.name,
        descripcion=payload.description,
        tipo=payload.kind,
        duracion_minutos=payload.durationMinutes,
        fuente=payload.source,
        verificada=payload.verified,
        puntos=[s.model_dump() for s in payload.stages],
    )
    return serialize_itinerary(route)


def update_itinerary_verification(db: Session, itinerary_id: str, verified: bool) -> dict:
    repo = CatalogRepository(db)
    route = repo.get_by_code_or_id(itinerary_id)
    if route is None:
        raise ArgonError("ROUTE_NOT_FOUND", "El itinerario no existe en el catálogo.")
    return serialize_itinerary(repo.update_verification(route, verified))
