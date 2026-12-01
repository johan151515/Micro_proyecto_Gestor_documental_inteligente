import os
import sys
import fitz
from sqlalchemy.orm import Session

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from app.database.connection import SessionLocal
from app.models.user import User
from app.models.category import Category
from app.models.document import Document
from app.core.config import settings

def sync_existing_uploads():
    db = SessionLocal()
    try:
        admin = db.query(User).filter(User.rol == "ADMINISTRADOR").first()
        categories = db.query(Category).all()
        cat_map = {c.nombre: c.id for c in categories}
        default_cat_id = cat_map.get("Legal Contracts") or (categories[0].id if categories else None)

        upload_dir = settings.upload_path
        if not os.path.exists(upload_dir):
            print(f"Directory {upload_dir} does not exist.")
            return

        files = [f for f in os.listdir(upload_dir) if f.lower().endswith(".pdf")]
        print(f"Found {len(files)} PDF files in {upload_dir}.")

        registered_count = 0
        for f in files:
            full_path = os.path.join(upload_dir, f)
            existing = db.query(Document).filter(
                (Document.ruta_archivo == full_path) | (Document.nombre_interno == f)
            ).first()
            if existing:
                continue

            # Extraer nombre original sin prefijo uuid si tiene formato hex32_name.pdf
            parts = f.split("_", 1)
            if len(parts) == 2 and len(parts[0]) == 32:
                original_name = parts[1]
            else:
                original_name = f

            size_bytes = os.path.getsize(full_path)
            ext = os.path.splitext(f)[1].lower()

            # Extraer texto real con PyMuPDF
            extracted_text = None
            try:
                doc_pdf = fitz.open(full_path)
                pages_text = []
                for p in doc_pdf:
                    t = p.get_text("text").strip()
                    if t:
                        pages_text.append(t)
                doc_pdf.close()
                if pages_text:
                    extracted_text = "\n\n".join(pages_text)
            except Exception:
                extracted_text = None

            # Determinar título limpio
            title = os.path.splitext(original_name)[0].replace("_", " ").title()

            doc_record = Document(
                titulo=title,
                descripcion=f"Documento institucional preservado: {original_name}",
                nombre_original=original_name,
                nombre_interno=f,
                ruta_archivo=full_path,
                extension=ext,
                tipo_mime="application/pdf",
                tamano=size_bytes,
                texto_extraido=extracted_text,
                usuario_id=admin.id if admin else 1,
                categoria_id=default_cat_id
            )
            db.add(doc_record)
            registered_count += 1

        db.commit()
        print(f"Successfully registered {registered_count} existing documents in PostgreSQL.")
    finally:
        db.close()

if __name__ == "__main__":
    sync_existing_uploads()
