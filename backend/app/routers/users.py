from typing import Any, List

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.security import get_password_hash
from app.database.connection import get_db
from app.dependencies.authentication import get_current_active_admin, get_current_user
from app.models.user import User
from app.schemas.user import UserCreate, UserResponse, UserUpdate
from app.services.audit_service import record_audit_event

router = APIRouter(prefix="/users", tags=["Usuarios (Administración)"])

@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def admin_create_user(
    user_in: UserCreate,
    request: Request,
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
) -> Any:
    """Crea una cuenta de usuario asignando cualquier rol válido (solo ADMINISTRADOR)."""
    normalized_email = user_in.correo.lower().strip()
    existing_user = db.query(User).filter(User.correo == normalized_email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ya existe un usuario registrado con este correo electrónico."
        )

    role = (user_in.rol or "USUARIO").upper()
    if role not in ("ADMINISTRADOR", "USUARIO"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Rol inválido. Los roles permitidos son ADMINISTRADOR o USUARIO."
        )

    user = User(
        nombre=user_in.nombre.strip(),
        correo=normalized_email,
        password_hash=get_password_hash(user_in.password),
        rol=role,
        activo=True
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    record_audit_event(
        db=db,
        accion="ADMIN_CREATE_USER",
        entidad="usuarios",
        usuario_id=current_admin.id,
        entidad_id=user.id,
        detalle=f"Admin creó cuenta {user.correo} con rol {user.rol}",
        request=request,
    )
    return user

@router.get("", response_model=List[UserResponse])
def list_users(
    skip: int = 0,
    limit: int = 100,
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
) -> Any:
    """Lista todos los usuarios del sistema (solo ADMINISTRADOR)."""
    return db.query(User).order_by(User.id.asc()).offset(skip).limit(min(limit, 100)).all()

@router.get("/{user_id}", response_model=UserResponse)
def get_user_by_id(
    user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    """Obtiene el detalle de un usuario (solo el propio usuario o ADMINISTRADOR)."""
    if current_user.rol != "ADMINISTRADOR" and current_user.id != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No tienes permiso para consultar este usuario."
        )
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuario no encontrado.")
    return user

@router.put("/{user_id}", response_model=UserResponse)
def update_user(
    user_id: int,
    user_in: UserUpdate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    """Actualiza datos de un usuario."""
    if current_user.rol != "ADMINISTRADOR" and current_user.id != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No tienes permiso para modificar este usuario."
        )

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuario no encontrado.")

    if user_in.nombre is not None:
        user.nombre = user_in.nombre.strip()
    if user_in.correo is not None:
        normalized_email = user_in.correo.lower().strip()
        exist = db.query(User).filter(User.correo == normalized_email, User.id != user_id).first()
        if exist:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="El correo ya está en uso.")
        user.correo = normalized_email
    if user_in.password:
        user.password_hash = get_password_hash(user_in.password)

    if current_user.rol == "ADMINISTRADOR":
        if user_in.rol is not None:
            new_role = user_in.rol.upper()
            if new_role not in ("ADMINISTRADOR", "USUARIO"):
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Rol inválido.")
            user.rol = new_role
        if user_in.activo is not None:
            user.activo = user_in.activo

    db.commit()
    db.refresh(user)
    record_audit_event(
        db=db,
        accion="UPDATE_USER",
        entidad="usuarios",
        usuario_id=current_user.id,
        entidad_id=user.id,
        detalle=f"Actualización de perfil/rol para {user.correo}",
        request=request,
    )
    return user

@router.patch("/{user_id}/toggle-active", response_model=UserResponse)
def toggle_user_active(
    user_id: int,
    request: Request,
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
) -> Any:
    """Activa o desactiva la cuenta de un usuario (solo ADMINISTRADOR)."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuario no encontrado.")
    if user.id == current_admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No puedes desactivar tu propia cuenta de administrador."
        )
    user.activo = not user.activo
    db.commit()
    db.refresh(user)
    record_audit_event(
        db=db,
        accion="USER_TOGGLE_ACTIVE",
        entidad="usuarios",
        usuario_id=current_admin.id,
        entidad_id=user.id,
        detalle=f"Estado de {user.correo} cambiado a activo={user.activo}",
        request=request,
    )
    return user

@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: int,
    request: Request,
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
):
    """Elimina un usuario (solo ADMINISTRADOR)."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuario no encontrado.")
    if user.id == current_admin.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No puedes eliminarte a ti mismo.")
    correo_deleted = user.correo
    db.delete(user)
    db.commit()
    record_audit_event(
        db=db,
        accion="DELETE_USER",
        entidad="usuarios",
        usuario_id=current_admin.id,
        entidad_id=user_id,
        detalle=f"Eliminación de usuario {correo_deleted}",
        request=request,
    )
    return None
