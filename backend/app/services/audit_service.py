import logging
from typing import Optional

from fastapi import Request
from sqlalchemy.orm import Session

from app.models.audit_log import AuditLog

logger = logging.getLogger(__name__)

def record_audit_event(
    db: Session,
    accion: str,
    entidad: str,
    usuario_id: Optional[int] = None,
    entidad_id: Optional[int] = None,
    detalle: Optional[str] = None,
    request: Optional[Request] = None,
) -> None:
    """Registra de forma segura un evento en la bitácora audit_logs (append-only)."""
    ip = None
    if request and request.client:
        ip = request.client.host
    try:
        entry = AuditLog(
            usuario_id=usuario_id,
            accion=accion,
            entidad=entidad,
            entidad_id=entidad_id,
            detalle=detalle,
            ip_address=ip,
        )
        db.add(entry)
        db.commit()
    except Exception as exc:
        db.rollback()
        logger.warning("No se pudo registrar evento de auditoría (%s): %s", accion, exc)
