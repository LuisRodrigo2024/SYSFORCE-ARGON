"""DTOs meteorológicos y operacionales para OP02–OP06."""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

from .catalog import GridCoordOut, StageCellOut

Declaration = Literal["confirmed", "unavailable", "unknown"]
WeatherVariable = Literal["temperature", "humidity", "u", "v", "wind"]


class LocalWeatherRequest(BaseModel):
    itineraryId: str = Field(min_length=1, examples=["demo-ridge"])
    stageId: str = Field(min_length=1, examples=["r-ascent"])
    date: str = Field(examples=["2026-12-25"])
    time: str = Field(examples=["06:15"])


class PlanningAlternative(BaseModel):
    id: str = Field(min_length=1, max_length=64)
    itineraryId: str = Field(min_length=1)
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
    preferences: WeatherPreferences = Field(default_factory=WeatherPreferences)
    restrictions: OperationalRestrictions = Field(default_factory=OperationalRestrictions)
    operatorNotes: str = Field(default="", max_length=2000)


class WeatherConditionOut(BaseModel):
    temperatureC: float
    humidityPct: float
    windKmh: float
    uMps: float
    vMps: float
    windDirectionDegrees: float
    windMps: float


class WeatherAlertOut(BaseModel):
    code: str
    label: str
    note: str


class ForecastMetadataOut(BaseModel):
    isDemo: bool
    source: str
    issuedAt: str | None = None
    generatedAt: str | None = None
    modelVersion: str | None = None
    validAt: str
    samplingPolicy: str
    spatialReference: str | None = None
    issuedAgeHours: float | None = None
    warnings: list[str] = Field(default_factory=list)


class LocalWeatherResponse(BaseModel):
    isDemo: bool
    itineraryId: str
    stageId: str
    estimatedAt: str
    dataState: Literal["available", "missing"]
    reason: str | None = None
    syntheticCell: GridCoordOut | None = None
    cell: StageCellOut | None = None
    condition: WeatherConditionOut | None = None
    alerts: list[WeatherAlertOut] = Field(default_factory=list)
    windChillIndexC: float | None = None
    metadata: ForecastMetadataOut


class StageEvaluationOut(LocalWeatherResponse):
    name: str
    elapsedMinutes: int
    preference: Literal["not_configured", "meets", "outside", "unavailable"]
    preferenceReasons: list[str] = Field(default_factory=list)


class AlternativeSummaryOut(BaseModel):
    minTemperatureC: float | None = None
    maxWindKmh: float | None = None
    meanHumidityPct: float | None = None
    totalStages: int
    evaluatedStages: int
    missingStages: int
    preference: Literal["not_configured", "meets", "outside", "unavailable"]
    meetingStages: int
    alertCount: int


class OperationalSummaryOut(BaseModel):
    state: Literal["compatible", "incompatible", "unknown"]
    reasons: list[str]


class AlternativeEvaluationOut(BaseModel):
    id: str
    itineraryId: str
    itineraryName: str
    departureAt: str
    finishAt: str
    durationMinutes: int
    dataState: Literal["complete", "partial", "unavailable"]
    stages: list[StageEvaluationOut]
    summary: AlternativeSummaryOut
    operational: OperationalSummaryOut


class EvaluationResponse(BaseModel):
    isDemo: bool
    id: str
    request: EvaluationRequest
    alternatives: list[AlternativeEvaluationOut]
    metadata: ForecastMetadataOut


class GridCoordinatesOut(BaseModel):
    latitudes: list[float]
    longitudes: list[float]
    crs: str = "EPSG:4326"


class WeatherGridOut(BaseModel):
    kind: Literal["gfs", "argon"]
    rows: int
    columns: int
    resolutionKm: float
    rowZero: Literal["north", "south"]
    columnZero: Literal["west"]
    values: list[list[float | None]]
    coordinates: GridCoordinatesOut


class GridResponse(BaseModel):
    isDemo: bool
    variable: WeatherVariable
    unit: str
    metadata: ForecastMetadataOut
    scale: dict[str, float]
    grids: list[WeatherGridOut]


class ServiceStatusOut(BaseModel):
    state: Literal["available", "unavailable", "not_queried"]
    isDemo: bool | None = None
    source: str | None = None
    issuedAt: str | None = None
    generatedAt: str | None = None
    modelVersion: str | None = None
    validFrom: str | None = None
    validTo: str | None = None
    timeZone: str
    suggestedDate: str
    availableTimes: list[str]
    samplingPolicy: str | None = None
    geographicCoverage: str | None = None
    issuedAgeHours: float | None = None
    warnings: list[str] = Field(default_factory=list)


class ModelMetricOut(BaseModel):
    name: str
    value: float
    dataset: str
    source: str


class ModelInformationOut(BaseModel):
    isDemo: bool
    modelVersion: str | None = None
    weightsSha256: str | None = None
    metrics: list[ModelMetricOut] | None = None
    officialNotices: Literal["not_consulted"] = "not_consulted"
    explanation: str
