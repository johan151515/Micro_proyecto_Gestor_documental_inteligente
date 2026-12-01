from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.database.base import Base

class Summary(Base):
    __tablename__ = "resumenes"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    documento_id = Column(Integer, ForeignKey("documentos.id", ondelete="CASCADE"), nullable=False, index=True)
    usuario_id = Column(Integer, ForeignKey("usuarios.id", ondelete="SET NULL"), nullable=True, index=True)
    resumen = Column(Text, nullable=False)
    modelo_ia = Column(String(100), default="gemini-1.5-flash", nullable=False)
    estado = Column(String(50), default="completado", nullable=False)  # completado | pendiente | fallido
    fecha_generacion = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relaciones
    documento = relationship("Document", back_populates="resumenes")
    usuario_solicitante = relationship("User", back_populates="resumenes")

    def __repr__(self):
        return f"<Summary id={self.id} doc_id={self.documento_id} modelo='{self.modelo_ia}'>"
