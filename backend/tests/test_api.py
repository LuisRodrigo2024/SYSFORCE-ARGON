"""Pruebas de operaciones OP01–OP06, validaciones y reglas meteorológicas."""
from __future__ import annotations

from datetime import UTC, datetime, timedelta, timezone

import numpy as np
import pytest
from conftest import fake_gfs

LIMA = timezone(timedelta(hours=-5))


def tomorrow() -> str:
    return (datetime.now(LIMA) + timedelta(days=1)).strftime("%Y-%m-%d")


def evaluation(client, headers, **over):
    it = client.get("/api/itinerarios").json()
    body = {
        "alternatives": [
            {
                "id": "a",
                "itineraryId": it[1]["id"],
                "date": tomorrow(),
                "time": "05:00",
                "resources": "unknown",
                "access": "unknown",
            },
            {
                "id": "b",
                "itineraryId": it[1]["id"],
                "date": tomorrow(),
                "time": "09:00",
                "resources": "confirmed",
                "access": "confirmed",
            },
        ],
        "preferences": {"minTemperatureC": None, "maxWindKmh": None},
        "restrictions": {"maxDurationMinutes": None, "allowedHours": None},
        "operatorNotes": "",
    }
    body.update(over)
    return client.post("/api/evaluaciones", json=body, headers=headers)


# --- OP01 & Salud -----------------------------------------------------------
def test_health_and_catalog_have_routes_with_cells(client):
    health = client.get("/api/salud")
    assert health.status_code == 200
    assert health.json()["ok"] is True

    it = client.get("/api/itinerarios").json()
    assert len(it) >= 2
    for r in it:
        assert r["durationMinutes"] == r["stages"][-1]["elapsedMinutes"]
        assert [s["elapsedMinutes"] for s in r["stages"]] == sorted(
            s["elapsedMinutes"] for s in r["stages"]
        )
        for s in r["stages"]:
            assert s["coordinates"] and s["cell"]["distanceKm"] <= 2.2
    not_found = client.get("/api/itinerarios/999")
    assert not_found.status_code == 404
    assert not_found.json()["code"] == "ROUTE_NOT_FOUND"


# --- OP05 --------------------------------------------------------------------
def test_availability(client):
    st = client.get("/api/disponibilidad").json()
    assert st["state"] == "available" and st["timeZone"] == "America/Lima"
    assert st["availableTimes"][0] == st["validFrom"] and st["validFrom"].endswith("Z")
    assert st["samplingPolicy"] == "previous-full-hour"


# --- OP02 --------------------------------------------------------------------
def test_local_weather_uses_previous_full_hour(client):
    it = client.get("/api/itinerarios").json()[0]
    r = client.post(
        "/api/clima-puntual",
        json={
            "itineraryId": it["id"],
            "stageId": it["stages"][1]["id"],
            "date": tomorrow(),
            "time": "06:15",
        },
    ).json()
    assert r["estimatedAt"].endswith("11:15:00.000Z") and r["metadata"]["validAt"].endswith("11:00:00.000Z")
    c = r["condition"]
    assert abs(c["windKmh"] - np.hypot(c["uMps"], c["vMps"]) * 3.6) < 0.01
    assert -60 < c["temperatureC"] < 40 and 0 <= c["humidityPct"] <= 100


def test_local_weather_errors(client):
    it = client.get("/api/itinerarios").json()[0]
    bad_time = client.post(
        "/api/clima-puntual",
        json={
            "itineraryId": it["id"],
            "stageId": it["stages"][0]["id"],
            "date": "2026-02-30",
            "time": "25:00",
        },
    )
    assert bad_time.status_code == 422 and bad_time.json()["category"] == "validation"
    far = client.post(
        "/api/clima-puntual",
        json={
            "itineraryId": it["id"],
            "stageId": it["stages"][0]["id"],
            "date": "2030-01-01",
            "time": "06:00",
        },
    )
    assert far.json()["code"] == "FORECAST_HOUR_MISSING" and far.json()["category"] == "horizon"
    no_stage = client.post(
        "/api/clima-puntual",
        json={
            "itineraryId": it["id"],
            "stageId": "x",
            "date": tomorrow(),
            "time": "06:00",
        },
    )
    assert no_stage.status_code == 404
    assert no_stage.json()["code"] == "ROUTE_NOT_FOUND"


# --- OP03 --------------------------------------------------------------------
def test_evaluation_structure_and_consistency(client, operator_headers):
    resp = evaluation(client, operator_headers)
    assert resp.status_code == 200
    r = resp.json()
    assert [a["id"] for a in r["alternatives"]] == ["a", "b"]
    assert r["request"]["alternatives"][0]["id"] == "a"
    a = r["alternatives"][0]
    s = a["summary"]
    assert s["totalStages"] == s["evaluatedStages"] + s["missingStages"]
    assert s["preference"] == "not_configured" and s["meetingStages"] == 0
    temps = [st["condition"]["temperatureC"] for st in a["stages"]]
    assert s["minTemperatureC"] == min(temps)

    dep = datetime.fromisoformat(a["departureAt"].replace("Z", "+00:00"))
    for st in a["stages"]:
        assert st["estimatedAt"] == (dep + timedelta(minutes=st["elapsedMinutes"])).strftime(
            "%Y-%m-%dT%H:%M:%S.000Z"
        )

    st = a["stages"][2]
    local = datetime.fromisoformat(st["estimatedAt"].replace("Z", "+00:00")).astimezone(LIMA)
    one = client.post(
        "/api/clima-puntual",
        json={
            "itineraryId": a["itineraryId"],
            "stageId": st["stageId"],
            "date": local.strftime("%Y-%m-%d"),
            "time": local.strftime("%H:%M"),
        },
    ).json()
    assert one["condition"] == st["condition"]
    assert a["operational"]["state"] == "unknown"
    assert r["alternatives"][1]["operational"]["state"] == "compatible"


def test_preferences_and_restrictions(client, operator_headers):
    r = evaluation(
        client,
        operator_headers,
        preferences={"minTemperatureC": 50, "maxWindKmh": None},
        restrictions={"maxDurationMinutes": 60, "allowedHours": None},
    ).json()
    a = r["alternatives"][0]
    assert a["summary"]["preference"] == "outside"
    assert all(s["preference"] == "outside" for s in a["stages"])
    assert a["operational"]["state"] == "incompatible"
    r2 = evaluation(client, operator_headers, preferences={"minTemperatureC": -90, "maxWindKmh": 400}).json()
    assert r2["alternatives"][0]["summary"]["preference"] == "meets"


def test_evaluation_validation_errors(client, operator_headers):
    it = client.get("/api/itinerarios").json()
    dup = {
        "id": "a",
        "itineraryId": it[0]["id"],
        "date": tomorrow(),
        "time": "05:00",
        "resources": "maybe",
        "access": "unknown",
    }
    r = client.post(
        "/api/evaluaciones",
        json={
            "alternatives": [dup, {**dup, "resources": "unknown"}],
            "preferences": {"minTemperatureC": 999},
        },
        headers=operator_headers,
    )
    body = r.json()
    assert r.status_code == 422 and body["code"] == "VALIDATION"
    for key in ("alternative.0.declaration", "alternative.1.duplicate", "alternative.0.id", "minTemperature"):
        assert key in body["fieldErrors"]
    far = evaluation(
        client,
        operator_headers,
        alternatives=[
            {
                "id": "x",
                "itineraryId": it[0]["id"],
                "date": "2030-01-01",
                "time": "05:00",
                "resources": "unknown",
                "access": "unknown",
            }
        ],
    ).json()
    assert "alternative.0.horizon" in far["fieldErrors"]


# --- OP04 --------------------------------------------------------------------
def test_grids_shapes_and_point_consistency(client, operator_headers):
    it = client.get("/api/itinerarios").json()[0]
    st = it["stages"][1]
    resp = client.get(
        "/api/grillas",
        params={"variable": "temperature", "date": tomorrow(), "time": "06:00"},
        headers=operator_headers,
    )
    assert resp.status_code == 200
    g = resp.json()
    gfs, argon = g["grids"]
    assert (gfs["rows"], gfs["columns"], gfs["rowZero"]) == (17, 13, "north")
    assert (argon["rows"], argon["columns"], argon["rowZero"]) == (70, 35, "south")
    assert len(argon["values"]) == 70 and len(argon["values"][0]) == 35
    one = client.post(
        "/api/clima-puntual",
        json={"itineraryId": it["id"], "stageId": st["id"], "date": tomorrow(), "time": "06:00"},
    ).json()
    cell = argon["values"][st["cell"]["row"]][st["cell"]["column"]]
    assert abs(cell - one["condition"]["temperatureC"]) < 0.01
    bad = client.get(
        "/api/grillas",
        params={"variable": "lluvia", "date": tomorrow(), "time": "06:00"},
        headers=operator_headers,
    )
    assert bad.status_code == 422 and bad.json()["code"] == "VALIDATION"


# --- OP06 --------------------------------------------------------------------
def test_model_information(client):
    m = client.get("/api/modelo").json()
    assert m["modelVersion"] == "mock-rules-v1" and m["isDemo"] is True and len(m["weightsSha256"]) == 64


# --- Reglas meteorológicas y selección ---------------------------------------
def test_wind_chill_and_alerts():
    from argon_api.services.forecast_service import generar_avisos, wind_chill_c

    assert wind_chill_c(15, 5) is None and wind_chill_c(0, 1) is None
    assert wind_chill_c(-10, 10) == pytest.approx(-20.4, abs=0.5)
    avisos, _ = generar_avisos({"temperatureC": -1, "windMps": 15})
    assert {a["code"] for a in avisos} == {"BELOW_ZERO", "WIND_VERY_STRONG"}
    avisos, _ = generar_avisos({"temperatureC": 0.0, "windMps": 11})
    assert {a["code"] for a in avisos} == {"WIND_STRONG"}


def test_selection_prefers_complete_and_rejects_old(client):
    from argon_api.core.errors import ArgonError
    from argon_api.db.session import SessionLocal
    from argon_api.services import pipeline_service
    from argon_api.services.forecast_service import seleccionar_pronostico

    start = datetime.now(UTC).replace(minute=0, second=0, microsecond=0) - timedelta(hours=2)
    pipeline_service.gfs_issued_time = lambda now=None: (start + timedelta(hours=1), "test")
    pipeline_service.run_forecast(fetch=lambda h: fake_gfs(24, start=start, nan_at=10))
    vt = start + timedelta(hours=10)
    with SessionLocal() as db:
        sel = seleccionar_pronostico(db, vt)
        assert sel is not None and sel.fila.estado == "completo"
        sel_other = seleccionar_pronostico(db, vt + timedelta(hours=1))
        assert sel_other is not None and sel_other.corrida.id == max(sel.corrida.id, sel_other.corrida.id)
        with pytest.raises(ArgonError) as exc:
            seleccionar_pronostico(db, vt, now=datetime.now(UTC) + timedelta(hours=30))
        assert exc.value.code == "NO_CURRENT_FORECAST"


def test_windows_skip_hours_without_context():
    from argon_api.services.pipeline_service import windows_by_timestamp

    X, t = fake_gfs(6)
    t = np.delete(t, 3)
    X = np.delete(X, 3, axis=0)
    W, valid, _ = windows_by_timestamp(X, t)
    assert W.shape[1:] == (3, 17, 13, 4)
    assert len(valid) == 1
