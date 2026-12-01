from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class AuditLogResponse(BaseModel):
    id: int
    usuario_id: Optional[int] = None
    usuario_correo: Optional[str] = None
    accion: str
    entidad: str
    entidad_id: Optional[int] = None
    detalle: Optional[str] = None
    ip_address: Optional[str] = None
    fecha_creacion: datetime

    model_config = ConfigDict(from_attributes=True)
