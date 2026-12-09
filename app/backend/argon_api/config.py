"""Configuración versionada del backend (variables de entorno con valores por defecto).

Los umbrales vienen del diseño de Joel (argon_funciones_backend.txt, sección 7).
Cualquier cambio debe reflejarse también en la descripción de reglas de la app.
"""
from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent      # app/backend
APP_DIR = BACKEND_DIR.parent                               # app/
REPO_DIR = APP_DIR.parent                                  # raíz del repositorio


def _env(name: str, default: str) -> str:
    return os.environ.get(name, default)


def _env_list(name: str, default: str) -> list[str]:
    return [item.strip() for item in _env(name, default).split(",") if item.strip()]


@dataclass(frozen=True)
class Settings:
    # --- Persistencia -------------------------------------------------------
    database_url: str = field(default_factory=lambda: _env(
        "ARGON_DATABASE_URL", f"sqlite:///{BACKEND_DIR / 'data' / 'argon.db'}"))
    storage_dir: Path = field(default_factory=lambda: Path(_env(
        "ARGON_STORAGE_DIR", str(BACKEND_DIR / "data" / "pronosticos"))))

    # --- Modelo ------------------------------------------------------------
    # "torch" = pesos reales del equipo (obligatorio para la entrega);
    # "mock"  = motor de reglas para desarrollo, marcado como demo.
    engine: str = field(default_factory=lambda: _env("ARGON_ENGINE", "mock"))
    model_weights: Path = field(default_factory=lambda: Path(_env(
        "ARGON_MODEL_WEIGHTS", str(REPO_DIR / "models" / "modelo.pt"))))
    model_stats: Path = field(default_factory=lambda: Path(_env(
        "ARGON_MODEL_STATS", str(REPO_DIR / "models" / "modelo_stats.npz"))))
    model_version: str = field(default_factory=lambda: _env("ARGON_MODEL_VERSION", ""))
    model_metrics: Path = field(default_factory=lambda: Path(_env(
        "ARGON_MODEL_METRICS", str(REPO_DIR / "models" / "metricas.json"))))
    static_npz: Path = field(default_factory=lambda: Path(_env(
        "ARGON_STATIC_NPZ", str(REPO_DIR / "data" / "static.npz"))))

    # --- Pronóstico --------------------------------------------------------
    forecast_hours: int = field(default_factory=lambda: int(_env("ARGON_FORECAST_HOURS", "120")))
    # Horas pasadas que también se descargan: cubren el día completo en Lima (la web
    # consulta "hoy" desde las 00:00) y dan contexto t-2, t-1 a la primera hora.
    past_hours: int = field(default_factory=lambda: int(_env("ARGON_PAST_HOURS", "30")))
    refresh_every_hours: float = field(default_factory=lambda: float(_env("ARGON_REFRESH_HOURS", "6")))
    auto_refresh: bool = field(default_factory=lambda: _env("ARGON_AUTO_REFRESH", "1") == "1")
    forecast_warning_age_hours: float = 6.0
    forecast_max_age_hours: float = field(default_factory=lambda: float(_env("ARGON_MAX_AGE_HOURS", "12")))

    # --- Reglas de avisos (diseño de Joel) ---------------------------------
    wind_strong_threshold_m_s: float = 11.0
    wind_very_strong_threshold_m_s: float = 14.0
    temperature_below_zero_threshold_c: float = 0.0   # comparación estricta: T < 0
    spatial_sampling: str = "nearest_native_cell"
    spatial_interpolation: str = "none"
    sampling_policy: str = "previous-full-hour"
    timezone_display: str = "America/Lima"

    # --- API ---------------------------------------------------------------
    cors_origins: list[str] = field(default_factory=lambda: _env_list(
        "ARGON_CORS_ORIGINS",
        "https://argon-sysforce-demo.vercel.app,http://localhost:5173,http://localhost:4173"))
    admin_token: str = field(default_factory=lambda: _env("ARGON_ADMIN_TOKEN", ""))


settings = Settings()
