from datetime import timedelta
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.rate_limit import rate_limit_auth
from app.core.security import create_access_token, get_password_hash, verify_password
from app.database.connection import get_db
from app.dependencies.authentication import get_current_user
from app.models.user import User
from app.schemas.user import Token, UserCreate, UserLogin, UserResponse
from app.services.audit_service import record_audit_event

router = APIRouter(prefix="/auth", tags=["Autenticación"])

@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit_auth)],
)
def register(user_in: UserCreate, request: Request, db: Session = Depends(get_db)) -> Any:
    """
    Registra un nuevo usuario con contraseña cifrada en Argon2id.
    Por seguridad, el registro público siempre asigna el rol estándar USUARIO.
    """
    existing_user = db.query(User).filter(User.correo == user_in.correo.lower().strip()).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ya existe un usuario registrado con este correo electrónico."
        )

    assigned_role = "USUARIO"

    user = User(
        nombre=user_in.nombre.strip(),
        correo=user_in.correo.lower().strip(),
        password_hash=get_password_hash(user_in.password),
        rol=assigned_role,
        activo=True
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    record_audit_event(
        db=db,
        accion="REGISTER",
        entidad="usuarios",
        usuario_id=user.id,
        entidad_id=user.id,
        detalle=f"Registro de usuario {user.correo} con rol {user.rol}",
        request=request,
    )
    return user

@router.post("/login", response_model=Token, dependencies=[Depends(rate_limit_auth)])
def login_json(credentials: UserLogin, request: Request, db: Session = Depends(get_db)) -> Any:
    """Inicio de sesión mediante payload JSON."""
    user = db.query(User).filter(User.correo == credentials.correo.lower().strip()).first()
    if not user or not verify_password(credentials.password, user.password_hash):
        record_audit_event(
            db=db,
            accion="LOGIN_FAILED",
            entidad="usuarios",
            detalle=f"Intento fallido para correo {credentials.correo}",
            request=request,
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenciales inválidas. Correo o contraseña incorrectos.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.activo:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="El usuario se encuentra inactivo o suspendido."
        )

    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    token = create_access_token(
        subject=user.id,
        expires_delta=access_token_expires,
        role=user.rol
    )
    record_audit_event(
        db=db,
        accion="LOGIN_SUCCESS",
        entidad="usuarios",
        usuario_id=user.id,
        entidad_id=user.id,
        detalle=f"Inicio de sesión exitoso ({user.rol})",
        request=request,
    )
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user
    }

@router.post("/login/form", response_model=Token, include_in_schema=False, dependencies=[Depends(rate_limit_auth)])
def login_form(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)) -> Any:
    """Soporte para OAuth2PasswordRequestForm para la documentación Swagger."""
    user = db.query(User).filter(User.correo == form_data.username.lower().strip()).first()
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenciales incorrectas.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.activo:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Usuario inactivo."
        )
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    token = create_access_token(
        subject=user.id,
        expires_delta=access_token_expires,
        role=user.rol
    )
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user
    }

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)) -> Any:
    """Devuelve los datos del usuario autenticado actual."""
    return current_user
