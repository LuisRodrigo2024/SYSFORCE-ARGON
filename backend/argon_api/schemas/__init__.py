"""Esquemas Pydantic de entrada y salida (DTOs)."""

from .admin import ForecastRunPublishResponse, ForecastRunSummaryOut
from .auth import LoginRequest, RegisterRequest, TokenResponse, UserOut
from .catalog import ItineraryCreateRequest, ItineraryOut, ItineraryVerificationPatch
from .common import ErrorResponse, HealthResponse
from .weather import (
    EvaluationRequest,
    EvaluationResponse,
    GridResponse,
    LocalWeatherRequest,
    LocalWeatherResponse,
    ModelInformationOut,
    ServiceStatusOut,
)

__all__ = [
    "ErrorResponse",
    "EvaluationRequest",
    "EvaluationResponse",
    "ForecastRunPublishResponse",
    "ForecastRunSummaryOut",
    "GridResponse",
    "HealthResponse",
    "ItineraryCreateRequest",
    "ItineraryOut",
    "ItineraryVerificationPatch",
    "LocalWeatherRequest",
    "LocalWeatherResponse",
    "LoginRequest",
    "ModelInformationOut",
    "RegisterRequest",
    "ServiceStatusOut",
    "TokenResponse",
    "UserOut",
]
