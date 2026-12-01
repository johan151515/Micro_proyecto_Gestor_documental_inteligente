from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field


class DocumentSummarySchema(BaseModel):
    """Contrato JSON estricto para síntesis ejecutiva IA (SRS RNF-DIS-02)."""

    executive_summary: str = Field(..., min_length=1)
    key_points: List[str] = Field(default_factory=list)
    language: str = Field(default="es", min_length=2, max_length=10)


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
    documento_titulo: Optional[str] = None
    fecha_generacion: datetime
    structured_summary: Optional[DocumentSummarySchema] = None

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
