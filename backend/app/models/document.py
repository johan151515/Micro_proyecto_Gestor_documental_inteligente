from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.database.base import Base

class Document(Base):
    __tablename__ = "documentos"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    titulo = Column(String(200), index=True, nullable=False)
    descripcion = Column(String(500), nullable=True)
    nombre_archivo = Column(String(255), nullable=False)
    ruta_archivo = Column(String(500), nullable=False)
    tipo_archivo = Column(String(100), nullable=False)
    tamano = Column(Integer, nullable=False)  # Tamaño en bytes
    texto_extraido = Column(Text, nullable=True)
    usuario_id = Column(Integer, ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False, index=True)
    categoria_id = Column(Integer, ForeignKey("categorias.id", ondelete="SET NULL"), nullable=True, index=True)
    fecha_subida = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    
    # Campo para almacenar metadatos enriquecidos de OCR (campos, bounding boxes, score) para compatibilidad con la UI
    metadatos_ocr = Column(Text, nullable=True)

    # Relaciones
    usuario = relationship("User", back_populates="documentos")
    categoria = relationship("Category", back_populates="documentos")
    resumenes = relationship("Summary", back_populates="documento", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Document id={self.id} titulo='{self.titulo}' archivo='{self.nombre_archivo}'>"

