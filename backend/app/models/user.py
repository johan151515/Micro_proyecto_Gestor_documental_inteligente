from datetime import datetime
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import Boolean, DateTime, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base

if TYPE_CHECKING:
    from app.models.category import Category
    from app.models.document import Document
    from app.models.summary import Summary


class User(Base):
    __tablename__ = "usuarios"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True, autoincrement=True)
    nombre: Mapped[str] = mapped_column(String(100), nullable=False)
    correo: Mapped[str] = mapped_column(String(150), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    rol: Mapped[str] = mapped_column(String(20), default="USUARIO", nullable=False)
    activo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    fecha_creacion: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    fecha_actualizacion: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=True
    )

    # Relaciones
    documentos: Mapped[List["Document"]] = relationship(
        "Document", back_populates="usuario", cascade="all, delete-orphan"
    )
    categorias: Mapped[List["Category"]] = relationship("Category", back_populates="usuario_propietario")
    resumenes: Mapped[List["Summary"]] = relationship("Summary", back_populates="usuario_solicitante")

    def __repr__(self) -> str:
        return f"<User id={self.id} correo='{self.correo}' rol='{self.rol}'>"
