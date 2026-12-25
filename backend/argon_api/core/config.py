"""Configuración centralizada del backend mediante pydantic-settings."""
from __future__ import annotations

import json
import secrets
from functools import lru_cache
from pathlib import Path
from typing import Annotated

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent  # backend/
REPO_DIR = BACKEND_DIR.parent                                 # raíz del repositorio
_EPHEMERAL_DEV_JWT_SECRET = secrets.token_urlsafe(48)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="ARGON_",
        env_file=(str(BACKEND_DIR / ".env"), str(REPO_DIR / ".env")),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # --- Entorno y servidor ------------------------------------------------
    app_env: str = "development"
    host: str = "0.0.0.0"
    port: int = 8000

    # --- Persistencia ------------------------------------------------------
    database_url: str = Field(
        default_factory=lambda: f"sqlite:///{BACKEND_DIR / 'data' / 'argon.db'}"
    )
    storage_dir: Path = Field(default_factory=lambda: BACKEND_DIR / "data" / "pronosticos")

    # --- Modelo de inferencia ----------------------------------------------
    engine: str = "mock"
    model_weights: Path = Field(default_factory=lambda: REPO_DIR / "models" / "modelo.pt")
    model_stats: Path = Field(default_factory=lambda: REPO_DIR / "models" / "modelo_stats.npz")
    model_version: str = ""
    model_metrics: Path = Field(default_factory=lambda: REPO_DIR / "models" / "metricas.json")
    static_npz: Path = Field(default_factory=lambda: REPO_DIR / "data" / "static.npz")

    # --- Pronóstico y vigencia ---------------------------------------------
    forecast_hours: int = Field(default=120, ge=3, le=384)
    past_hours: int = Field(default=30, ge=2, le=120)
    refresh_every_hours: float = Field(default=6.0, gt=0)
    auto_refresh: bool = True
    forecast_warning_age_hours: float = 6.0
    forecast_max_age_hours: float = Field(default=12.0, gt=0)

    # --- Reglas meteorológicas ---------------------------------------------
    wind_strong_threshold_m_s: float = 11.0
    wind_very_strong_threshold_m_s: float = 14.0
    temperature_below_zero_threshold_c: float = 0.0
    spatial_sampling: str = "nearest_native_cell"
    spatial_interpolation: str = "none"
    sampling_policy: str = "previous-full-hour"
    timezone_display: str = "America/Lima"

    # --- Seguridad, JWT y CORS ---------------------------------------------
    cors_origins: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: [
            "https://argon-sysforce-demo.vercel.app",
            "http://localhost",
            "http://localhost:80",
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:4173",
        ]
    )
    admin_token: str = ""
    jwt_secret: str = ""
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = Field(default=60, ge=5, le=1440)

    # --- Semilla de usuarios demo ------------------------------------------
    seed_demo_users: bool = True
    demo_admin_email: str = "admin@argon.pe"
    demo_admin_password: str = "ArgonAdmin#2026"
    demo_operator_email: str = "operador@argon.pe"
    demo_operator_password: str = "ArgonOperador#2026"

    @field_validator("cors_origins", mode="before")
    @classmethod
    def _parse_cors_origins(cls, value: str | list[str]) -> list[str]:
        if isinstance(value, str):
            stripped = value.strip()
            if stripped.startswith("["):
                parsed = json.loads(stripped)
                return [str(item).strip() for item in parsed if str(item).strip()]
            return [item.strip() for item in stripped.split(",") if item.strip()]
        return [str(item).strip() for item in value if str(item).strip()]

    @field_validator("auto_refresh", "seed_demo_users", mode="before")
    @classmethod
    def _parse_bool(cls, value: str | bool) -> bool:
        if isinstance(value, bool):
            return value
        return str(value).strip().lower() in {"1", "true", "yes", "on"}

    @property
    def effective_jwt_secret(self) -> str:
        if self.jwt_secret.strip():
            return self.jwt_secret.strip()
        if self.app_env.lower() == "production":
            raise RuntimeError("ARGON_JWT_SECRET es obligatorio cuando ARGON_APP_ENV=production.")
        return _EPHEMERAL_DEV_JWT_SECRET


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
