from datetime import datetime
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text, func, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base

if TYPE_CHECKING:
    from app.models.category import Category
    from app.models.summary import Summary
    from app.models.user import User


class Document(Base):
    __tablename__ = "documentos"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True, autoincrement=True)
    titulo: Mapped[str] = mapped_column(String(200), index=True, nullable=False)
    descripcion: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    nombre_original: Mapped[str] = mapped_column(String(255), nullable=False)
    nombre_interno: Mapped[str] = mapped_column(String(255), nullable=False)
    ruta_archivo: Mapped[str] = mapped_column(String(500), nullable=False)
    extension: Mapped[str] = mapped_column(String(20), nullable=False, default=".pdf")
    tipo_mime: Mapped[str] = mapped_column(String(100), nullable=False, default="application/pdf")
    tamano: Mapped[int] = mapped_column(Integer, nullable=False)
    texto_extraido: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    metadatos_ocr: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="completed", server_default="completed", index=True
    )
    processing_error: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_deleted: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false"), index=True
    )
    categoria_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("categorias.id", ondelete="SET NULL"), nullable=True, index=True
    )
    usuario_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False, index=True
    )
    fecha_subida: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    fecha_actualizacion: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=True
    )

    @property
    def nombre_archivo(self) -> str:
        return self.nombre_original

    @nombre_archivo.setter
    def nombre_archivo(self, value: str) -> None:
        self.nombre_original = value

    @property
    def tipo_archivo(self) -> str:
        return self.tipo_mime

    @tipo_archivo.setter
    def tipo_archivo(self, value: str) -> None:
        self.tipo_mime = value

    # Relaciones
    usuario: Mapped["User"] = relationship("User", back_populates="documentos")
    categoria: Mapped[Optional["Category"]] = relationship("Category", back_populates="documentos")
    resumenes: Mapped[List["Summary"]] = relationship(
        "Summary", back_populates="documento", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<Document id={self.id} titulo='{self.titulo}' archivo='{self.nombre_original}'>"
