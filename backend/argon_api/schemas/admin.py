"""DTOs administrativos para auditoría de corridas y gestión."""
from __future__ import annotations

from pydantic import BaseModel


class ForecastRunPublishResponse(BaseModel):
    status: str
    corridaId: int
    horas: int
    desde: str
    hasta: str
    gfsEmitidoEnUtc: str
    fuenteEmision: str
    versionModelo: str
    motor: str


class ForecastRunSummaryOut(BaseModel):
    id: int
    versionModelo: str
    weightsSha256: str
    gfsIssuedAt: str
    generatedAt: str
    issuedSource: str
    engine: str
    hoursCount: int
