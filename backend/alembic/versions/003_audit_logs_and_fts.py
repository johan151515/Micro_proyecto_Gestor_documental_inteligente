"""add immutable audit_logs table and postgresql full-text search gin index

Revision ID: 003_audit_logs_and_fts
Revises: 002_add_extended_fields
Create Date: 2026-11-30 23:10:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "003_audit_logs_and_fts"
down_revision: Union[str, None] = "002_add_extended_fields"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    bind = op.get_bind()
    dialect = bind.dialect.name if bind else "postgresql"

    # 1. Tabla audit_logs
    op.execute(sa.text("""
        CREATE TABLE IF NOT EXISTS audit_logs (
            id SERIAL PRIMARY KEY,
            usuario_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
            accion VARCHAR(60) NOT NULL,
            entidad VARCHAR(50) NOT NULL,
            entidad_id INTEGER NULL,
            detalle TEXT NULL,
            ip_address VARCHAR(64) NULL,
            fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
    """))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS idx_audit_logs_usuario_id ON audit_logs (usuario_id);"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS idx_audit_logs_accion ON audit_logs (accion);"))
    op.execute(sa.text("CREATE INDEX IF NOT EXISTS idx_audit_logs_fecha ON audit_logs (fecha_creacion DESC);"))

    if dialect == "postgresql":
        # 2. Reglas de inmutabilidad append-only para audit_logs (SRS RNF-SEG-05)
        op.execute(sa.text("CREATE OR REPLACE RULE audit_logs_no_update AS ON UPDATE TO audit_logs DO INSTEAD NOTHING;"))
        op.execute(sa.text("CREATE OR REPLACE RULE audit_logs_no_delete AS ON DELETE TO audit_logs DO INSTEAD NOTHING;"))

        # 3. Columna search_vector (TSVECTOR) + trigger español + índice GIN en documentos (SRS RNF-PER-01)
        op.execute(sa.text("ALTER TABLE documentos ADD COLUMN IF NOT EXISTS search_vector TSVECTOR;"))
        op.execute(sa.text("""
            CREATE OR REPLACE FUNCTION documentos_search_vector_update() RETURNS trigger AS $$
            BEGIN
                NEW.search_vector :=
                    setweight(to_tsvector('spanish', COALESCE(NEW.titulo, '')), 'A') ||
                    setweight(to_tsvector('spanish', COALESCE(NEW.nombre_original, '')), 'A') ||
                    setweight(to_tsvector('spanish', COALESCE(NEW.descripcion, '')), 'B') ||
                    setweight(to_tsvector('spanish', COALESCE(NEW.texto_extraido, '')), 'B');
                RETURN NEW;
            END;
            $$ LANGUAGE plpgsql;
        """))
        op.execute(sa.text("DROP TRIGGER IF EXISTS trg_documentos_search_vector_update ON documentos;"))
        op.execute(sa.text("""
            CREATE TRIGGER trg_documentos_search_vector_update
            BEFORE INSERT OR UPDATE OF titulo, nombre_original, descripcion, texto_extraido
            ON documentos
            FOR EACH ROW
            EXECUTE FUNCTION documentos_search_vector_update();
        """))

        # Poblar filas existentes y crear índice GIN
        op.execute(sa.text("""
            UPDATE documentos SET search_vector =
                setweight(to_tsvector('spanish', COALESCE(titulo, '')), 'A') ||
                setweight(to_tsvector('spanish', COALESCE(nombre_original, '')), 'A') ||
                setweight(to_tsvector('spanish', COALESCE(descripcion, '')), 'B') ||
                setweight(to_tsvector('spanish', COALESCE(texto_extraido, '')), 'B');
        """))
        op.execute(sa.text("CREATE INDEX IF NOT EXISTS idx_documentos_search_vector ON documentos USING GIN (search_vector);"))

def downgrade() -> None:
    bind = op.get_bind()
    dialect = bind.dialect.name if bind else "postgresql"
    if dialect == "postgresql":
        op.execute(sa.text("DROP TRIGGER IF EXISTS trg_documentos_search_vector_update ON documentos;"))
        op.execute(sa.text("DROP FUNCTION IF EXISTS documentos_search_vector_update();"))
        op.execute(sa.text("DROP INDEX IF EXISTS idx_documentos_search_vector;"))
        op.execute(sa.text("ALTER TABLE documentos DROP COLUMN IF EXISTS search_vector;"))
        op.execute(sa.text("DROP RULE IF EXISTS audit_logs_no_update ON audit_logs;"))
        op.execute(sa.text("DROP RULE IF EXISTS audit_logs_no_delete ON audit_logs;"))
    op.execute(sa.text("DROP TABLE IF EXISTS audit_logs;"))
