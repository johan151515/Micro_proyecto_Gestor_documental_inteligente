from datetime import datetime
from typing import Optional, List, Any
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
    ruta_archivo: str
    tipo_archivo: str
    tamano: int
    texto_extraido: Optional[str] = None
    usuario_id: int
    categoria_id: Optional[int] = None
    fecha_subida: datetime
    categoria: Optional[CategoryResponse] = None
    metadatos_ocr: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

class DocumentExtractionResponse(BaseModel):
    documento_id: int
    titulo: str
    paginas_procesadas: int
    texto_extraido: str
    caracteres: int
    requiere_ocr: bool = False
    mensaje: str

