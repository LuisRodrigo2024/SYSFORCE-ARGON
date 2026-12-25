"""Endpoints de autenticación JWT y perfil del usuario."""
from __future__ import annotations

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from ...db.models import Usuario
from ...db.session import get_db
from ...schemas.auth import LoginRequest, RegisterRequest, TokenResponse, UserOut
from ...schemas.common import ErrorResponse
from ...services import auth_service
from ..deps import get_current_user

router = APIRouter(prefix="/api/auth", tags=["Autenticación"])


@router.post(
    "/login",
    response_model=TokenResponse,
    responses={401: {"model": ErrorResponse}, 403: {"model": ErrorResponse}},
    summary="Iniciar sesión y obtener token JWT",
)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    return auth_service.authenticate_user(db, payload)


@router.post(
    "/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    responses={409: {"model": ErrorResponse}, 422: {"model": ErrorResponse}},
    summary="Registrar una nueva cuenta con rol operador",
)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> TokenResponse:
    return auth_service.register_operator(db, payload)


@router.get(
    "/me",
    response_model=UserOut,
    responses={401: {"model": ErrorResponse}},
    summary="Obtener perfil del usuario autenticado",
)
def me(current_user: Usuario = Depends(get_current_user)) -> UserOut:
    return auth_service.to_user_out(current_user)
