"""Dependencias FastAPI de sesión, autenticación JWT y control de acceso por roles."""
from __future__ import annotations

from collections.abc import Callable

from fastapi import Depends, Security
from fastapi.security import APIKeyHeader, HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from ..core.errors import ArgonError
from ..core.security import decode_access_token, verify_admin_token
from ..db.models import Usuario
from ..db.session import get_db
from ..repositories.user_repository import UserRepository

bearer_scheme = HTTPBearer(auto_error=False, description="Token JWT obtenido en POST /api/auth/login")
admin_token_header = APIKeyHeader(
    name="X-Admin-Token",
    auto_error=False,
    description="Token de servicio para automatización CI/cron (opcional si usas JWT admin).",
)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Security(bearer_scheme),
    db: Session = Depends(get_db),
) -> Usuario:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise ArgonError("UNAUTHORIZED", "Autenticación requerida. Envía un Bearer token válido.")
    payload = decode_access_token(credentials.credentials)
    try:
        user_id = int(payload["sub"])
    except (TypeError, ValueError) as exc:
        raise ArgonError("UNAUTHORIZED") from exc
    user = UserRepository(db).get_by_id(user_id)
    if user is None:
        raise ArgonError("UNAUTHORIZED", "La cuenta asociada al token ya no existe.")
    if not user.is_active:
        raise ArgonError("FORBIDDEN", "La cuenta se encuentra deshabilitada.")
    return user


def require_roles(*roles: str) -> Callable[..., Usuario]:
    def dependency(user: Usuario = Depends(get_current_user)) -> Usuario:
        if user.role not in roles:
            raise ArgonError(
                "FORBIDDEN",
                f"Esta acción requiere rol {', '.join(roles)}.",
            )
        return user

    return dependency


def require_admin_or_token(
    credentials: HTTPAuthorizationCredentials | None = Security(bearer_scheme),
    x_admin_token: str | None = Security(admin_token_header),
    db: Session = Depends(get_db),
) -> Usuario | str:
    if x_admin_token is not None:
        if verify_admin_token(x_admin_token):
            return "service-admin-token"
        raise ArgonError("UNAUTHORIZED", "Token de administración inválido.")
    if credentials is not None:
        user = get_current_user(credentials=credentials, db=db)
        if user.role != "admin":
            raise ArgonError("FORBIDDEN", "Se requiere rol admin para ejecutar corridas.")
        return user
    raise ArgonError("UNAUTHORIZED", "Se requiere JWT con rol admin o cabecera X-Admin-Token válida.")
