from sqlalchemy import Column, Integer, String, Boolean, DateTime, func
from sqlalchemy.orm import relationship
from app.database.base import Base

class User(Base):
    __tablename__ = "usuarios"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    nombre = Column(String(100), nullable=False)
    correo = Column(String(150), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    rol = Column(String(20), default="USUARIO", nullable=False)  # ADMINISTRADOR | USUARIO
    activo = Column(Boolean, default=True, nullable=False)
    fecha_creacion = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    fecha_actualizacion = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=True)

    # Relaciones
    documentos = relationship("Document", back_populates="usuario", cascade="all, delete-orphan")
    categorias = relationship("Category", back_populates="usuario_propietario")
    resumenes = relationship("Summary", back_populates="usuario_solicitante")

    def __repr__(self):
        return f"<User id={self.id} correo='{self.correo}' rol='{self.rol}'>"
