import hashlib
import os
import uuid
from typing import Tuple

from fastapi import HTTPException, UploadFile, status

from app.core.config import settings

ALLOWED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg"}

MAGIC_SIGNATURES = {
    ".pdf": (b"%PDF-",),
    ".png": (b"\x89PNG\r\n\x1a\n",),
    ".jpg": (b"\xff\xd8\xff",),
    ".jpeg": (b"\xff\xd8\xff",),
}

def validate_file(file: UploadFile) -> Tuple[str, str]:
    """Valida la extensión permitida del archivo."""
    raw_name = os.path.basename(file.filename or "archivo_desconocido")
    _, ext = os.path.splitext(raw_name)
    ext = ext.lower()

    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Extensión no permitida '{ext}'. Formatos soportados: {', '.join(sorted(ALLOWED_EXTENSIONS))}"
        )
    return raw_name, ext

def validate_magic_bytes(content: bytes, ext: str) -> None:
    """Verifica la firma binaria real (magic numbers) para prevenir archivos renombrados maliciosamente."""
    signatures = MAGIC_SIGNATURES.get(ext)
    if not signatures:
        return
    if not any(content.startswith(sig) for sig in signatures):
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=(
                f"El contenido binario del archivo no corresponde a un formato válido '{ext}'. "
                f"Archivo rechazado por seguridad."
            ),
        )

def save_upload_file(file: UploadFile, content: bytes) -> Tuple[str, str, int, str]:
    """
    Valida extensión, tamaño y magic bytes; guarda físicamente el archivo con nombre UUIDv4.
    Retorna: (nombre_original, ruta_archivo, tamano_bytes, sha256_hash)
    """
    filename, ext = validate_file(file)
    size_bytes = len(content)

    if size_bytes == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El archivo está vacío. Seleccione un documento válido con contenido."
        )

    max_bytes = settings.MAX_FILE_SIZE_MB * 1024 * 1024
    if size_bytes > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=f"El archivo excede el tamaño máximo permitido de {settings.MAX_FILE_SIZE_MB} MB."
        )

    validate_magic_bytes(content, ext)

    sha256_hash = hashlib.sha256(content).hexdigest()
    unique_name = f"{uuid.uuid4().hex}_{filename}"
    target_path = os.path.join(settings.upload_path, unique_name)

    with open(target_path, "wb") as f:
        f.write(content)

    return filename, target_path, size_bytes, sha256_hash

def delete_physical_file(file_path: str):
    """Elimina el archivo físico del disco si existe."""
    if file_path and os.path.exists(file_path):
        try:
            os.remove(file_path)
        except OSError:
            pass
