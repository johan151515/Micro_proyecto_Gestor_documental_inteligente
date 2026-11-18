from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import get_password_hash
from app.database.connection import get_db
from app.dependencies.authentication import get_current_active_admin, get_current_user
from app.models.user import User
from app.schemas.user import UserResponse, UserUpdate

router = APIRouter(prefix="/users", tags=["Usuarios (Administración)"])

@router.get("", response_model=List[UserResponse])
def list_users(
    skip: int = 0,
    limit: int = 100,
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
) -> Any:
    """Lista todos los usuarios del sistema (solo ADMINISTRADOR)."""
    return db.query(User).offset(skip).limit(limit).all()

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
        user.nombre = user_in.nombre
    if user_in.correo is not None:
        # Validar duplicados
        exist = db.query(User).filter(User.correo == user_in.correo, User.id != user_id).first()
        if exist:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="El correo ya está en uso.")
        user.correo = user_in.correo
    if user_in.password:
        user.password_hash = get_password_hash(user_in.password)

    # Solo el admin puede cambiar rol o estado activo
    if current_user.rol == "ADMINISTRADOR":
        if user_in.rol is not None:
            user.rol = user_in.rol.upper()
        if user_in.activo is not None:
            user.activo = user_in.activo

    db.commit()
    db.refresh(user)
    return user

@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: int,
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
):
    """Elimina un usuario (solo ADMINISTRADOR)."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuario no encontrado.")
    if user.id == current_admin.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No puedes eliminarte a ti mismo.")
    db.delete(user)
    db.commit()
    return None

