"""add extended columns for section 4 compliance

Revision ID: 002_add_extended_fields
Revises: 001_initial_schema
Create Date: 2026-11-23 22:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '002_add_extended_fields'
down_revision: Union[str, None] = '001_initial_schema'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    # 1. Columnas en usuarios
    try:
        op.add_column('usuarios', sa.Column('fecha_actualizacion', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True))
    except Exception:
        pass

    # 2. Columnas en categorias
    try:
        op.add_column('categorias', sa.Column('usuario_id', sa.Integer(), nullable=True))
        op.create_foreign_key('fk_categorias_usuario_id', 'categorias', 'usuarios', ['usuario_id'], ['id'], ondelete='SET NULL')
    except Exception:
        pass
    try:
        op.add_column('categorias', sa.Column('fecha_actualizacion', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True))
    except Exception:
        pass

    # 3. Columnas en documentos
    for col_name, col_type, default_val in [
        ('nombre_original', sa.String(length=255), "documento.pdf"),
        ('nombre_interno', sa.String(length=255), "doc_uuid.pdf"),
        ('extension', sa.String(length=20), ".pdf"),
        ('tipo_mime', sa.String(length=100), "application/pdf"),
    ]:
        try:
            op.add_column('documentos', sa.Column(col_name, col_type, nullable=False, server_default=default_val))
        except Exception:
            pass
    try:
        op.add_column('documentos', sa.Column('fecha_actualizacion', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True))
    except Exception:
        pass

    # 4. Columnas en resumenes
    try:
        op.add_column('resumenes', sa.Column('usuario_id', sa.Integer(), nullable=True))
        op.create_foreign_key('fk_resumenes_usuario_id', 'resumenes', 'usuarios', ['usuario_id'], ['id'], ondelete='SET NULL')
    except Exception:
        pass

def downgrade() -> None:
    pass
