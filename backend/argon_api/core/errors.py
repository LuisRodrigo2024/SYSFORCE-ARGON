"""Catálogo centralizado de errores y códigos HTTP semánticos de ARGON."""
from __future__ import annotations

CODES: dict[str, tuple[str, int, bool, str]] = {
    "VALIDATION":             ("validation", 422, False, "Revisa la configuración antes de evaluar."),
    "ROUTE_NOT_FOUND":        ("validation", 404, False, "El itinerario o la etapa no existe."),
    "ROUTE_INCOMPLETE":       ("validation", 422, False, "El itinerario tiene menos de dos puntos."),
    "ROUTE_ALREADY_EXISTS":   ("validation", 409, False, "Ya existe un itinerario con ese código."),
    "INVALID_COORDINATES":    ("validation", 422, False, "Coordenadas inválidas."),
    "INPUT_REQUIRED":         ("validation", 422, False, "Falta un dato de entrada obligatorio."),
    "NO_CURRENT_FORECAST":    ("unavailable", 503, True, "No hay un pronóstico vigente (emisión GFS de más de 12 horas o ninguna corrida)."),
    "FORECAST_HOUR_MISSING":  ("horizon", 422, False, "La hora solicitada está fuera del horizonte del pronóstico disponible."),
    "RESULT_PARTIAL":         ("unavailable", 200, False, "Pronóstico parcial: hay celdas o variables faltantes."),
    "POINT_OUTSIDE_COVERAGE": ("coverage", 422, False, "El punto está fuera de la grilla del modelo; no se extrapolan datos."),
    "ARTIFACT_UNREADABLE":    ("unavailable", 503, True, "No se pudo leer el archivo del pronóstico."),
    "ARTIFACT_INVALID":       ("unavailable", 503, True, "El archivo del pronóstico no tiene el formato esperado."),
    "MODEL_VERSION_MISMATCH": ("unavailable", 503, False, "La versión del modelo no corresponde a la huella de sus pesos."),
    "UNAUTHORIZED":           ("auth", 401, False, "Credenciales o token de acceso inválidos."),
    "FORBIDDEN":              ("auth", 403, False, "No tienes permisos suficientes para realizar esta operación."),
    "EMAIL_ALREADY_EXISTS":   ("validation", 409, False, "Ya existe una cuenta registrada con ese correo electrónico."),
    "REFRESH_IN_PROGRESS":    ("unavailable", 409, True, "Ya hay una actualización del pronóstico en curso."),
    "PROVIDER_FAILURE":       ("unavailable", 502, True, "Open-Meteo no respondió; se conserva el último pronóstico vigente."),
}


class ArgonError(Exception):
    def __init__(
        self,
        code: str,
        message: str | None = None,
        field_errors: dict[str, str] | None = None,
        category: str | None = None,
    ):
        cat, status, retryable, default = CODES[code]
        super().__init__(message or default)
        self.code = code
        self.message = message or default
        self.category = category or cat
        self.status = status
        self.retryable = retryable
        self.field_errors = field_errors

    def to_dict(self) -> dict:
        body: dict = {
            "category": self.category,
            "code": self.code,
            "message": self.message,
            "retryable": self.retryable,
        }
        if self.field_errors:
            body["fieldErrors"] = self.field_errors
        return body
