"""API de ARGON (FastAPI).

    cd app/backend && uvicorn argon_api.main:app --reload
    Documentación interactiva: http://localhost:8000/docs
"""
from __future__ import annotations

import logging
import threading
from contextlib import asynccontextmanager
from typing import Any, Literal

from fastapi import FastAPI, Header, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from . import service
from .config import settings
from .db import init_db
from .errors import ArgonError
from .pipeline import run_forecast, start_auto_refresh

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
_stop = threading.Event()


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    if settings.auto_refresh:
        start_auto_refresh(_stop)
    yield
    _stop.set()


app = FastAPI(title="ARGON · API", version="1.0.0", lifespan=lifespan,
              description="Backend de ARGON: pronóstico GFS → modelo de downscaling a 3 km → "
                          "evaluación de itinerarios turísticos en la Cordillera Blanca.")
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins, allow_credentials=False,
                   allow_methods=["GET", "POST"], allow_headers=["*"])


@app.exception_handler(ArgonError)
async def _argon_error(_: Request, exc: ArgonError):
    return JSONResponse(exc.to_dict(), status_code=exc.status)


@app.exception_handler(RequestValidationError)
async def _validation_error(_: Request, exc: RequestValidationError):
    fields = {".".join(str(p) for p in e["loc"][1:]) or "body": e["msg"] for e in exc.errors()}
    return JSONResponse(ArgonError("VALIDATION", "La solicitud no tiene el formato esperado.",
                                   fields).to_dict(), status_code=422)


@app.exception_handler(Exception)
async def _unexpected(_: Request, exc: Exception):
    logging.getLogger("argon.api").exception("Error no controlado")
    return JSONResponse({"category": "unknown", "code": "INTERNAL",
                         "message": "No pudimos completar la consulta. Puedes volver a intentarlo.",
                         "retryable": True}, status_code=500)


# --- Modelos de entrada (mismos nombres que domain.ts) -----------------------
Declaration = Literal["confirmed", "unavailable", "unknown"]


class LocalWeatherRequest(BaseModel):
    itineraryId: str
    stageId: str
    date: str = Field(examples=["2026-12-08"])
    time: str = Field(examples=["06:15"])


class PlanningAlternative(BaseModel):
    id: str
    itineraryId: str
    date: str
    time: str
    resources: str = "unknown"
    access: str = "unknown"


class WeatherPreferences(BaseModel):
    minTemperatureC: float | None = None
    maxWindKmh: float | None = None


class AllowedHours(BaseModel):
    start: str
    end: str


class OperationalRestrictions(BaseModel):
    maxDurationMinutes: float | None = None
    allowedHours: AllowedHours | None = None


class EvaluationRequest(BaseModel):
    alternatives: list[PlanningAlternative]
    preferences: WeatherPreferences = WeatherPreferences()
    restrictions: OperationalRestrictions = OperationalRestrictions()
    operatorNotes: str = ""


# --- Endpoints ---------------------------------------------------------------
@app.get("/api/salud", tags=["sistema"])
def salud() -> dict[str, Any]:
    st = service.service_status()
    return {"ok": True, "estado": st["state"], "emisionGfs": st["issuedAt"],
            "versionModelo": st["modelVersion"], "isDemo": st["isDemo"]}


@app.get("/api/itinerarios", tags=["OP01"])
def itinerarios() -> list[dict]:
    """OP01 · Catálogo de itinerarios con etapas, coordenadas y celda asignada."""
    return service.list_itineraries()


@app.get("/api/itinerarios/{itinerary_id}", tags=["OP01"])
def itinerario(itinerary_id: str) -> dict:
    return service.get_itinerary(itinerary_id)


@app.post("/api/clima-puntual", tags=["OP02"])
def clima_puntual(req: LocalWeatherRequest) -> dict:
    """OP02 · Condición de una etapa a una fecha y hora de Perú (sin sumar minutos acumulados)."""
    return service.local_weather(req.model_dump())


@app.post("/api/evaluaciones", tags=["OP03"])
def evaluaciones(req: EvaluationRequest) -> dict:
    """OP03 · Evalúa una o más alternativas etapa por etapa. Sin ganador automático."""
    return service.evaluate(req.model_dump())


@app.get("/api/grillas", tags=["OP04"])
def grillas(variable: str, date: str, time: str) -> dict:
    """OP04 · Grillas GFS (17×13) y ARGON (70×35) de una variable y hora."""
    return service.grids({"variable": variable, "date": date, "time": time})


@app.get("/api/disponibilidad", tags=["OP05"])
def disponibilidad() -> dict:
    """OP05 · Horizonte, horas válidas, emisión GFS y estado del servicio."""
    return service.service_status()


@app.get("/api/modelo", tags=["OP06"])
def modelo() -> dict:
    """OP06 · Versión, huella de pesos y métricas del modelo."""
    return service.model_information()


@app.post("/api/admin/corridas", tags=["sistema"])
def nueva_corrida(x_admin_token: str | None = Header(default=None)) -> dict:
    """Descarga el GFS actual, corre el modelo y publica una corrida. Requiere ARGON_ADMIN_TOKEN."""
    if settings.admin_token and x_admin_token != settings.admin_token:
        raise ArgonError("UNAUTHORIZED")
    return run_forecast()
