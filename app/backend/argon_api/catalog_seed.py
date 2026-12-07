"""Recorridos de referencia de la región de Huaraz (Cordillera Blanca).

Las coordenadas, altitudes y tiempos son APROXIMADOS y deben verificarse
(RN01): se publican con cobertura "pending" hasta revisarlos con static.npz
y una fuente de itinerario. Se cargan una sola vez, si la tabla está vacía.
"""
from __future__ import annotations

from sqlalchemy.orm import Session

from .db import PuntoRutaCatalogo, RutaCatalogo

# Variante visual del frontend según el tipo (presentación, no dato de dominio).
ILUSTRACION = {"Caminata de altura": "ridge", "Recorrido de naturaleza": "valley"}
FUENTE = ("Itinerario de referencia ARGON con coordenadas y tiempos aproximados; "
          "verificar antes de usarlo en una operación real.")

RUTAS = [
    {
        "nombre": "Laguna 69", "tipo": "Caminata de altura", "duracion": 330,
        "descripcion": "Caminata desde Cebollapampa, en el Parque Nacional Huascarán, "
                       "hasta la Laguna 69 al pie del Chacraraju y retorno.",
        "puntos": [
            ("Cebollapampa (inicio)", 0, -9.0465, -77.6110, 3900),
            ("Pampa intermedia", 90, -9.0300, -77.6095, 4200),
            ("Laguna 69", 180, -9.0120, -77.6105, 4600),
            ("Descenso a la pampa", 270, -9.0300, -77.6095, 4200),
            ("Cebollapampa (retorno)", 330, -9.0465, -77.6110, 3900),
        ],
    },
    {
        "nombre": "Laguna Churup", "tipo": "Caminata de altura", "duracion": 270,
        "descripcion": "Caminata corta desde Pitec, sobre Huaraz, hasta la Laguna Churup "
                       "y retorno.",
        "puntos": [
            ("Pitec (inicio)", 0, -9.4860, -77.4520, 3850),
            ("Ladera de ascenso", 75, -9.4850, -77.4350, 4200),
            ("Laguna Churup", 150, -9.4835, -77.4200, 4450),
            ("Pitec (retorno)", 270, -9.4860, -77.4520, 3850),
        ],
    },
    {
        "nombre": "Glaciar Pastoruri", "tipo": "Recorrido de naturaleza", "duracion": 450,
        "descripcion": "Recorrido de día completo desde Huaraz por Pachacoto y el bosque "
                       "de Puya Raimondi hasta el glaciar Pastoruri y retorno.",
        "puntos": [
            ("Huaraz (salida)", 0, -9.5270, -77.5280, 3050),
            ("Pachacoto", 75, -9.8500, -77.4000, 3750),
            ("Bosque de Puya Raimondi", 135, -9.8900, -77.3100, 4100),
            ("Glaciar Pastoruri", 210, -9.9220, -77.1860, 5000),
            ("Huaraz (retorno)", 450, -9.5270, -77.5280, 3050),
        ],
    },
]


def seed_catalog(session: Session) -> None:
    if session.query(RutaCatalogo).count():
        return
    for ruta in RUTAS:
        r = RutaCatalogo(nombre=ruta["nombre"], descripcion=ruta["descripcion"], tipo=ruta["tipo"],
                         duracion_minutos=ruta["duracion"], fuente=FUENTE, verificada=False)
        for orden, (nombre, minutos, lat, lon, elev) in enumerate(ruta["puntos"], start=1):
            r.puntos.append(PuntoRutaCatalogo(
                orden=orden, nombre=nombre, minutos_desde_salida=minutos,
                latitud=lat, longitud=lon, elevacion_metros=elev))
        session.add(r)
    session.commit()
