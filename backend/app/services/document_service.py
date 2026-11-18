import os
import uuid
import hashlib
from typing import Tuple
from fastapi import UploadFile, HTTPException, status
from app.core.config import settings

ALLOWED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg"}

def validate_file(file: UploadFile) -> Tuple[str, str]:
    """Valida la extensión y tipo de archivo."""
    filename = file.filename or "archivo_desconocido"
    _, ext = os.path.splitext(filename)
    ext = ext.lower()

    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Extensión no permitida '{ext}'. Formatos soportados: {', '.join(ALLOWED_EXTENSIONS)}"
        )
    return filename, ext

def save_upload_file(file: UploadFile, content: bytes) -> Tuple[str, str, int, str]:
    """
    Guarda el archivo físicamente en la carpeta de uploads con nombre sanitizado UUIDv4.
    Retorna: (nombre_original, ruta_relativa_o_absoluta, tamano_bytes, sha256_hash)
    """
    filename, ext = validate_file(file)
    size_bytes = len(content)

    # Validar límite de tamaño
    max_bytes = settings.MAX_FILE_SIZE_MB * 1024 * 1024
    if size_bytes > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"El archivo excede el tamaño máximo permitido de {settings.MAX_FILE_SIZE_MB} MB."
        )

    # Calcular SHA256
    sha256_hash = hashlib.sha256(content).hexdigest()

    # Generar nombre único para evitar colisiones
    unique_name = f"{uuid.uuid4().hex}_{filename}"
    target_path = os.path.join(settings.upload_path, unique_name)

    # Guardar en disco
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

