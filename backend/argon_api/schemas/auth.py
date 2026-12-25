"""DTOs de autenticación, registro y perfil de usuario."""
from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, Field


class LoginRequest(BaseModel):
    email: EmailStr = Field(examples=["operador@argon.pe"])
    password: str = Field(min_length=6, max_length=128, examples=["ArgonOperador#2026"])


class RegisterRequest(BaseModel):
    email: EmailStr = Field(examples=["guia@cordillera.pe"])
    fullName: str = Field(min_length=2, max_length=160, examples=["Guía Cordillera Blanca"])
    password: str = Field(min_length=8, max_length=128, examples=["MiClaveSegura#2026"])


class UserOut(BaseModel):
    id: int
    email: str
    fullName: str
    role: Literal["admin", "operator"]
    isActive: bool
    createdAt: datetime


class TokenResponse(BaseModel):
    accessToken: str
    tokenType: Literal["bearer"] = "bearer"
    expiresIn: int
    user: UserOut
