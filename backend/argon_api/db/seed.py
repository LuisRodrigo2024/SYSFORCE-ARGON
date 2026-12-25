"""Inicialización idempotente de tablas, catálogo de rutas y cuentas demo."""
from __future__ import annotations

from sqlalchemy import inspect
from sqlalchemy.orm import Session

from ..core.config import settings
from ..core.security import hash_password
from .models import PuntoRutaCatalogo, RutaCatalogo, Usuario
from .session import Base, SessionLocal, engine

ILUSTRACION = {"Caminata de altura": "ridge", "Recorrido de naturaleza": "valley"}
FUENTE = (
    "Itinerario de referencia ARGON en la Quebrada de Llanganuco. Coordenadas y cotas de "
    "MINCETUR (inventario turístico); tiempos de paso estimados por el equipo."
)

CHINANCOCHA = (-9.075358, -77.646014, 3820)
ORCONCOCHA = (-9.060900, -77.628200, 3855)
LAGUNA_69 = (-9.010526, -77.612097, 4604)
PORTACHUELO = (-9.043326, -77.597419, 4580)

RUTAS = [
    {
        "codigo": "demo-ridge",
        "nombre": "Sendero de las cumbres",
        "tipo": "Caminata de altura",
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
        "codigo": "demo-valley",
        "nombre": "Travesía del valle",
        "tipo": "Recorrido de naturaleza",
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
    existing_codes = {code for (code,) in session.query(RutaCatalogo.codigo).all()}
    added = False
    for ruta in RUTAS:
        if ruta["codigo"] in existing_codes:
            continue
        r = RutaCatalogo(
            codigo=ruta["codigo"],
            nombre=ruta["nombre"],
            descripcion=ruta["descripcion"],
            tipo=ruta["tipo"],
            duracion_minutos=ruta["duracion"],
            fuente=FUENTE,
            verificada=True,
        )
        for orden, (codigo, nombre, minutos, (lat, lon, elev)) in enumerate(ruta["puntos"], start=1):
            r.puntos.append(
                PuntoRutaCatalogo(
                    orden=orden,
                    codigo=codigo,
                    nombre=nombre,
                    minutos_desde_salida=minutos,
                    latitud=lat,
                    longitud=lon,
                    elevacion_metros=elev,
                )
            )
        session.add(r)
        added = True
    if added:
        session.commit()


def seed_demo_users(session: Session) -> None:
    if not settings.seed_demo_users:
        return
    demo_accounts = [
        (settings.demo_admin_email.lower(), "Administrador ARGON", settings.demo_admin_password, "admin"),
        (settings.demo_operator_email.lower(), "Operador Cordillera Blanca", settings.demo_operator_password, "operator"),
    ]
    existing_emails = {email.lower() for (email,) in session.query(Usuario.email).all()}
    added = False
    for email, full_name, password, role in demo_accounts:
        if email in existing_emails:
            continue
        session.add(
            Usuario(
                email=email,
                full_name=full_name,
                password_hash=hash_password(password),
                role=role,
                is_active=True,
            )
        )
        added = True
    if added:
        session.commit()


def init_db() -> None:
    insp = inspect(engine)
    if insp.has_table("rutas_catalogo") and "codigo" not in {c["name"] for c in insp.get_columns("rutas_catalogo")}:
        PuntoRutaCatalogo.__table__.drop(engine)
        RutaCatalogo.__table__.drop(engine)
    Base.metadata.create_all(engine)
    with SessionLocal() as session:
        seed_catalog(session)
        seed_demo_users(session)
