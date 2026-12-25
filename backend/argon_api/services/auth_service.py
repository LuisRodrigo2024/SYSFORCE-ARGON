"""Servicio de autenticación, registro de operadores y gestión de usuarios."""
from __future__ import annotations

from sqlalchemy.orm import Session

from ..core.errors import ArgonError
from ..core.security import create_access_token, hash_password, verify_password
from ..db.models import Usuario
from ..repositories.user_repository import UserRepository
from ..schemas.auth import LoginRequest, RegisterRequest, TokenResponse, UserOut


def to_user_out(user: Usuario) -> UserOut:
    return UserOut(
        id=int(user.id),
        email=user.email,
        fullName=user.full_name,
        role=user.role,
        isActive=bool(user.is_active),
        createdAt=user.created_at,
    )


def register_operator(db: Session, payload: RegisterRequest) -> TokenResponse:
    repo = UserRepository(db)
    if repo.get_by_email(payload.email) is not None:
        raise ArgonError("EMAIL_ALREADY_EXISTS")
    user = repo.create(
        email=payload.email,
        full_name=payload.fullName,
        password_hash=hash_password(payload.password),
        role="operator",
    )
    token, expires_in = create_access_token(
        subject=str(user.id),
        email=user.email,
        full_name=user.full_name,
        role=user.role,
    )
    return TokenResponse(accessToken=token, expiresIn=expires_in, user=to_user_out(user))


def authenticate_user(db: Session, payload: LoginRequest) -> TokenResponse:
    repo = UserRepository(db)
    user = repo.get_by_email(payload.email)
    if user is None or not verify_password(payload.password, user.password_hash):
        raise ArgonError("UNAUTHORIZED", "Correo o contraseña incorrectos.")
    if not user.is_active:
        raise ArgonError("FORBIDDEN", "La cuenta se encuentra deshabilitada.")
    token, expires_in = create_access_token(
        subject=str(user.id),
        email=user.email,
        full_name=user.full_name,
        role=user.role,
    )
    return TokenResponse(accessToken=token, expiresIn=expires_in, user=to_user_out(user))


def list_users(db: Session) -> list[UserOut]:
    return [to_user_out(u) for u in UserRepository(db).list_all()]
