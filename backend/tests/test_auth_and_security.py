"""Pruebas de autenticación JWT, bcrypt, RBAC por rol y seguridad administrativa."""
from __future__ import annotations

from datetime import UTC, datetime, timedelta

from conftest import fake_gfs


def test_password_hashing_and_jwt_roundtrip():
    from argon_api.core.security import (
        create_access_token,
        decode_access_token,
        hash_password,
        verify_password,
    )

    digest = hash_password("ClaveSegura#2026")
    assert digest != "ClaveSegura#2026"
    assert digest.startswith("$2")
    assert verify_password("ClaveSegura#2026", digest) is True
    assert verify_password("incorrecta", digest) is False

    token, expires = create_access_token(
        subject="42",
        email="test@argon.pe",
        full_name="Test User",
        role="operator",
    )
    assert expires > 0
    payload = decode_access_token(token)
    assert payload["sub"] == "42"
    assert payload["role"] == "operator"


def test_protected_endpoints_reject_anonymous_requests(client):
    assert client.get("/api/auth/me").status_code == 401
    assert client.post("/api/evaluaciones", json={"alternatives": []}).status_code == 401
    assert (
        client.get(
            "/api/grillas",
            params={"variable": "temperature", "date": "2026-12-25", "time": "09:00"},
        ).status_code
        == 401
    )
    assert client.post("/api/admin/corridas").status_code == 401
    assert client.get("/api/admin/corridas").status_code == 401
    assert client.get("/api/admin/usuarios").status_code == 401


def test_rbac_blocks_operator_from_admin_endpoints(client, operator_headers, admin_headers):
    me_op = client.get("/api/auth/me", headers=operator_headers)
    assert me_op.status_code == 200
    assert me_op.json()["role"] == "operator"

    assert client.get("/api/admin/usuarios", headers=operator_headers).status_code == 403
    assert client.get("/api/admin/corridas", headers=operator_headers).status_code == 403
    assert client.post("/api/admin/corridas", headers=operator_headers).status_code == 403

    users_resp = client.get("/api/admin/usuarios", headers=admin_headers)
    assert users_resp.status_code == 200
    assert len(users_resp.json()) >= 2
    assert all("password_hash" not in u and "passwordHash" not in u for u in users_resp.json())

    runs_resp = client.get("/api/admin/corridas", headers=admin_headers)
    assert runs_resp.status_code == 200
    assert len(runs_resp.json()) >= 1


def test_register_operator_prevents_duplicates_and_cannot_escalate_role(client):
    payload = {
        "email": "nuevo.guia@argon.pe",
        "fullName": "Nuevo Guía",
        "password": "PasswordSegura#2026",
    }
    reg = client.post("/api/auth/register", json=payload)
    assert reg.status_code == 201
    body = reg.json()
    assert body["user"]["role"] == "operator"
    assert body["accessToken"]

    dup = client.post("/api/auth/register", json=payload)
    assert dup.status_code == 409
    assert dup.json()["code"] == "EMAIL_ALREADY_EXISTS"

    bad_login = client.post(
        "/api/auth/login",
        json={"email": "nuevo.guia@argon.pe", "password": "wrong-password"},
    )
    assert bad_login.status_code == 401
    assert bad_login.json()["code"] == "UNAUTHORIZED"


def test_admin_token_authentication_and_empty_token_fail_closed(client, monkeypatch):
    from argon_api.core.config import settings
    from argon_api.services import pipeline_service

    # Token inválido siempre debe ser 401
    invalid = client.post("/api/admin/corridas", headers={"X-Admin-Token": "invalido"})
    assert invalid.status_code == 401
    assert invalid.json()["code"] == "UNAUTHORIZED"

    # Si ARGON_ADMIN_TOKEN está vacío, NO debe quedar abierto
    monkeypatch.setattr(settings, "admin_token", "")
    closed = client.post("/api/admin/corridas", headers={"X-Admin-Token": ""})
    assert closed.status_code == 401

    # Con token configurado y válido, ejecuta pipeline
    monkeypatch.setattr(settings, "admin_token", "secreto-test-token")
    pipeline_service.gfs_issued_time = lambda now=None: (
        datetime.now(UTC).replace(minute=0, second=0, microsecond=0) - timedelta(hours=2),
        "test",
    )
    monkeypatch.setattr(pipeline_service, "fetch_gfs", lambda hours: fake_gfs(24))
    ok = client.post("/api/admin/corridas", headers={"X-Admin-Token": "secreto-test-token"})
    assert ok.status_code == 200
    assert ok.json()["status"] == "publicado"


def test_admin_can_create_and_verify_itinerary(client, admin_headers, operator_headers):
    new_route = {
        "id": "laguna-churup",
        "name": "Laguna Churup",
        "description": "Ascenso corto desde Pitec hacia la laguna glacial Churup.",
        "kind": "Caminata de altura",
        "durationMinutes": 240,
        "source": "Registro verificado en test de integración",
        "verified": False,
        "stages": [
            {
                "id": "ch-start",
                "name": "Pitec",
                "elapsedMinutes": 0,
                "latitude": -9.497,
                "longitude": -77.456,
                "elevationMeters": 3850,
            },
            {
                "id": "ch-laguna",
                "name": "Laguna Churup",
                "elapsedMinutes": 240,
                "latitude": -9.479,
                "longitude": -77.429,
                "elevationMeters": 4450,
            },
        ],
    }
    forbidden = client.post("/api/itinerarios", json=new_route, headers=operator_headers)
    assert forbidden.status_code == 403

    created = client.post("/api/itinerarios", json=new_route, headers=admin_headers)
    assert created.status_code == 201
    assert created.json()["routeVerified"] is False

    verified = client.patch(
        "/api/itinerarios/laguna-churup/verificacion",
        json={"verified": True},
        headers=admin_headers,
    )
    assert verified.status_code == 200
    assert verified.json()["routeVerified"] is True

    dup = client.post("/api/itinerarios", json=new_route, headers=admin_headers)
    assert dup.status_code == 409
