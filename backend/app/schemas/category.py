from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict

class CategoryBase(BaseModel):
    nombre: str
    descripcion: Optional[str] = None

class CategoryCreate(CategoryBase):
    pass

class CategoryUpdate(BaseModel):
    nombre: Optional[str] = None
    descripcion: Optional[str] = None

class CategoryResponse(CategoryBase):
    id: int
    fecha_creacion: datetime
    documentos_count: Optional[int] = 0

    model_config = ConfigDict(from_attributes=True)

