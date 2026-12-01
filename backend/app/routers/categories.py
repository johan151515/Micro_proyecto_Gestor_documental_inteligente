from typing import Any, List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.dependencies.authentication import get_current_active_admin, get_current_user
from app.models.category import Category
from app.models.user import User
from app.schemas.category import CategoryCreate, CategoryResponse, CategoryUpdate

router = APIRouter(prefix="/categories", tags=["Categorías"])

@router.post("", response_model=CategoryResponse, status_code=status.HTTP_201_CREATED)
def create_category(
    cat_in: CategoryCreate,
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
) -> Any:
    """Crea una nueva categoría de documentos (solo ADMINISTRADOR)."""
    exist = db.query(Category).filter(Category.nombre == cat_in.nombre.strip()).first()
    if exist:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Ya existe una categoría con el nombre '{cat_in.nombre}'."
        )

    category = Category(
        nombre=cat_in.nombre.strip(),
        descripcion=cat_in.descripcion.strip() if cat_in.descripcion else None
    )
    db.add(category)
    db.commit()
    db.refresh(category)
    return category

@router.get("", response_model=List[CategoryResponse])
def list_categories(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> Any:
    """Obtiene el listado de todas las categorías disponibles."""
    categories = db.query(Category).offset(skip).limit(limit).all()
    # Enriquecer con contador de documentos
    result = []
    for c in categories:
        res = CategoryResponse(
            id=c.id,
            nombre=c.nombre,
            descripcion=c.descripcion,
            fecha_creacion=c.fecha_creacion,
            documentos_count=len(c.documentos) if c.documentos else 0
        )
        result.append(res)
    return result

@router.get("/{category_id}", response_model=CategoryResponse)
def get_category(
    category_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> Any:
    """Obtiene el detalle de una categoría por su ID."""
    category = db.query(Category).filter(Category.id == category_id).first()
    if not category:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Categoría no encontrada.")
    return CategoryResponse(
        id=category.id,
        nombre=category.nombre,
        descripcion=category.descripcion,
        fecha_creacion=category.fecha_creacion,
        documentos_count=len(category.documentos) if category.documentos else 0
    )

@router.put("/{category_id}", response_model=CategoryResponse)
def update_category(
    category_id: int,
    cat_in: CategoryUpdate,
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
) -> Any:
    """Actualiza una categoría existente (solo ADMINISTRADOR)."""
    category = db.query(Category).filter(Category.id == category_id).first()
    if not category:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Categoría no encontrada.")

    if cat_in.nombre is not None:
        new_name = cat_in.nombre.strip()
        # Verificar duplicado
        exist = db.query(Category).filter(Category.nombre == new_name, Category.id != category_id).first()
        if exist:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="El nombre de categoría ya existe.")
        category.nombre = new_name

    if cat_in.descripcion is not None:
        category.descripcion = cat_in.descripcion.strip() if cat_in.descripcion else None

    db.commit()
    db.refresh(category)
    return CategoryResponse(
        id=category.id,
        nombre=category.nombre,
        descripcion=category.descripcion,
        fecha_creacion=category.fecha_creacion,
        documentos_count=len(category.documentos) if category.documentos else 0
    )

@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(
    category_id: int,
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
):
    """Elimina una categoría (solo ADMINISTRADOR). Los documentos asociados quedarán sin categoría."""
    category = db.query(Category).filter(Category.id == category_id).first()
    if not category:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Categoría no encontrada.")
    db.delete(category)
    db.commit()
    return None

