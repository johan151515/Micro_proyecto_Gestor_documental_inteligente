from typing import Any, List

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.dependencies.authentication import get_current_active_admin
from app.models.audit_log import AuditLog
from app.models.user import User
from app.schemas.audit_log import AuditLogResponse

router = APIRouter(prefix="/audit", tags=["Auditoría Inmutable"])

@router.get("/logs", response_model=List[AuditLogResponse])
def list_audit_logs(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db),
) -> Any:
    """Consulta la bitácora inmutable (append-only) de eventos críticos (solo ADMINISTRADOR)."""
    logs = (
        db.query(AuditLog)
        .order_by(AuditLog.fecha_creacion.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    return [
        AuditLogResponse(
            id=log.id,
            usuario_id=log.usuario_id,
            usuario_correo=log.usuario.correo if log.usuario else None,
            accion=log.accion,
            entidad=log.entidad,
            entidad_id=log.entidad_id,
            detalle=log.detalle,
            ip_address=log.ip_address,
            fecha_creacion=log.fecha_creacion,
        )
        for log in logs
    ]
