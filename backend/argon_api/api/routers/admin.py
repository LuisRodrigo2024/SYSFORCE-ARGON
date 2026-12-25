"""Endpoints administrativos protegidos por rol admin o token de servicio."""
from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ...db.models import Usuario
from ...db.session import get_db
from ...schemas.admin import ForecastRunPublishResponse, ForecastRunSummaryOut
from ...schemas.auth import UserOut
from ...schemas.common import ErrorResponse
from ...services import auth_service, pipeline_service
from ..deps import require_admin_or_token, require_roles

router = APIRouter(prefix="/api/admin", tags=["Administración"])


@router.post(
    "/corridas",
    response_model=ForecastRunPublishResponse,
    responses={
        401: {"model": ErrorResponse},
        403: {"model": ErrorResponse},
        409: {"model": ErrorResponse},
        502: {"model": ErrorResponse},
    },
    summary="Ejecutar ingesta GFS + inferencia y publicar una corrida (admin JWT o X-Admin-Token)",
)
def nueva_corrida(
    db: Session = Depends(get_db),
    _: Usuario | str = Depends(require_admin_or_token),
) -> dict:
    return pipeline_service.run_forecast(db=db)


@router.get(
    "/corridas",
    response_model=list[ForecastRunSummaryOut],
    responses={401: {"model": ErrorResponse}, 403: {"model": ErrorResponse}},
    summary="Listar historial reciente de corridas publicadas (solo admin)",
)
def listar_corridas(
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    _: Usuario = Depends(require_roles("admin")),
) -> list[dict]:
    return pipeline_service.list_runs(db, limit=limit)


@router.get(
    "/usuarios",
    response_model=list[UserOut],
    responses={401: {"model": ErrorResponse}, 403: {"model": ErrorResponse}},
    summary="Listar cuentas registradas y sus roles (solo admin)",
)
def listar_usuarios(
    db: Session = Depends(get_db),
    _: Usuario = Depends(require_roles("admin")),
) -> list[UserOut]:
    return auth_service.list_users(db)
