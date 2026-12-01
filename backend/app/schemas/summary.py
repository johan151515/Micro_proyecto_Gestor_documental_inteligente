from datetime import datetime
from typing import Optional, List, Any
from pydantic import BaseModel, ConfigDict

class SummaryBase(BaseModel):
    resumen: str
    modelo_ia: str = "gemini-1.5-flash"
    estado: str = "completado"

class SummaryCreate(BaseModel):
    documento_id: int
    prompt_personalizado: Optional[str] = None

class SummaryResponse(SummaryBase):
    id: int
    documento_id: int
    usuario_id: Optional[int] = None
    fecha_generacion: datetime

    model_config = ConfigDict(from_attributes=True)

class QARequest(BaseModel):
    documento_id: int
    pregunta: str

class QAResponse(BaseModel):
    documento_id: int
    pregunta: str
    respuesta: str
    modelo_ia: str
    fecha: datetime

class CrossDocSynthesisRequest(BaseModel):
    document_ids: List[int]
    mode: str = "executive"  # executive | discrepancy | financial
    custom_prompt: Optional[str] = None

class CrossDocSynthesisResponse(BaseModel):
    headline: str
    executiveBrief: str
    keyFindings: List[str]
    actionItems: List[str]
    generatedAt: str
    documentIds: List[int]
