import os
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.dependencies.authentication import get_current_user
from app.models.category import Category
from app.models.document import Document
from app.models.user import User
from app.schemas.document import DocumentExtractionResponse, DocumentResponse, DocumentUpdate
from app.services.document_service import delete_physical_file, save_upload_file
from app.services.extraction_service import extract_text_from_pdf

router = APIRouter(prefix="/documents", tags=["Documentos"])

def check_document_access(document: Document, current_user: User):
    """Verifica si el usuario tiene acceso al documento (es propietario o ADMINISTRADOR)."""
    if current_user.rol != "ADMINISTRADOR" and document.usuario_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No tienes permiso para acceder a este documento."
        )

@router.post("", response_model=DocumentResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    titulo: str = Form(...),
    descripcion: Optional[str] = Form(None),
    categoria_id: Optional[int] = Form(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    """
    Sube un archivo (PDF o imagen), valida tamaño y tipo, lo guarda en disco y registra en PostgreSQL.
    """
    # Validar categoría si fue provista
    if categoria_id:
        cat = db.query(Category).filter(Category.id == categoria_id).first()
        if not cat:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Categoría con id {categoria_id} no encontrada."
            )

    content = await file.read()
    orig_name, stored_path, size_bytes, sha256_hash = save_upload_file(file, content)

    # Si es un PDF, intentar extraer texto inmediatamente
    texto_extraido = None
    if orig_name.lower().endswith(".pdf"):
        try:
            extraction_result = extract_text_from_pdf(stored_path)
            texto_extraido = extraction_result.get("texto_extraido")
        except Exception:
            texto_extraido = None

    document = Document(
        titulo=titulo.strip() or orig_name,
        descripcion=descripcion.strip() if descripcion else None,
        nombre_archivo=orig_name,
        ruta_archivo=stored_path,
        tipo_archivo=file.content_type or "application/octet-stream",
        tamano=size_bytes,
        texto_extraido=texto_extraido,
        usuario_id=current_user.id,
        categoria_id=categoria_id
    )

    db.add(document)
    db.commit()
    db.refresh(document)
    return document

@router.get("", response_model=List[DocumentResponse])
def list_documents(
    skip: int = 0,
    limit: int = 100,
    categoria_id: Optional[int] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    """
    Lista los documentos autorizados.
    Un usuario estándar solo ve sus propios documentos. El ADMINISTRADOR ve todos.
    """
    query = db.query(Document)
    if current_user.rol != "ADMINISTRADOR":
        query = query.filter(Document.usuario_id == current_user.id)

    if categoria_id:
        query = query.filter(Document.categoria_id == categoria_id)

    return query.order_by(Document.fecha_subida.desc()).offset(skip).limit(limit).all()

@router.get("/{document_id}", response_model=DocumentResponse)
def get_document(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    """Consulta los metadatos de un documento por su ID."""
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Documento no encontrado.")
    check_document_access(document, current_user)
    return document

@router.put("/{document_id}", response_model=DocumentResponse)
def update_document(
    document_id: int,
    doc_in: DocumentUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    """Actualiza título, descripción o categoría de un documento."""
    document = db.query(Document).filter(Document.id == document_id).first()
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
    return document

@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Elimina el registro de un documento y su archivo físico del almacenamiento."""
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Documento no encontrado.")
    check_document_access(document, current_user)

    file_path = document.ruta_archivo
    db.delete(document)
    db.commit()

    # Eliminar físicamente del servidor
    delete_physical_file(file_path)
    return None

@router.get("/{document_id}/download")
def download_document(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Descarga el archivo físico del documento si el usuario está autorizado."""
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Documento no encontrado.")
    check_document_access(document, current_user)

    if not os.path.exists(document.ruta_archivo):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="El archivo físico asociado no se encuentra en el servidor."
        )

    return FileResponse(
        path=document.ruta_archivo,
        filename=document.nombre_archivo,
        media_type=document.tipo_archivo or "application/octet-stream"
    )

@router.post("/{document_id}/extract", response_model=DocumentExtractionResponse)
def extract_document_text(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    """Extrae texto real de un documento PDF con PyMuPDF y lo almacena en la base de datos."""
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Documento no encontrado.")
    check_document_access(document, current_user)

    if not document.nombre_archivo.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La extracción de texto con PyMuPDF está disponible únicamente para documentos PDF."
        )

    extraction = extract_text_from_pdf(document.ruta_archivo)
    document.texto_extraido = extraction["texto_extraido"]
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

