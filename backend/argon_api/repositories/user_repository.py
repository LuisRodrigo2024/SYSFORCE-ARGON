"""Repositorio de usuarios."""
from __future__ import annotations

from sqlalchemy.orm import Session

from ..db.models import Usuario


class UserRepository:
    def __init__(self, session: Session):
        self.session = session

    def get_by_email(self, email: str) -> Usuario | None:
        return self.session.query(Usuario).filter(Usuario.email == email.lower().strip()).first()

    def get_by_id(self, user_id: int) -> Usuario | None:
        return self.session.get(Usuario, user_id)

    def list_all(self) -> list[Usuario]:
        return self.session.query(Usuario).order_by(Usuario.id.asc()).all()

    def create(self, *, email: str, full_name: str, password_hash: str, role: str = "operator") -> Usuario:
        user = Usuario(
            email=email.lower().strip(),
            full_name=full_name.strip(),
            password_hash=password_hash,
            role=role,
            is_active=True,
        )
        self.session.add(user)
        self.session.commit()
        self.session.refresh(user)
        return user
