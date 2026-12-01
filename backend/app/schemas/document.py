from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict

from app.schemas.category import CategoryResponse


class DocumentBase(BaseModel):
    titulo: str
    descripcion: Optional[str] = None
    categoria_id: Optional[int] = None

class DocumentCreate(DocumentBase):
    pass

class DocumentUpdate(BaseModel):
    titulo: Optional[str] = None
    descripcion: Optional[str] = None
    categoria_id: Optional[int] = None

class DocumentResponse(BaseModel):
    id: int
    titulo: str
    descripcion: Optional[str] = None
    nombre_archivo: str
    nombre_original: Optional[str] = None
    nombre_interno: Optional[str] = None
    ruta_archivo: str
    extension: Optional[str] = ".pdf"
    tipo_mime: Optional[str] = "application/pdf"
    tipo_archivo: str
    tamano: int
    texto_extraido: Optional[str] = None
    usuario_id: int
    categoria_id: Optional[int] = None
    fecha_subida: datetime
    fecha_actualizacion: Optional[datetime] = None
    categoria: Optional[CategoryResponse] = None
    metadatos_ocr: Optional[str] = None
    status: str = "completed"
    processing_error: Optional[str] = None
    is_deleted: bool = False

    model_config = ConfigDict(from_attributes=True)

class DocumentExtractionResponse(BaseModel):
    documento_id: int
    titulo: str
    paginas_procesadas: int
    texto_extraido: str
    caracteres: int
    requiere_ocr: bool = False
    mensaje: str
