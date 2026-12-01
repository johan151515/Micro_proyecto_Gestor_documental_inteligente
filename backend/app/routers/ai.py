from datetime import datetime, timezone
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.dependencies.authentication import get_current_user
from app.models.document import Document
from app.models.summary import Summary
from app.models.user import User
from app.routers.documents import check_document_access
from app.schemas.summary import (
    CrossDocSynthesisRequest,
    CrossDocSynthesisResponse,
    QARequest,
    QAResponse,
    SummaryCreate,
    SummaryResponse,
)
from app.services.ai_service import answer_document_question, generate_document_summary, cross_document_synthesis

router = APIRouter(prefix="/ai", tags=["Inteligencia Artificial y Resúmenes"])

@router.get("/status")
def get_ai_status():
    from app.services.ai_service import is_ai_configured
    return {
        "gemini_configured": is_ai_configured(),
        "model": "gemini-1.5-flash",
        "provider": "google-gemini",
        "fallback_available": True
    }

@router.post("/documents/{document_id}/summarize", response_model=SummaryResponse, status_code=status.HTTP_201_CREATED)
@router.post("/summarize/{document_id}", response_model=SummaryResponse, status_code=status.HTTP_201_CREATED)
async def create_document_summary(
    document_id: int,
    payload: Optional[SummaryCreate] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    """Genera un resumen estructurado mediante IA y lo persiste en PostgreSQL."""
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Documento no encontrado.")
    check_document_access(document, current_user)

    if not document.texto_extraido or not document.texto_extraido.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El documento no tiene texto extraído. Ejecute primero la extracción de texto (/extract)."
        )

    custom_prompt = payload.prompt_personalizado if payload else None
    ai_result = await generate_document_summary(
        title=document.titulo,
        text_content=document.texto_extraido,
        custom_prompt=custom_prompt
    )

    summary_record = Summary(
        documento_id=document.id,
        usuario_id=current_user.id,
        resumen=ai_result["resumen"],
        modelo_ia=ai_result["modelo_ia"],
        estado=ai_result["estado"]
    )
    db.add(summary_record)
    db.commit()
    db.refresh(summary_record)
    return summary_record

@router.get("/documents/{document_id}/summaries", response_model=List[SummaryResponse])
def get_document_summaries(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    """Consulta el historial de resúmenes generados para un documento."""
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Documento no encontrado.")
    check_document_access(document, current_user)

    return db.query(Summary).filter(Summary.documento_id == document_id).order_by(Summary.fecha_generacion.desc()).all()

@router.post("/documents/{document_id}/ask", response_model=QAResponse)
async def ask_document_question_endpoint(
    document_id: int,
    qa_in: QARequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    """Formula una pregunta sobre el texto de un documento y obtiene respuesta basada en su contenido."""
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Documento no encontrado.")
    check_document_access(document, current_user)

    text_to_query = document.texto_extraido or document.descripcion or document.titulo
    answer = await answer_document_question(
        title=document.titulo,
        text_content=text_to_query,
        question=qa_in.pregunta
    )

    return QAResponse(
        documento_id=document.id,
        pregunta=qa_in.pregunta,
        respuesta=answer,
        modelo_ia="gemini-1.5-flash",
        fecha=datetime.now(timezone.utc)
    )

@router.post("/synthesize", response_model=CrossDocSynthesisResponse)
async def synthesize_multiple_documents(
    payload: CrossDocSynthesisRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    """Genera una síntesis narrativa cruzada analizando múltiples documentos en conjunto."""
    if not payload.document_ids:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Debe seleccionar al menos un documento.")

    docs = db.query(Document).filter(Document.id.in_(payload.document_ids)).all()
    for d in docs:
        check_document_access(d, current_user)

    doc_dicts = [
        {
            "id": d.id,
            "title": d.titulo,
            "schemaName": d.categoria.nombre if d.categoria else "General",
            "summary": d.descripcion or (d.texto_extraido[:300] if d.texto_extraido else d.titulo),
            "fields": [{"key": "titulo", "label": "Título", "value": d.titulo, "confidence": 98.0}],
        }
        for d in docs
    ]
    ai_syn = await cross_document_synthesis(documents=doc_dicts, mode=payload.mode, custom_prompt=payload.custom_prompt)

    findings_list = []
    for kf in ai_syn.get("keyFindings", []):
        if isinstance(kf, dict):
            findings_list.append(f"{kf.get('title', 'Hallazgo')}: {kf.get('detail', '')}")
        else:
            findings_list.append(str(kf))

    return CrossDocSynthesisResponse(
        headline=ai_syn.get("headline", f"Síntesis Ejecutiva Consolidada ({len(docs)} documentos)"),
        executiveBrief=ai_syn.get("executiveBrief", "Síntesis completada con éxito."),
        keyFindings=findings_list if findings_list else [f"Documento '{d.titulo}' indexado." for d in docs],
        actionItems=ai_syn.get("recommendedActions", ["Revisión de bitácora completada."]),
        generatedAt=datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        documentIds=payload.document_ids
    )

