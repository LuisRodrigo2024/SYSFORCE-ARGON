"""Punto de entrada FastAPI de ARGON.

    cd backend && uvicorn argon_api.main:app --reload
    OpenAPI / Swagger UI: http://localhost:8000/docs
"""
from __future__ import annotations

import logging
import threading
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from .api.routers import admin, auth, itineraries, system, weather
from .core.config import settings
from .core.errors import ArgonError
from .db.seed import init_db
from .services.pipeline_service import start_auto_refresh

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
_stop = threading.Event()


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    if settings.auto_refresh:
        start_auto_refresh(_stop)
    yield
    _stop.set()


def create_app() -> FastAPI:
    app = FastAPI(
        title="ARGON · API Meteorológica y Operacional",
        version="2.0.0",
        lifespan=lifespan,
        description=(
            "Backend en capas limpias para ARGON: ingesta GFS → downscaling neuronal a 3 km → "
            "evaluación de itinerarios turísticos en la Cordillera Blanca con autenticación JWT y RBAC."
        ),
        openapi_tags=[
            {"name": "Sistema & Disponibilidad", "description": "Salud del servicio, horizonte vigente (OP05) y metadatos del modelo (OP06)."},
            {"name": "Autenticación", "description": "Registro de operadores, login JWT y perfil de sesión."},
            {"name": "OP01 · Catálogo de Itinerarios", "description": "Itinerarios de referencia, etapas y asignación a celdas nativas de 3 km."},
            {"name": "Meteorología & Evaluación", "description": "Consulta puntual (OP02), evaluación comparativa (OP03) y grillas 27 km vs 3 km (OP04)."},
            {"name": "Administración", "description": "Publicación de corridas GFS/modelo y auditoría administrativa."},
        ],
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["*"],
    )

    @app.middleware("http")
    async def security_headers_middleware(request: Request, call_next):
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        return response

    @app.exception_handler(ArgonError)
    async def _argon_error(_: Request, exc: ArgonError):
        return JSONResponse(exc.to_dict(), status_code=exc.status)

    @app.exception_handler(RequestValidationError)
    async def _validation_error(_: Request, exc: RequestValidationError):
        fields = {".".join(str(p) for p in e["loc"][1:]) or "body": e["msg"] for e in exc.errors()}
        return JSONResponse(
            ArgonError("VALIDATION", "La solicitud no tiene el formato esperado.", fields).to_dict(),
            status_code=422,
        )

    @app.exception_handler(StarletteHTTPException)
    async def _http_error(_: Request, exc: StarletteHTTPException):
        code = "UNAUTHORIZED" if exc.status_code == 401 else "FORBIDDEN" if exc.status_code == 403 else "ROUTE_NOT_FOUND" if exc.status_code == 404 else "VALIDATION"
        category = "auth" if exc.status_code in (401, 403) else "validation"
        return JSONResponse(
            {
                "category": category,
                "code": code,
                "message": str(exc.detail) if exc.detail else "Error HTTP.",
                "retryable": False,
            },
            status_code=exc.status_code,
        )

    @app.exception_handler(Exception)
    async def _unexpected(_: Request, exc: Exception):
        logging.getLogger("argon.api").exception("Error no controlado: %s", exc)
        return JSONResponse(
            {
                "category": "unknown",
                "code": "INTERNAL",
                "message": "No pudimos completar la consulta. Puedes volver a intentarlo.",
                "retryable": True,
            },
            status_code=500,
        )

    app.include_router(system.router)
    app.include_router(auth.router)
    app.include_router(itineraries.router)
    app.include_router(weather.router)
    app.include_router(admin.router)
    return app


app = create_app()
