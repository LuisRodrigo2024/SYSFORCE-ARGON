"""Endpoints meteorológicos y operacionales (OP02, OP03, OP04)."""
from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ...db.models import Usuario
from ...db.session import get_db
from ...schemas.common import ErrorResponse
from ...schemas.weather import (
    EvaluationRequest,
    EvaluationResponse,
    GridResponse,
    LocalWeatherRequest,
    LocalWeatherResponse,
)
from ...services import forecast_service
from ..deps import require_roles

router = APIRouter(prefix="/api", tags=["Meteorología & Evaluación"])


@router.post(
    "/clima-puntual",
    response_model=LocalWeatherResponse,
    responses={404: {"model": ErrorResponse}, 422: {"model": ErrorResponse}, 503: {"model": ErrorResponse}},
    summary="OP02 · Consulta puntual por etapa y hora de Perú",
)
def clima_puntual(req: LocalWeatherRequest, db: Session = Depends(get_db)) -> dict:
    return forecast_service.local_weather(db, req.model_dump())


@router.post(
    "/evaluaciones",
    response_model=EvaluationResponse,
    responses={
        401: {"model": ErrorResponse},
        403: {"model": ErrorResponse},
        422: {"model": ErrorResponse},
        503: {"model": ErrorResponse},
    },
    summary="OP03 · Evaluar alternativas etapa por etapa (requiere sesión operator/admin)",
)
def evaluaciones(
    req: EvaluationRequest,
    db: Session = Depends(get_db),
    _: Usuario = Depends(require_roles("operator", "admin")),
) -> dict:
    return forecast_service.evaluate(db, req.model_dump())


@router.get(
    "/grillas",
    response_model=GridResponse,
    responses={
        401: {"model": ErrorResponse},
        403: {"model": ErrorResponse},
        422: {"model": ErrorResponse},
        503: {"model": ErrorResponse},
    },
    summary="OP04 · Comparar grillas GFS (17×13) y ARGON (70×35) (requiere sesión operator/admin)",
)
def grillas(
    variable: str = Query(description="Variable meteorológica: temperature, humidity, u, v o wind"),
    date: str = Query(description="Fecha local de Perú (YYYY-MM-DD)"),
    time: str = Query(description="Hora local de Perú (HH:mm)"),
    db: Session = Depends(get_db),
    _: Usuario = Depends(require_roles("operator", "admin")),
) -> dict:
    return forecast_service.grids(db, {"variable": variable, "date": date, "time": time})
