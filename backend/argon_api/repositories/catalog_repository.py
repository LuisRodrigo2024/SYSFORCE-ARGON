"""Repositorio de rutas y puntos de catálogo."""
from __future__ import annotations

from sqlalchemy.orm import Session, selectinload

from ..db.models import PuntoRutaCatalogo, RutaCatalogo


class CatalogRepository:
    def __init__(self, session: Session):
        self.session = session

    def list_routes(self) -> list[RutaCatalogo]:
        return (
            self.session.query(RutaCatalogo)
            .options(selectinload(RutaCatalogo.puntos))
            .order_by(RutaCatalogo.nombre.asc())
            .all()
        )

    def get_by_code_or_id(self, identifier: str) -> RutaCatalogo | None:
        route = (
            self.session.query(RutaCatalogo)
            .options(selectinload(RutaCatalogo.puntos))
            .filter(RutaCatalogo.codigo == str(identifier))
            .first()
        )
        if route is None and str(identifier).isdigit():
            route = (
                self.session.query(RutaCatalogo)
                .options(selectinload(RutaCatalogo.puntos))
                .filter(RutaCatalogo.id == int(identifier))
                .first()
            )
        return route

    def create_route(
        self,
        *,
        codigo: str,
        nombre: str,
        descripcion: str,
        tipo: str,
        duracion_minutos: int,
        fuente: str,
        verificada: bool,
        puntos: list[dict],
    ) -> RutaCatalogo:
        route = RutaCatalogo(
            codigo=codigo,
            nombre=nombre,
            descripcion=descripcion,
            tipo=tipo,
            duracion_minutos=duracion_minutos,
            fuente=fuente,
            verificada=verificada,
        )
        for idx, pt in enumerate(puntos, start=1):
            route.puntos.append(
                PuntoRutaCatalogo(
                    orden=idx,
                    codigo=pt["id"],
                    nombre=pt["name"],
                    minutos_desde_salida=pt["elapsedMinutes"],
                    latitud=pt["latitude"],
                    longitud=pt["longitude"],
                    elevacion_metros=pt.get("elevationMeters"),
                )
            )
        self.session.add(route)
        self.session.commit()
        self.session.refresh(route)
        return route

    def update_verification(self, route: RutaCatalogo, verificada: bool) -> RutaCatalogo:
        route.verificada = verificada
        self.session.commit()
        self.session.refresh(route)
        return route
