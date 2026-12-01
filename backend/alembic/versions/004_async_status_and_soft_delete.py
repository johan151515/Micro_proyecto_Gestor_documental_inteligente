"""Add async extraction status, processing_error and soft-delete flag to documentos

Revision ID: 004_async_status_and_soft_delete
Revises: 003_audit_logs_and_fts
Create Date: 2026-11-30 23:31:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "004_async_status_and_soft_delete"
down_revision: Union[str, Sequence[str], None] = "003_audit_logs_and_fts"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "documentos",
        sa.Column("status", sa.String(length=20), nullable=False, server_default="completed"),
    )
    op.add_column(
        "documentos",
        sa.Column("processing_error", sa.Text(), nullable=True),
    )
    op.add_column(
        "documentos",
        sa.Column("is_deleted", sa.Boolean(), nullable=False, server_default=sa.text("false")),
    )
    op.create_index("ix_documentos_status", "documentos", ["status"], unique=False)
    op.create_index("ix_documentos_is_deleted", "documentos", ["is_deleted"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_documentos_is_deleted", table_name="documentos")
    op.drop_index("ix_documentos_status", table_name="documentos")
    op.drop_column("documentos", "is_deleted")
    op.drop_column("documentos", "processing_error")
    op.drop_column("documentos", "status")
