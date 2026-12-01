from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserBase(BaseModel):
    nombre: str = Field(..., min_length=2, max_length=150)
    correo: EmailStr

class UserCreate(UserBase):
    password: str = Field(..., min_length=8, max_length=128)
    rol: Optional[str] = "USUARIO"

class UserUpdate(BaseModel):
    nombre: Optional[str] = Field(None, min_length=2, max_length=150)
    correo: Optional[EmailStr] = None
    password: Optional[str] = Field(None, min_length=8, max_length=128)
    rol: Optional[str] = None
    activo: Optional[bool] = None

class UserResponse(UserBase):
    id: int
    rol: str
    activo: bool
    fecha_creacion: datetime
    fecha_actualizacion: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)

class UserLogin(BaseModel):
    correo: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class TokenPayload(BaseModel):
    sub: Optional[str] = None
    role: Optional[str] = None
    exp: Optional[int] = None
