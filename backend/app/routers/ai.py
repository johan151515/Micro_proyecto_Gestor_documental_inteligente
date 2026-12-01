from datetime import datetime, timezone
from typing import Any, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from app.core.rate_limit import rate_limit_ai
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
from app.services.ai_service import (
    ExternalAIProviderError,
    answer_document_question,
    cross_document_synthesis,
    generate_document_summary,
    is_ai_configured,
)
from app.services.audit_service import record_audit_event

router = APIRouter(prefix="/ai", tags=["Inteligencia Artificial y Resúmenes"])

@router.get("/status")
def get_ai_status():
    return {
        "gemini_configured": is_ai_configured(),
        "model": "gemini-1.5-flash",
        "provider": "google-gemini",
        "fallback_available": True
    }

@router.get("/summaries", response_model=List[SummaryResponse])
def list_recent_summaries(
    limit: int = 10,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    """Consulta los resúmenes recientes autorizados para el Dashboard."""
    query = (
        db.query(Summary)
        .join(Document, Summary.documento_id == Document.id)
        .filter(Document.is_deleted.is_(False))
    )
    if current_user.rol != "ADMINISTRADOR":
        query = query.filter(Document.usuario_id == current_user.id)
    summaries = query.order_by(Summary.fecha_generacion.desc()).limit(min(limit, 50)).all()
    return [
        SummaryResponse(
            id=s.id,
            documento_id=s.documento_id,
            usuario_id=s.usuario_id,
            documento_titulo=s.documento.titulo if s.documento else f"Documento #{s.documento_id}",
            resumen=s.resumen,
            modelo_ia=s.modelo_ia,
            estado=s.estado,
            fecha_generacion=s.fecha_generacion,
        )
        for s in summaries
    ]

@router.post(
    "/documents/{document_id}/summarize",
    response_model=SummaryResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit_ai)],
)
@router.post(
    "/summarize/{document_id}",
    response_model=SummaryResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit_ai)],
)
async def create_document_summary(
    document_id: int,
    request: Request,
    payload: Optional[SummaryCreate] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    """Genera un resumen estructurado mediante IA sin bloquear el event loop y lo persiste en PostgreSQL."""
    def _load_doc():
        doc = db.query(Document).filter(Document.id == document_id, Document.is_deleted.is_(False)).first()
        if not doc:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Documento no encontrado.")
        check_document_access(doc, current_user)
        if not doc.texto_extraido or not doc.texto_extraido.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="El documento no tiene texto extraído. Ejecute primero la extracción de texto (/extract)."
            )
        return doc.id, doc.titulo, doc.texto_extraido

    doc_id, doc_title, doc_text = await run_in_threadpool(_load_doc)

    custom_prompt = payload.prompt_personalizado if payload else None
    try:
        ai_result = await generate_document_summary(
            title=doc_title,
            text_content=doc_text,
            custom_prompt=custom_prompt
        )
    except ExternalAIProviderError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc

    def _save_summary():
        summary_record = Summary(
            documento_id=doc_id,
            usuario_id=current_user.id,
            resumen=ai_result["resumen"],
            modelo_ia=ai_result["modelo_ia"],
            estado=ai_result["estado"]
        )
        db.add(summary_record)
        db.commit()
        db.refresh(summary_record)
        record_audit_event(
            db=db,
            accion="SUMMARIZE_DOC",
            entidad="resumenes",
            usuario_id=current_user.id,
            entidad_id=doc_id,
            detalle=f"Resumen generado con modelo {ai_result['modelo_ia']}",
            request=request,
        )
        return SummaryResponse(
            id=summary_record.id,
            documento_id=summary_record.documento_id,
            usuario_id=summary_record.usuario_id,
            documento_titulo=doc_title,
            resumen=summary_record.resumen,
            modelo_ia=summary_record.modelo_ia,
            estado=summary_record.estado,
            fecha_generacion=summary_record.fecha_generacion,
            structured_summary=ai_result.get("structured_summary"),
        )

    return await run_in_threadpool(_save_summary)

@router.get("/documents/{document_id}/summaries", response_model=List[SummaryResponse])
def get_document_summaries(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    """Consulta el historial de resúmenes generados para un documento."""
    document = db.query(Document).filter(Document.id == document_id, Document.is_deleted.is_(False)).first()
    if not document:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Documento no encontrado.")
    check_document_access(document, current_user)

    return db.query(Summary).filter(Summary.documento_id == document_id).order_by(Summary.fecha_generacion.desc()).all()

@router.post(
    "/documents/{document_id}/ask",
    response_model=QAResponse,
    dependencies=[Depends(rate_limit_ai)],
)
async def ask_document_question_endpoint(
    document_id: int,
    qa_in: QARequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    """Formula una pregunta sobre el texto de un documento y obtiene respuesta basada en su contenido."""
    def _load_doc():
        doc = db.query(Document).filter(Document.id == document_id).first()
        if not doc:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Documento no encontrado.")
        check_document_access(doc, current_user)
        return doc.id, doc.titulo, (doc.texto_extraido or doc.descripcion or doc.titulo)

    doc_id, doc_title, text_to_query = await run_in_threadpool(_load_doc)

    answer = await answer_document_question(
        title=doc_title,
        text_content=text_to_query,
        question=qa_in.pregunta
    )

    await run_in_threadpool(
        record_audit_event,
        db,
        "ASK_DOC_AI",
        "documentos",
        current_user.id,
        doc_id,
        f"Pregunta IA sobre '{doc_title}'",
        request,
    )

    return QAResponse(
        documento_id=doc_id,
        pregunta=qa_in.pregunta,
        respuesta=answer,
        modelo_ia="gemini-1.5-flash" if is_ai_configured() else "extractor-analitico-local",
        fecha=datetime.now(timezone.utc)
    )

@router.post(
    "/synthesize",
    response_model=CrossDocSynthesisResponse,
    dependencies=[Depends(rate_limit_ai)],
)
async def synthesize_multiple_documents(
    payload: CrossDocSynthesisRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    """Genera una síntesis narrativa cruzada analizando múltiples documentos en conjunto."""
    if not payload.document_ids:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Debe seleccionar al menos un documento.")

    def _load_docs():
        docs = db.query(Document).filter(Document.id.in_(payload.document_ids)).all()
        for d in docs:
            check_document_access(d, current_user)
        return [
            {
                "id": d.id,
                "title": d.titulo,
                "schemaName": d.categoria.nombre if d.categoria else "General",
                "summary": d.descripcion or (d.texto_extraido[:300] if d.texto_extraido else d.titulo),
                "fields": [{"key": "titulo", "label": "Título", "value": d.titulo, "confidence": 98.0}],
            }
            for d in docs
        ]

    doc_dicts = await run_in_threadpool(_load_docs)
    ai_syn = await cross_document_synthesis(documents=doc_dicts, mode=payload.mode, custom_prompt=payload.custom_prompt)

    findings_list = []
    for kf in ai_syn.get("keyFindings", []):
        if isinstance(kf, dict):
            findings_list.append(f"{kf.get('title', 'Hallazgo')}: {kf.get('detail', '')}")
        else:
            findings_list.append(str(kf))

    await run_in_threadpool(
        record_audit_event,
        db,
        "SYNTHESIZE_AI",
        "documentos",
        current_user.id,
        None,
        f"Síntesis cruzada de {len(doc_dicts)} documento(s)",
        request,
    )

    return CrossDocSynthesisResponse(
        headline=ai_syn.get("headline", f"Síntesis Ejecutiva Consolidada ({len(doc_dicts)} documentos)"),
        executiveBrief=ai_syn.get("executiveBrief", "Síntesis completada con éxito."),
        keyFindings=findings_list if findings_list else [f"Documento '{d['title']}' indexado." for d in doc_dicts],
        actionItems=ai_syn.get("recommendedActions", ["Revisión de bitácora completada."]),
        generatedAt=datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        documentIds=payload.document_ids
    )
