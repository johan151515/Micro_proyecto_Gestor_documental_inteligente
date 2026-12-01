from datetime import datetime
from typing import TYPE_CHECKING, Optional

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base

if TYPE_CHECKING:
    from app.models.document import Document
    from app.models.user import User


class Summary(Base):
    __tablename__ = "resumenes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True, autoincrement=True)
    documento_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("documentos.id", ondelete="CASCADE"), nullable=False, index=True
    )
    usuario_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("usuarios.id", ondelete="SET NULL"), nullable=True, index=True
    )
    resumen: Mapped[str] = mapped_column(Text, nullable=False)
    modelo_ia: Mapped[str] = mapped_column(String(100), default="gemini-1.5-flash", nullable=False)
    estado: Mapped[str] = mapped_column(String(50), default="completado", nullable=False)
    fecha_generacion: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relaciones
    documento: Mapped["Document"] = relationship("Document", back_populates="resumenes")
    usuario_solicitante: Mapped[Optional["User"]] = relationship("User", back_populates="resumenes")

    def __repr__(self) -> str:
        return f"<Summary id={self.id} doc_id={self.documento_id} modelo='{self.modelo_ia}'>"
