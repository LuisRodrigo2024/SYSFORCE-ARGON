"""Pruebas de las operaciones OP01–OP06 y de las reglas (criterios INT de la guía del frontend)."""
from datetime import datetime, timedelta, timezone

import numpy as np
import pytest

from conftest import fake_gfs

LIMA = timezone(timedelta(hours=-5))


def tomorrow() -> str:
    return (datetime.now(LIMA) + timedelta(days=1)).strftime("%Y-%m-%d")


def evaluation(client, **over):
    it = client.get("/api/itinerarios").json()
    body = {
        "alternatives": [
            {"id": "a", "itineraryId": it[1]["id"], "date": tomorrow(), "time": "05:00",
             "resources": "unknown", "access": "unknown"},
            {"id": "b", "itineraryId": it[1]["id"], "date": tomorrow(), "time": "09:00",
             "resources": "confirmed", "access": "confirmed"},
        ],
        "preferences": {"minTemperatureC": None, "maxWindKmh": None},
        "restrictions": {"maxDurationMinutes": None, "allowedHours": None},
        "operatorNotes": "",
    }
    body.update(over)
    return client.post("/api/evaluaciones", json=body)


# --- OP01 --------------------------------------------------------------------
def test_catalog_has_routes_with_cells(client):
    it = client.get("/api/itinerarios").json()
    assert len(it) >= 2
    for r in it:
        assert r["durationMinutes"] == r["stages"][-1]["elapsedMinutes"]
        assert [s["elapsedMinutes"] for s in r["stages"]] == sorted(s["elapsedMinutes"] for s in r["stages"])
        for s in r["stages"]:
            assert s["coordinates"] and s["cell"]["distanceKm"] <= 2.2
    assert client.get("/api/itinerarios/999").json()["code"] == "ROUTE_NOT_FOUND"


# --- OP05 --------------------------------------------------------------------
def test_availability(client):
    st = client.get("/api/disponibilidad").json()
    assert st["state"] == "available" and st["timeZone"] == "America/Lima"
    assert st["availableTimes"][0] == st["validFrom"] and st["validFrom"].endswith("Z")
    assert st["samplingPolicy"] == "previous-full-hour"


# --- OP02 --------------------------------------------------------------------
def test_local_weather_uses_previous_full_hour(client):
    it = client.get("/api/itinerarios").json()[0]
    r = client.post("/api/clima-puntual", json={"itineraryId": it["id"], "stageId": it["stages"][1]["id"],
                                                "date": tomorrow(), "time": "06:15"}).json()
    assert r["estimatedAt"].endswith("11:15:00.000Z") and r["metadata"]["validAt"].endswith("11:00:00.000Z")
    c = r["condition"]
    assert abs(c["windKmh"] - np.hypot(c["uMps"], c["vMps"]) * 3.6) < 0.01     # INT05
    assert -60 < c["temperatureC"] < 40 and 0 <= c["humidityPct"] <= 100


def test_local_weather_errors(client):
    it = client.get("/api/itinerarios").json()[0]
    bad_time = client.post("/api/clima-puntual", json={"itineraryId": it["id"], "stageId": it["stages"][0]["id"],
                                                       "date": "2026-02-30", "time": "25:00"})
    assert bad_time.status_code == 422 and bad_time.json()["category"] == "validation"
    far = client.post("/api/clima-puntual", json={"itineraryId": it["id"], "stageId": it["stages"][0]["id"],
                                                  "date": "2030-01-01", "time": "06:00"})
    assert far.json()["code"] == "FORECAST_HOUR_MISSING" and far.json()["category"] == "horizon"
    no_stage = client.post("/api/clima-puntual", json={"itineraryId": it["id"], "stageId": "x",
                                                       "date": tomorrow(), "time": "06:00"})
    assert no_stage.json()["code"] == "ROUTE_NOT_FOUND"


# --- OP03 --------------------------------------------------------------------
def test_evaluation_structure_and_consistency(client):
    r = evaluation(client).json()
    assert [a["id"] for a in r["alternatives"]] == ["a", "b"] and r["request"]["alternatives"][0]["id"] == "a"
    a = r["alternatives"][0]
    s = a["summary"]
    assert s["totalStages"] == s["evaluatedStages"] + s["missingStages"]            # INT07
    assert s["preference"] == "not_configured" and s["meetingStages"] == 0
    temps = [st["condition"]["temperatureC"] for st in a["stages"]]
    assert s["minTemperatureC"] == min(temps)
    # INT04: hora de paso = salida + minutos acumulados, una sola vez
    dep = datetime.fromisoformat(a["departureAt"].replace("Z", "+00:00"))
    for st in a["stages"]:
        assert st["estimatedAt"] == (dep + timedelta(minutes=st["elapsedMinutes"])).strftime("%Y-%m-%dT%H:%M:%S.000Z")
    # INT02: OP02 y OP03 dan el mismo valor para la misma etapa y hora
    st = a["stages"][2]
    local = datetime.fromisoformat(st["estimatedAt"].replace("Z", "+00:00")).astimezone(LIMA)
    one = client.post("/api/clima-puntual", json={"itineraryId": a["itineraryId"], "stageId": st["stageId"],
                                                  "date": local.strftime("%Y-%m-%d"),
                                                  "time": local.strftime("%H:%M")}).json()
    assert one["condition"] == st["condition"]
    # restricciones: A desconocida, B compatible
    assert a["operational"]["state"] == "unknown"
    assert r["alternatives"][1]["operational"]["state"] == "compatible"


def test_preferences_and_restrictions(client):
    r = evaluation(client, preferences={"minTemperatureC": 50, "maxWindKmh": None},
                   restrictions={"maxDurationMinutes": 60, "allowedHours": None}).json()
    a = r["alternatives"][0]
    assert a["summary"]["preference"] == "outside"
    assert all(s["preference"] == "outside" for s in a["stages"])
    assert a["operational"]["state"] == "incompatible"                              # INT09
    r2 = evaluation(client, preferences={"minTemperatureC": -90, "maxWindKmh": 400}).json()
    assert r2["alternatives"][0]["summary"]["preference"] == "meets"


def test_evaluation_validation_errors(client):
    it = client.get("/api/itinerarios").json()
    dup = {"id": "a", "itineraryId": it[0]["id"], "date": tomorrow(), "time": "05:00",
           "resources": "maybe", "access": "unknown"}
    r = client.post("/api/evaluaciones", json={"alternatives": [dup, {**dup, "resources": "unknown"}],
                                               "preferences": {"minTemperatureC": 999}})
    body = r.json()
    assert r.status_code == 422 and body["code"] == "VALIDATION"
    for key in ("alternative.0.declaration", "alternative.1.duplicate", "alternative.0.id", "minTemperature"):
        assert key in body["fieldErrors"]
    far = evaluation(client, alternatives=[{"id": "x", "itineraryId": it[0]["id"], "date": "2030-01-01",
                                            "time": "05:00", "resources": "unknown", "access": "unknown"}]).json()
    assert "alternative.0.horizon" in far["fieldErrors"]


# --- OP04 --------------------------------------------------------------------
def test_grids_shapes_and_point_consistency(client):
    it = client.get("/api/itinerarios").json()[0]
    st = it["stages"][1]
    g = client.get("/api/grillas", params={"variable": "temperature", "date": tomorrow(), "time": "06:00"}).json()
    gfs, argon = g["grids"]
    assert (gfs["rows"], gfs["columns"], gfs["rowZero"]) == (17, 13, "north")
    assert (argon["rows"], argon["columns"], argon["rowZero"]) == (70, 35, "south")
    assert len(argon["values"]) == 70 and len(argon["values"][0]) == 35
    one = client.post("/api/clima-puntual", json={"itineraryId": it["id"], "stageId": st["id"],
                                                  "date": tomorrow(), "time": "06:00"}).json()
    cell = argon["values"][st["cell"]["row"]][st["cell"]["column"]]
    assert abs(cell - one["condition"]["temperatureC"]) < 0.01                       # INT03
    bad = client.get("/api/grillas", params={"variable": "lluvia", "date": tomorrow(), "time": "06:00"})
    assert bad.json()["code"] == "VALIDATION"


# --- OP06 y administración ---------------------------------------------------
def test_model_information(client):
    m = client.get("/api/modelo").json()
    assert m["modelVersion"] == "mock-rules-v1" and m["isDemo"] is True and len(m["weightsSha256"]) == 64


def test_admin_requires_token(client):
    assert client.post("/api/admin/corridas").json()["code"] == "UNAUTHORIZED"


# --- Reglas del diseño de Joel ----------------------------------------------
def test_wind_chill_and_alerts():
    from argon_api.forecast import generar_avisos, wind_chill_c
    assert wind_chill_c(15, 5) is None and wind_chill_c(0, 1) is None           # fuera de los límites NWS
    assert wind_chill_c(-10, 10) == pytest.approx(-20.4, abs=0.5)               # tabla NWS ≈ −20 °C
    avisos, _ = generar_avisos({"temperatureC": -1, "windMps": 15})
    assert {a["code"] for a in avisos} == {"BELOW_ZERO", "WIND_VERY_STRONG"}
    avisos, _ = generar_avisos({"temperatureC": 0.0, "windMps": 11})
    assert {a["code"] for a in avisos} == {"WIND_STRONG"}                       # 0 °C no es < 0


def test_selection_prefers_complete_and_rejects_old(client):
    from argon_api import pipeline
    from argon_api.forecast import seleccionar_pronostico
    from argon_api.errors import ArgonError
    start = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0) - timedelta(hours=2)
    # Una corrida más nueva pero PARCIAL en la hora 10: debe preferirse la completa anterior.
    pipeline.gfs_issued_time = lambda now=None: (start + timedelta(hours=1), "test")
    pipeline.run_forecast(fetch=lambda h: fake_gfs(24, start=start, nan_at=10))
    vt = start + timedelta(hours=10)
    sel = seleccionar_pronostico(vt)
    assert sel.fila.estado == "completo"
    sel_other = seleccionar_pronostico(vt + timedelta(hours=1))
    assert sel_other.corrida.id == max(sel.corrida.id, sel_other.corrida.id)     # la más reciente si ambas completas
    # Con "ahora" 13 h después de la emisión ya no hay pronóstico vigente.
    with pytest.raises(ArgonError) as exc:
        seleccionar_pronostico(vt, now=datetime.now(timezone.utc) + timedelta(hours=30))
    assert exc.value.code == "NO_CURRENT_FORECAST"


def test_windows_skip_hours_without_context():
    from argon_api.pipeline import windows_by_timestamp
    X, t = fake_gfs(6)
    t = np.delete(t, 3); X = np.delete(X, 3, axis=0)          # hueco en la hora 3
    W, valid, _ = windows_by_timestamp(X, t)
    assert W.shape[1:] == (3, 17, 13, 4)
    assert len(valid) == 1                                     # solo la hora 2 tiene t-2 y t-1 reales
