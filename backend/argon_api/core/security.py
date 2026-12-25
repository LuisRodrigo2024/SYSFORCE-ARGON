"""Utilidades de seguridad: hashing bcrypt, tokens JWT y validación de token administrativo."""
from __future__ import annotations

import hmac
from datetime import UTC, datetime, timedelta
from typing import Any

import bcrypt
import jwt

from .config import settings
from .errors import ArgonError

VALID_ROLES = {"admin", "operator"}


def hash_password(plain_password: str) -> str:
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(plain_password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain_password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), password_hash.encode("utf-8"))
    except ValueError:
        return False


def create_access_token(
    *,
    subject: str,
    email: str,
    full_name: str,
    role: str,
    expires_minutes: int | None = None,
) -> tuple[str, int]:
    ttl = expires_minutes or settings.access_token_expire_minutes
    now = datetime.now(UTC)
    exp = now + timedelta(minutes=ttl)
    payload: dict[str, Any] = {
        "sub": subject,
        "email": email,
        "name": full_name,
        "role": role,
        "iat": int(now.timestamp()),
        "exp": int(exp.timestamp()),
    }
    token = jwt.encode(payload, settings.effective_jwt_secret, algorithm=settings.jwt_algorithm)
    return token, ttl * 60


def decode_access_token(token: str) -> dict[str, Any]:
    try:
        payload = jwt.decode(
            token,
            settings.effective_jwt_secret,
            algorithms=[settings.jwt_algorithm],
            options={"require": ["sub", "role", "exp"]},
        )
    except jwt.PyJWTError as exc:
        raise ArgonError("UNAUTHORIZED", "Sesión expirada o token JWT inválido.") from exc
    if payload.get("role") not in VALID_ROLES:
        raise ArgonError("UNAUTHORIZED", "El token no contiene un rol válido.")
    return payload


def verify_admin_token(provided: str | None) -> bool:
    expected = settings.admin_token.strip()
    if not expected or not provided:
        return False
    return hmac.compare_digest(provided.strip(), expected)
