"""Tablas del diseño de Joel (argon_model.dbml) con SQLAlchemy.

Funciona con SQLite (local, sin instalar nada) y con PostgreSQL
(ARGON_DATABASE_URL=postgresql+psycopg://...). El DDL equivalente para
PostgreSQL está en app/backend/schema.sql.
"""
from __future__ import annotations

from datetime import datetime
from pathlib import Path

from sqlalchemy import (
    BigInteger, Boolean, CheckConstraint, Column, DateTime, ForeignKey, Index, Integer,
    Numeric, PrimaryKeyConstraint, String, Text, create_engine, event,
)
from sqlalchemy.orm import DeclarativeBase, relationship, sessionmaker

from .config import settings

# SQLite solo autoincrementa INTEGER PRIMARY KEY; en PostgreSQL se usa BIGINT.
BigId = BigInteger().with_variant(Integer, "sqlite")


class Base(DeclarativeBase):
    pass


class RutaCatalogo(Base):
    """Recorridos de referencia compartidos. No guarda rutas personales."""
    __tablename__ = "rutas_catalogo"
    id = Column(BigId, primary_key=True, autoincrement=True)
    codigo = Column(String(40), unique=True)   # AGREGADO: id estable que usa el frontend (fotos, panoramas)
    nombre = Column(String(160), nullable=False)
    descripcion = Column(Text)
    # Agregados a la propuesta de Joel: el frontend los necesita (kind, durationMinutes, source).
    tipo = Column(String(80), nullable=False, default="Recorrido")
    duracion_minutos = Column(Integer, nullable=False)
    fuente = Column(Text, nullable=False)
    verificada = Column(Boolean, nullable=False, default=False)   # coordenadas y tiempos revisados
    puntos = relationship("PuntoRutaCatalogo", back_populates="ruta",
                          cascade="all, delete-orphan", order_by="PuntoRutaCatalogo.orden")
    __table_args__ = (CheckConstraint("duracion_minutos > 0", name="ck_duracion_positiva"),)


class PuntoRutaCatalogo(Base):
    """Punto de muestreo ordenado de un recorrido, con minutos desde la salida."""
    __tablename__ = "puntos_ruta_catalogo"
    ruta_id = Column(BigId, ForeignKey("rutas_catalogo.id", ondelete="CASCADE"), nullable=False)
    orden = Column(Integer, nullable=False)
    codigo = Column(String(40))                # AGREGADO: id estable de la etapa en el frontend
    nombre = Column(String(160))
    minutos_desde_salida = Column(Integer, nullable=False)
    latitud = Column(Numeric(9, 6), nullable=False)
    longitud = Column(Numeric(9, 6), nullable=False)
    elevacion_metros = Column(Numeric(8, 2))
    ruta = relationship("RutaCatalogo", back_populates="puntos")
    __table_args__ = (
        PrimaryKeyConstraint("ruta_id", "orden", name="pk_puntos_ruta_catalogo"),
        CheckConstraint("orden > 0", name="ck_orden_positivo"),
        CheckConstraint("minutos_desde_salida >= 0", name="ck_minutos_no_negativos"),
        CheckConstraint("latitud between -90 and 90", name="ck_latitud"),
        CheckConstraint("longitud between -180 and 180", name="ck_longitud"),
    )


class CorridaPronostico(Base):
    """Una ejecución de ARGON sobre una emisión GFS."""
    __tablename__ = "corridas_pronostico"
    id = Column(BigId, primary_key=True, autoincrement=True)
    version_modelo = Column(String(80), nullable=False)
    huella_pesos_sha256 = Column(String(64), nullable=False)
    gfs_emitido_en_utc = Column(DateTime(timezone=True), nullable=False)
    generado_en_utc = Column(DateTime(timezone=True), nullable=False)
    # Agregados: trazabilidad de la emisión y de si la corrida es simulada.
    fuente_emision = Column(String(20), nullable=False, default="estimada")   # open-meteo-meta | estimada
    motor = Column(String(20), nullable=False, default="mock-rules")          # mock-rules | torch | externo
    horas = relationship("PronosticoHorario", back_populates="corrida", cascade="all, delete-orphan")
    __table_args__ = (
        Index("idx_corrida_ciclo_generacion", "gfs_emitido_en_utc", "generado_en_utc"),
        Index("idx_corrida_version_pesos", "version_modelo", "huella_pesos_sha256"),
    )


class PronosticoHorario(Base):
    """Una fila por hora válida de una corrida; apunta al archivo con la grilla."""
    __tablename__ = "pronosticos_horarios"
    corrida_id = Column(BigId, ForeignKey("corridas_pronostico.id", ondelete="CASCADE"), nullable=False)
    hora_valida_utc = Column(DateTime(timezone=True), nullable=False)
    estado = Column(String(20), nullable=False)
    archivo_resultado = Column(Text, nullable=False)
    corrida = relationship("CorridaPronostico", back_populates="horas")
    __table_args__ = (
        PrimaryKeyConstraint("corrida_id", "hora_valida_utc", name="pk_pronosticos_horarios"),
        CheckConstraint("estado in ('completo', 'parcial')", name="ck_estado"),
        Index("idx_pronostico_hora_estado", "hora_valida_utc", "estado"),
    )


def _make_engine(url: str):
    if url.startswith("sqlite:///"):
        Path(url.removeprefix("sqlite:///")).parent.mkdir(parents=True, exist_ok=True)
        eng = create_engine(url, connect_args={"check_same_thread": False})

        @event.listens_for(eng, "connect")
        def _fk_on(dbapi_conn, _):          # SQLite necesita activar las claves foráneas
            dbapi_conn.execute("PRAGMA foreign_keys=ON")
        return eng
    return create_engine(url, pool_pre_ping=True)


engine = _make_engine(settings.database_url)
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False)


def init_db():
    from sqlalchemy import inspect
    insp = inspect(engine)
    if insp.has_table("rutas_catalogo") and "codigo" not in {c["name"] for c in insp.get_columns("rutas_catalogo")}:
        # Catálogo de una versión anterior: es semilla estática, se recrea.
        PuntoRutaCatalogo.__table__.drop(engine)
        RutaCatalogo.__table__.drop(engine)
    Base.metadata.create_all(engine)
    from .catalog_seed import seed_catalog   # import tardío para evitar ciclos
    with SessionLocal() as s:
        seed_catalog(s)


def as_utc(value: datetime) -> datetime:
    """SQLite devuelve fechas sin zona: se interpretan como UTC."""
    from datetime import timezone
    return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
