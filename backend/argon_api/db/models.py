"""Modelos ORM de ARGON (catálogo de rutas, corridas/grillas y cuentas de usuario)."""
from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    PrimaryKeyConstraint,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from .session import Base, BigId


class Usuario(Base):
    """Cuenta autenticada para operar o administrar ARGON."""

    __tablename__ = "usuarios"

    id = Column(BigId, primary_key=True, autoincrement=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    full_name = Column(String(160), nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False, default="operator")
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(UTC))

    __table_args__ = (
        CheckConstraint("role in ('admin', 'operator')", name="ck_usuario_role"),
        Index("idx_usuarios_role", "role"),
    )


class RutaCatalogo(Base):
    """Recorridos de referencia compartidos. No guarda rutas personales."""

    __tablename__ = "rutas_catalogo"

    id = Column(BigId, primary_key=True, autoincrement=True)
    codigo = Column(String(40), unique=True, nullable=False)
    nombre = Column(String(160), nullable=False)
    descripcion = Column(Text)
    tipo = Column(String(80), nullable=False, default="Recorrido")
    duracion_minutos = Column(Integer, nullable=False)
    fuente = Column(Text, nullable=False)
    verificada = Column(Boolean, nullable=False, default=False)

    puntos = relationship(
        "PuntoRutaCatalogo",
        back_populates="ruta",
        cascade="all, delete-orphan",
        order_by="PuntoRutaCatalogo.orden",
    )

    __table_args__ = (CheckConstraint("duracion_minutos > 0", name="ck_duracion_positiva"),)


class PuntoRutaCatalogo(Base):
    """Punto de muestreo ordenado de un recorrido, con minutos desde la salida."""

    __tablename__ = "puntos_ruta_catalogo"

    ruta_id = Column(BigId, ForeignKey("rutas_catalogo.id", ondelete="CASCADE"), nullable=False)
    orden = Column(Integer, nullable=False)
    codigo = Column(String(40))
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
    fuente_emision = Column(String(20), nullable=False, default="estimada")
    motor = Column(String(20), nullable=False, default="mock-rules")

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
