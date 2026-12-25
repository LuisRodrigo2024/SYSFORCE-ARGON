"""DTOs del catálogo de itinerarios y etapas (OP01)."""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class CoordinatesOut(BaseModel):
    latitude: float
    longitude: float


class GridCoordOut(BaseModel):
    row: int
    column: int


class StageCellOut(BaseModel):
    row: int
    column: int
    latitude: float
    longitude: float
    distanceKm: float
    elevationMeters: float


class StageOut(BaseModel):
    id: str
    name: str
    elapsedMinutes: int
    coordinates: CoordinatesOut
    elevationMeters: float | None = None
    syntheticCell: GridCoordOut | None = None
    cell: StageCellOut | None = None


class ItineraryOut(BaseModel):
    id: str
    name: str
    description: str
    durationMinutes: int
    kind: str
    coverage: Literal["verified", "pending", "outside"]
    source: str
    isDemo: bool
    stages: list[StageOut]
    illustration: str
    routeVerified: bool


class StageCreateInput(BaseModel):
    id: str = Field(min_length=1, max_length=40, pattern=r"^[a-zA-Z0-9_-]+$")
    name: str = Field(min_length=2, max_length=160)
    elapsedMinutes: int = Field(ge=0, le=10080)
    latitude: float = Field(ge=-90.0, le=90.0)
    longitude: float = Field(ge=-180.0, le=180.0)
    elevationMeters: float | None = Field(default=None, ge=-500.0, le=9000.0)


class ItineraryCreateRequest(BaseModel):
    id: str = Field(min_length=2, max_length=40, pattern=r"^[a-z0-9-]+$", examples=["quebrada-quilcayhuanca"])
    name: str = Field(min_length=3, max_length=160, examples=["Quebrada Quilcayhuanca"])
    description: str = Field(default="", max_length=1000)
    kind: str = Field(default="Caminata de altura", min_length=2, max_length=80)
    durationMinutes: int = Field(gt=0, le=10080, examples=[300])
    source: str = Field(min_length=3, max_length=500, examples=["Registro operativo de agencia"])
    verified: bool = False
    stages: list[StageCreateInput] = Field(min_length=2)


class ItineraryVerificationPatch(BaseModel):
    verified: bool
