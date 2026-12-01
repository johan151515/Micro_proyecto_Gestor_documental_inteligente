from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.database.base import Base

class Document(Base):
    __tablename__ = "documentos"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    titulo = Column(String(200), index=True, nullable=False)
    descripcion = Column(String(500), nullable=True)
    nombre_original = Column(String(255), nullable=False)
    nombre_interno = Column(String(255), nullable=False)
    ruta_archivo = Column(String(500), nullable=False)
    extension = Column(String(20), nullable=False, default=".pdf")
    tipo_mime = Column(String(100), nullable=False, default="application/pdf")
    tamano = Column(Integer, nullable=False)  # En bytes
    texto_extraido = Column(Text, nullable=True)
    metadatos_ocr = Column(Text, nullable=True)
    categoria_id = Column(Integer, ForeignKey("categorias.id", ondelete="SET NULL"), nullable=True, index=True)
    usuario_id = Column(Integer, ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False, index=True)
    fecha_subida = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    fecha_actualizacion = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=True)

    # Compatibilidad con accesos a atributos 'nombre_archivo' y 'tipo_archivo'
    @property
    def nombre_archivo(self) -> str:
        return self.nombre_original

    @nombre_archivo.setter
    def nombre_archivo(self, value: str):
        self.nombre_original = value

    @property
    def tipo_archivo(self) -> str:
        return self.tipo_mime

    @tipo_archivo.setter
    def tipo_archivo(self, value: str):
        self.tipo_mime = value

    # Relaciones
    usuario = relationship("User", back_populates="documentos")
    categoria = relationship("Category", back_populates="documentos")
    resumenes = relationship("Summary", back_populates="documento", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Document id={self.id} titulo='{self.titulo}' archivo='{self.nombre_original}'>"
