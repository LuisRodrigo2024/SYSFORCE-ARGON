"""DTOs comunes para salud del servicio y respuestas uniformes de error."""
from __future__ import annotations

from pydantic import BaseModel, Field


class ErrorResponse(BaseModel):
    category: str = Field(examples=["validation"])
    code: str = Field(examples=["VALIDATION"])
    message: str = Field(examples=["Revisa la configuración antes de evaluar."])
    retryable: bool = Field(examples=[False])
    fieldErrors: dict[str, str] | None = None


class HealthResponse(BaseModel):
    ok: bool = True
    estado: str = Field(examples=["available"])
    emisionGfs: str | None = Field(default=None, examples=["2026-12-24T18:00:00.000Z"])
    versionModelo: str | None = Field(default=None, examples=["mock-rules-v1"])
    isDemo: bool
