"""Itinerarios de referencia en la Quebrada de Llanganuco (Parque Nacional Huascarán).

Mismos identificadores, nombres y tiempos que el catálogo del frontend
(app/frontend/src/mocks/catalog.ts), para que las fotos, el relieve y los
panoramas 360 de cada etapa (panorama-pilot.ts) se sigan mostrando.
Coordenadas y cotas: las referencias verificadas por el frontend
(MINCETUR · inventario turístico y Anexo 4 de la Zona de Desarrollo Turístico).
Los tiempos de paso son estimaciones del equipo, no tiempos oficiales.
Se cargan una sola vez, si la tabla está vacía.
"""
from __future__ import annotations

from sqlalchemy.orm import Session

from .db import PuntoRutaCatalogo, RutaCatalogo

# Variante visual del frontend según el tipo (presentación, no dato de dominio).
ILUSTRACION = {"Caminata de altura": "ridge", "Recorrido de naturaleza": "valley"}
FUENTE = ("Itinerario de referencia ARGON en la Quebrada de Llanganuco. Coordenadas y cotas de "
          "MINCETUR (inventario turístico); tiempos de paso estimados por el equipo.")

# Lugares de referencia (mismos que app/frontend/src/components/tourism/panorama-pilot.ts)
CHINANCOCHA = (-9.075358238, -77.64601412, 3820)
ORCONCOCHA = (-9.0609, -77.6282, 3855)
LAGUNA_69 = (-9.010526315, -77.61209668, 4604)
PORTACHUELO = (-9.043325681, -77.59741902, 4580)

RUTAS = [
    {
        "codigo": "demo-ridge", "nombre": "Sendero de las cumbres", "tipo": "Caminata de altura",
        "duracion": 360,
        "descripcion": "De la Laguna Chinancocha a la Laguna 69, pasando por Orconcocha, y retorno.",
        "puntos": [
            ("r1", "Punto de partida", 0, CHINANCOCHA),
            ("r-ascent", "Ladera de ascenso", 75, ORCONCOCHA),
            ("r2", "Paso de altura", 180, LAGUNA_69),
            ("r-descent", "Mirador de retorno", 270, ORCONCOCHA),
            ("r3", "Retorno", 360, CHINANCOCHA),
        ],
    },
    {
        "codigo": "demo-valley", "nombre": "Travesía del valle", "tipo": "Recorrido de naturaleza",
        "duracion": 270,
        "descripcion": "Del valle de Llanganuco al Mirador Natural de Portachuelo y retorno.",
        "puntos": [
            ("v1", "Inicio del valle", 0, CHINANCOCHA),
            ("v-ascent", "Tramo del valle", 60, ORCONCOCHA),
            ("v2", "Mirador", 135, PORTACHUELO),
            ("v-descent", "Tramo de regreso", 210, ORCONCOCHA),
            ("v3", "Retorno", 270, CHINANCOCHA),
        ],
    },
]


def seed_catalog(session: Session) -> None:
    if session.query(RutaCatalogo).count():
        return
    for ruta in RUTAS:
        r = RutaCatalogo(codigo=ruta["codigo"], nombre=ruta["nombre"], descripcion=ruta["descripcion"],
                         tipo=ruta["tipo"], duracion_minutos=ruta["duracion"], fuente=FUENTE,
                         verificada=True)
        for orden, (codigo, nombre, minutos, (lat, lon, elev)) in enumerate(ruta["puntos"], start=1):
            r.puntos.append(PuntoRutaCatalogo(
                orden=orden, codigo=codigo, nombre=nombre, minutos_desde_salida=minutos,
                latitud=lat, longitud=lon, elevacion_metros=elev))
        session.add(r)
    session.commit()
