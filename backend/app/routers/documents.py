import os
import threading
from typing import Any, List, Optional

from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    Request,
    Response,
    UploadFile,
    status,
)
from fastapi.responses import FileResponse
from sqlalchemy import func, or_, text
from sqlalchemy.orm import Session

from app.database.connection import SessionLocal, get_db
from app.dependencies.authentication import get_current_user
from app.models.category import Category
from app.models.document import Document
from app.models.user import User
from app.schemas.document import DocumentExtractionResponse, DocumentResponse, DocumentUpdate
from app.services.audit_service import record_audit_event
from app.services.document_service import delete_physical_file, save_upload_file
from app.services.extraction_service import extract_text_from_file

router = APIRouter(prefix="/documents", tags=["Documentos"])
_OCR_WORKER_SEMAPHORE = threading.Semaphore(3)


def _run_background_extraction(document_id: int, stored_path: str, ext: str) -> None:
    """Worker asíncrono acotado (máx 3 procesos simultáneos) para extracción PyMuPDF/OCR."""
    with _OCR_WORKER_SEMAPHORE:
        db = SessionLocal()
        try:
            doc = db.query(Document).filter(Document.id == document_id).first()
            if not doc or doc.is_deleted:
                return
            doc.status = "processing"
            db.commit()

            try:
                result = extract_text_from_file(stored_path, ext)
                extracted = result.get("texto_extraido") or None
                msg = result.get("mensaje") or ""
                if msg.startswith("ENCRYPTED_PDF_NO_PASSWORD"):
                    doc.status = "failed"
                    doc.processing_error = msg
                    doc.metadatos_ocr = msg
                else:
                    doc.texto_extraido = extracted
                    doc.metadatos_ocr = msg or doc.metadatos_ocr
                    doc.processing_error = None
                    doc.status = "completed"
            except Exception as exc:
                doc.status = "failed"
                doc.processing_error = str(getattr(exc, "detail", exc))
                doc.metadatos_ocr = doc.processing_error
            db.commit()
        finally:
            db.close()

def check_document_access(document: Document, current_user: User):
    """Verifica si el usuario tiene acceso al documento (es propietario o ADMINISTRADOR)."""
    if current_user.rol != "ADMINISTRADOR" and document.usuario_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No tienes permiso para acceder a este documento."
        )

@router.post("", response_model=DocumentResponse, status_code=status.HTTP_202_ACCEPTED)
@router.post("/upload", response_model=DocumentResponse, status_code=status.HTTP_202_ACCEPTED)
async def upload_document(
    request: Request,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    titulo: Optional[str] = Form(None),
    descripcion: Optional[str] = Form(None),
    categoria_id: Optional[int] = Form(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    """
    Sube un archivo (PDF o imagen), valida magic bytes y tamaño, guarda en disco permanente
    con UUIDv4 y delega la extracción PyMuPDF/OCR a BackgroundTasks (HTTP 202 Accepted).
    """
    if not titulo or not titulo.strip():
        titulo = os.path.splitext(file.filename or "Documento")[0]

    if categoria_id and categoria_id > 0:
        cat = db.query(Category).filter(Category.id == categoria_id).first()
        if not cat:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Categoría con id {categoria_id} no encontrada."
            )
    else:
        categoria_id = None

    content = await file.read()
    orig_name, stored_path, size_bytes, sha256_hash = save_upload_file(file, content)
    unique_name = os.path.basename(stored_path)
    ext = os.path.splitext(orig_name)[1].lower() or ".pdf"

    document = Document(
        titulo=titulo.strip() or orig_name,
        descripcion=descripcion.strip() if descripcion else None,
        nombre_original=orig_name,
        nombre_interno=unique_name,
        ruta_archivo=stored_path,
        extension=ext,
        tipo_mime=file.content_type or "application/pdf",
        tamano=size_bytes,
        texto_extraido=None,
        metadatos_ocr=f"sha256:{sha256_hash}",
        status="pending",
        processing_error=None,
        is_deleted=False,
        usuario_id=current_user.id,
        categoria_id=categoria_id
    )

    db.add(document)
    db.commit()
    db.refresh(document)

    background_tasks.add_task(_run_background_extraction, document.id, stored_path, ext)

    record_audit_event(
        db=db,
        accion="UPLOAD_DOC",
        entidad="documentos",
        usuario_id=current_user.id,
        entidad_id=document.id,
        detalle=f"Subido '{document.nombre_original}' ({size_bytes} bytes, sha256:{sha256_hash[:12]})",
        request=request,
    )
    return document

@router.get("", response_model=List[DocumentResponse])
def list_documents(
    response: Response,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    categoria_id: Optional[int] = None,
    q: Optional[str] = Query(None, description="Búsqueda por título, nombre o texto Full-Text"),
    user_id: Optional[int] = Query(None, description="Filtrar por usuario (ADMINISTRADOR)"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    """
    Lista documentos autorizados no eliminados con paginación (máx 100 por página),
    filtros por categoría/usuario y búsqueda Full-Text Search (tsvector + índice GIN).
    """
    query = db.query(Document).filter(Document.is_deleted.is_(False))
    if current_user.rol != "ADMINISTRADOR":
        query = query.filter(Document.usuario_id == current_user.id)
    elif user_id:
        query = query.filter(Document.usuario_id == user_id)

    if categoria_id and categoria_id > 0:
        query = query.filter(Document.categoria_id == categoria_id)

    used_fts = False
    clean_q = q.strip() if q else ""
    if clean_q:
        dialect_name = db.bind.dialect.name if db.bind else "sqlite"
        if dialect_name == "postgresql" and len(clean_q) >= 3:
            # Usar búsqueda léxica Full-Text Search con índice GIN + ts_rank (SRS RNF-PER-01)
            ts_query = func.plainto_tsquery("spanish", clean_q)
            ts_vector = func.coalesce(
                text("documentos.search_vector"),
                func.to_tsvector(
                    "spanish",
                    func.concat(
                        func.coalesce(Document.titulo, ""), " ",
                        func.coalesce(Document.nombre_original, ""), " ",
                        func.coalesce(Document.texto_extraido, "")
                    )
                )
            )
            query = query.filter(ts_vector.op("@@")(ts_query))
            used_fts = True
        else:
            term = f"%{clean_q}%"
            query = query.filter(
                or_(
                    Document.titulo.ilike(term),
                    Document.nombre_original.ilike(term),
                    Document.descripcion.ilike(term)
                )
            )

    total_count = query.count()
    response.headers["X-Total-Count"] = str(total_count)

    if used_fts:
        ts_query = func.plainto_tsquery("spanish", clean_q)
        query = query.order_by(
            func.ts_rank(text("documentos.search_vector"), ts_query).desc(),
            Document.fecha_subida.desc()
        )
    else:
        query = query.order_by(Document.fecha_subida.desc())

    return query.offset(skip).limit(limit).all()

@router.get("/{document_id}", response_model=DocumentResponse)
def get_document(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    """Consulta los metadatos de un documento activo por su ID."""
    document = db.query(Document).filter(Document.id == document_id, Document.is_deleted.is_(False)).first()
    if not document:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Documento no encontrado.")
    check_document_access(document, current_user)
    return document

@router.put("/{document_id}", response_model=DocumentResponse)
def update_document(
    document_id: int,
    doc_in: DocumentUpdate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    """Actualiza título, descripción o categoría de un documento activo."""
    document = db.query(Document).filter(Document.id == document_id, Document.is_deleted.is_(False)).first()
    if not document:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Documento no encontrado.")
    check_document_access(document, current_user)

    if doc_in.titulo is not None:
        document.titulo = doc_in.titulo.strip()
    if doc_in.descripcion is not None:
        document.descripcion = doc_in.descripcion.strip()
    if doc_in.categoria_id is not None:
        if doc_in.categoria_id > 0:
            cat = db.query(Category).filter(Category.id == doc_in.categoria_id).first()
            if not cat:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Categoría no encontrada.")
            document.categoria_id = doc_in.categoria_id
        else:
            document.categoria_id = None

    db.commit()
    db.refresh(document)
    record_audit_event(
        db=db,
        accion="UPDATE_DOC",
        entidad="documentos",
        usuario_id=current_user.id,
        entidad_id=document.id,
        detalle=f"Metadatos actualizados para '{document.titulo}'",
        request=request,
    )
    return document

@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(
    document_id: int,
    request: Request,
    purge: bool = Query(False, description="Purga física definitiva (solo ADMINISTRADOR)"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Elimina lógicamente (soft-delete) un documento, o purga físicamente si purge=True."""
    document = db.query(Document).filter(Document.id == document_id, Document.is_deleted.is_(False)).first()
    if not document:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Documento no encontrado.")
    check_document_access(document, current_user)

    file_path = document.ruta_archivo
    deleted_name = document.nombre_original
    if purge and current_user.rol == "ADMINISTRADOR":
        db.delete(document)
        db.commit()
        delete_physical_file(file_path)
        action_detail = f"Purga física definitiva '{deleted_name}'"
    else:
        document.is_deleted = True
        db.commit()
        action_detail = f"Eliminación lógica (soft-delete) '{deleted_name}'"

    record_audit_event(
        db=db,
        accion="DELETE_DOC",
        entidad="documentos",
        usuario_id=current_user.id,
        entidad_id=document_id,
        detalle=action_detail,
        request=request,
    )
    return None

@router.get("/{document_id}/download")
def download_document(
    document_id: int,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Descarga el archivo físico del documento si el usuario está autorizado."""
    document = db.query(Document).filter(Document.id == document_id, Document.is_deleted.is_(False)).first()
    if not document:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Documento no encontrado.")
    check_document_access(document, current_user)

    if not os.path.exists(document.ruta_archivo):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="El archivo físico asociado no se encuentra en el servidor."
        )

    record_audit_event(
        db=db,
        accion="DOWNLOAD_DOC",
        entidad="documentos",
        usuario_id=current_user.id,
        entidad_id=document.id,
        detalle=f"Descarga de '{document.nombre_original}'",
        request=request,
    )
    return FileResponse(
        path=document.ruta_archivo,
        filename=document.nombre_original,
        media_type=document.tipo_mime or "application/pdf"
    )

@router.post("/{document_id}/extract", response_model=DocumentExtractionResponse)
def extract_document_text(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    """Extrae texto real de un documento (PDF o imagen) con PyMuPDF/OCR y lo guarda en PostgreSQL."""
    document = db.query(Document).filter(Document.id == document_id, Document.is_deleted.is_(False)).first()
    if not document:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Documento no encontrado.")
    check_document_access(document, current_user)

    extraction = extract_text_from_file(document.ruta_archivo, document.extension)
    document.texto_extraido = extraction["texto_extraido"]
    document.metadatos_ocr = extraction["mensaje"]
    if extraction["mensaje"].startswith("ENCRYPTED_PDF_NO_PASSWORD"):
        document.status = "failed"
        document.processing_error = extraction["mensaje"]
    else:
        document.status = "completed"
        document.processing_error = None
    db.commit()
    db.refresh(document)

    return DocumentExtractionResponse(
        documento_id=document.id,
        titulo=document.titulo,
        paginas_procesadas=extraction["paginas_procesadas"],
        texto_extraido=extraction["texto_extraido"],
        caracteres=extraction["caracteres"],
        requiere_ocr=extraction["requiere_ocr"],
        mensaje=extraction["mensaje"]
    )
