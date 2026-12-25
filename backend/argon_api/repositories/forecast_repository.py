"""Repositorio de corridas y pronósticos horarios."""
from __future__ import annotations

from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..db.models import CorridaPronostico, PronosticoHorario


class ForecastRepository:
    def __init__(self, session: Session):
        self.session = session

    def current_rows(self, cutoff: datetime) -> list[tuple[PronosticoHorario, CorridaPronostico]]:
        stmt = (
            select(PronosticoHorario, CorridaPronostico)
            .join(CorridaPronostico, PronosticoHorario.corrida_id == CorridaPronostico.id)
            .where(CorridaPronostico.gfs_emitido_en_utc >= cutoff)
        )
        return list(self.session.execute(stmt).all())

    def has_current_rows(self, cutoff: datetime) -> bool:
        stmt = (
            select(PronosticoHorario.corrida_id)
            .join(CorridaPronostico, PronosticoHorario.corrida_id == CorridaPronostico.id)
            .where(CorridaPronostico.gfs_emitido_en_utc >= cutoff)
            .limit(1)
        )
        return self.session.execute(stmt).first() is not None

    def rows_for_valid_time(
        self, cutoff: datetime, valid_utc: datetime
    ) -> list[tuple[PronosticoHorario, CorridaPronostico]]:
        stmt = (
            select(PronosticoHorario, CorridaPronostico)
            .join(CorridaPronostico, PronosticoHorario.corrida_id == CorridaPronostico.id)
            .where(
                CorridaPronostico.gfs_emitido_en_utc >= cutoff,
                PronosticoHorario.hora_valida_utc == valid_utc,
            )
        )
        return list(self.session.execute(stmt).all())

    def create_run_with_hours(
        self,
        *,
        version_modelo: str,
        huella_pesos_sha256: str,
        gfs_emitido_en_utc: datetime,
        generado_en_utc: datetime,
        fuente_emision: str,
        motor: str,
        rows: list[tuple[datetime, str, str]],
    ) -> int:
        corrida = CorridaPronostico(
            version_modelo=version_modelo,
            huella_pesos_sha256=huella_pesos_sha256,
            gfs_emitido_en_utc=gfs_emitido_en_utc,
            generado_en_utc=generado_en_utc,
            fuente_emision=fuente_emision[:20],
            motor=motor[:20],
        )
        self.session.add(corrida)
        self.session.flush()
        self.session.add_all(
            [
                PronosticoHorario(
                    corrida_id=corrida.id,
                    hora_valida_utc=vt,
                    estado=estado,
                    archivo_resultado=path,
                )
                for vt, estado, path in rows
            ]
        )
        self.session.commit()
        return int(corrida.id)

    def list_recent_runs(self, limit: int = 20) -> list[CorridaPronostico]:
        return (
            self.session.query(CorridaPronostico)
            .options(selectinload(CorridaPronostico.horas))
            .order_by(CorridaPronostico.generado_en_utc.desc())
            .limit(limit)
            .all()
        )

    def latest_generated(self) -> CorridaPronostico | None:
        return (
            self.session.query(CorridaPronostico)
            .order_by(CorridaPronostico.generado_en_utc.desc())
            .first()
        )

    def list_runs_before(self, cutoff: datetime) -> list[CorridaPronostico]:
        return (
            self.session.query(CorridaPronostico)
            .options(selectinload(CorridaPronostico.horas))
            .filter(CorridaPronostico.gfs_emitido_en_utc < cutoff)
            .all()
        )

    def delete_run(self, corrida: CorridaPronostico) -> None:
        self.session.delete(corrida)
