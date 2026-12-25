"""Endpoints de salud, disponibilidad meteorológica (OP05) y metadatos del modelo (OP06)."""
from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ...db.session import get_db
from ...schemas.common import ErrorResponse, HealthResponse
from ...schemas.weather import ModelInformationOut, ServiceStatusOut
from ...services import forecast_service

router = APIRouter(prefix="/api", tags=["Sistema & Disponibilidad"])


@router.get("/salud", response_model=HealthResponse, summary="Estado de salud de la API")
def salud(db: Session = Depends(get_db)) -> dict:
    st = forecast_service.service_status(db)
    return {
        "ok": True,
        "estado": st["state"],
        "emisionGfs": st["issuedAt"],
        "versionModelo": st["modelVersion"],
        "isDemo": bool(st["isDemo"]),
    }


@router.get(
    "/disponibilidad",
    response_model=ServiceStatusOut,
    summary="OP05 · Disponibilidad, horizonte y ciclo GFS vigente",
)
def disponibilidad(db: Session = Depends(get_db)) -> dict:
    return forecast_service.service_status(db)


@router.get(
    "/modelo",
    response_model=ModelInformationOut,
    responses={503: {"model": ErrorResponse}},
    summary="OP06 · Versión, huella SHA-256 y métricas del modelo",
)
def modelo(db: Session = Depends(get_db)) -> dict:
    return forecast_service.model_information(db)
