"""Endpoints del catálogo de itinerarios (OP01) y administración de rutas."""
from __future__ import annotations

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from ...db.models import Usuario
from ...db.session import get_db
from ...schemas.catalog import ItineraryCreateRequest, ItineraryOut, ItineraryVerificationPatch
from ...schemas.common import ErrorResponse
from ...services import catalog_service
from ..deps import require_roles

router = APIRouter(prefix="/api/itinerarios", tags=["OP01 · Catálogo de Itinerarios"])


@router.get(
    "",
    response_model=list[ItineraryOut],
    summary="OP01 · Listar catálogo de itinerarios con etapas y celda de 3 km asignada",
)
def list_itineraries(db: Session = Depends(get_db)) -> list[dict]:
    return catalog_service.list_itineraries(db)


@router.get(
    "/{itinerary_id}",
    response_model=ItineraryOut,
    responses={404: {"model": ErrorResponse}, 422: {"model": ErrorResponse}},
    summary="OP01 · Obtener detalle de un itinerario por código o ID",
)
def get_itinerary(itinerary_id: str, db: Session = Depends(get_db)) -> dict:
    return catalog_service.get_itinerary(db, itinerary_id)


@router.post(
    "",
    response_model=ItineraryOut,
    status_code=status.HTTP_201_CREATED,
    responses={401: {"model": ErrorResponse}, 403: {"model": ErrorResponse}, 409: {"model": ErrorResponse}},
    summary="Crear un nuevo itinerario de referencia (solo admin)",
)
def create_itinerary(
    payload: ItineraryCreateRequest,
    db: Session = Depends(get_db),
    _: Usuario = Depends(require_roles("admin")),
) -> dict:
    return catalog_service.create_itinerary(db, payload)


@router.patch(
    "/{itinerary_id}/verificacion",
    response_model=ItineraryOut,
    responses={401: {"model": ErrorResponse}, 403: {"model": ErrorResponse}, 404: {"model": ErrorResponse}},
    summary="Actualizar estado de verificación de un itinerario (solo admin)",
)
def patch_verification(
    itinerary_id: str,
    payload: ItineraryVerificationPatch,
    db: Session = Depends(get_db),
    _: Usuario = Depends(require_roles("admin")),
) -> dict:
    return catalog_service.update_itinerary_verification(db, itinerary_id, payload.verified)
