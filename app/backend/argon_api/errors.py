"""Errores con el formato que consume el frontend (ServiceError en domain.ts).

`code` lleva los códigos del diseño de Joel; `category` es la que entiende la UI.
"""
from __future__ import annotations

# código de Joel -> (categoría del frontend, status HTTP, reintentable, mensaje por defecto)
CODES = {
    "VALIDATION":             ("validation", 422, False, "Revisa la configuración antes de evaluar."),
    "ROUTE_NOT_FOUND":        ("validation", 404, False, "El itinerario o la etapa no existe."),
    "ROUTE_INCOMPLETE":       ("validation", 422, False, "El itinerario tiene menos de dos puntos."),
    "INVALID_COORDINATES":    ("validation", 422, False, "Coordenadas inválidas."),
    "INPUT_REQUIRED":         ("validation", 422, False, "Falta un dato de entrada obligatorio."),
    "NO_CURRENT_FORECAST":    ("unavailable", 503, True, "No hay un pronóstico vigente (emisión GFS de más de 12 horas o ninguna corrida)."),
    "FORECAST_HOUR_MISSING":  ("horizon", 422, False, "La hora solicitada está fuera del horizonte del pronóstico disponible."),
    "RESULT_PARTIAL":         ("unavailable", 200, False, "Pronóstico parcial: hay celdas o variables faltantes."),
    "POINT_OUTSIDE_COVERAGE": ("coverage", 422, False, "El punto está fuera de la grilla del modelo; no se extrapolan datos."),
    "ARTIFACT_UNREADABLE":    ("unavailable", 503, True, "No se pudo leer el archivo del pronóstico."),
    "ARTIFACT_INVALID":       ("unavailable", 503, True, "El archivo del pronóstico no tiene el formato esperado."),
    "MODEL_VERSION_MISMATCH": ("unavailable", 503, False, "La versión del modelo no corresponde a la huella de sus pesos."),
    "UNAUTHORIZED":           ("validation", 401, False, "Token de administración inválido."),
    "REFRESH_IN_PROGRESS":    ("unavailable", 409, True, "Ya hay una actualización del pronóstico en curso."),
    "PROVIDER_FAILURE":       ("unavailable", 502, True, "Open-Meteo no respondió; se conserva el último pronóstico vigente."),
}


class ArgonError(Exception):
    def __init__(self, code: str, message: str | None = None,
                 field_errors: dict[str, str] | None = None, category: str | None = None):
        cat, status, retryable, default = CODES[code]
        super().__init__(message or default)
        self.code, self.message = code, message or default
        self.category, self.status, self.retryable = category or cat, status, retryable
        self.field_errors = field_errors

    def to_dict(self) -> dict:
        body = {"category": self.category, "code": self.code,
                "message": self.message, "retryable": self.retryable}
        if self.field_errors:
            body["fieldErrors"] = self.field_errors
        return body
