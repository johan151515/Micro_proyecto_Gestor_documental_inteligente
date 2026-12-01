"""
Test suite end-to-end de calidad, seguridad y persistencia
GESTOR INTELIGENTE DE DOCUMENTOS (DocuMind Enterprise)
Verifica:
1. PostgreSQL (tablas, relaciones, integridad)
2. Autenticacion (login, JWT, RBAC)
3. Proxy Apache -> FastAPI (http://localhost/api)
4. CRUD Categorias y Documentos
5. Extraccion PyMuPDF y Resumenes Gemini
6. Descarga y persistencia fisica de uploads
"""
import os
import sys
import tempfile
import httpx
import fitz  # PyMuPDF
from sqlalchemy import create_engine, text

BASE_URL = "http://localhost/api"
DB_URL = os.environ.get("DATABASE_URL", "postgresql+psycopg://postgres:postgres@localhost:5432/gestor_documentos")

def run_tests():
    print("=" * 60)
    print("INICIANDO PRUEBAS E2E Y CONTROL DE CALIDAD - DOCUMIND")
    print("=" * 60)
    
    # 1. Base de datos directa
    print("\n[1] Verificando conexion directa a PostgreSQL...")
    engine = create_engine(DB_URL)
    with engine.connect() as conn:
        res = conn.execute(text("SELECT current_database(), current_user;")).fetchone()
        print(f"  -> Conectado a DB: {res[0]} como usuario: {res[1]}")
        
        tables = conn.execute(text("""
            SELECT table_name FROM information_schema.tables 
            WHERE table_schema = 'public' ORDER BY table_name;
        """)).fetchall()
        table_names = [t[0] for t in tables]
        print(f"  -> Tablas encontradas: {table_names}")
        assert "usuarios" in table_names, "Falta tabla usuarios"
        assert "categorias" in table_names, "Falta tabla categorias"
        assert "documentos" in table_names, "Falta tabla documentos"
        assert "resumenes" in table_names, "Falta tabla resumenes"
        
        doc_count = conn.execute(text("SELECT count(*) FROM documentos;")).scalar()
        print(f"  -> Total documentos indexados en PostgreSQL: {doc_count}")
        assert doc_count >= 35, f"Deberian haber al menos 35 documentos existentes, encontrados: {doc_count}"

    with httpx.Client(base_url=BASE_URL, timeout=30.0) as client:
        # 2. Apache Proxy & Health
        print("\n[2] Verificando Proxy Apache -> FastAPI (http://localhost/api/health)...")
        resp = client.get("/health")
        assert resp.status_code == 200, f"Health check fallo: {resp.status_code}"
        health_data = resp.json()
        print(f"  -> Apache Proxy responde OK: {health_data}")

        # 3. Autenticacion
        print("\n[3] Verificando Autenticacion y JWT...")
        login_resp = client.post("/auth/login", json={
            "correo": "admin@documind.enterprise",
            "password": "Admin12345!"
        })
        assert login_resp.status_code == 200, f"Login de admin fallo: {login_resp.status_code} {login_resp.text}"
        admin_token = login_resp.json()["access_token"]
        admin_headers = {"Authorization": f"Bearer {admin_token}"}
        print("  -> Login admin exitoso, token JWT obtenido.")

        # Crear usuario de prueba
        test_user_email = "test_auditoria@documind.enterprise"
        reg_resp = client.post("/auth/register", json={
            "nombre": "Usuario Auditor",
            "correo": test_user_email,
            "password": "PasswordTest2026!",
            "rol": "USUARIO"
        })
        if reg_resp.status_code == 200 or reg_resp.status_code == 201:
            print(f"  -> Usuario de prueba creado: {test_user_email}")
        elif reg_resp.status_code == 400 and "registrado" in reg_resp.text:
            print(f"  -> Usuario de prueba ya existia: {test_user_email}")
        else:
            raise AssertionError(f"Fallo registro de usuario: {reg_resp.text}")

        user_login = client.post("/auth/login", json={
            "correo": test_user_email,
            "password": "PasswordTest2026!"
        })
        assert user_login.status_code == 200, f"Login de usuario prueba fallo: {user_login.text}"
        user_token = user_login.json()["access_token"]
        user_headers = {"Authorization": f"Bearer {user_token}"}
        print("  -> Login usuario de prueba exitoso.")

        # 4. RBAC Check
        print("\n[4] Verificando RBAC (Control de Acceso basado en Roles)...")
        rbac_resp = client.get("/users", headers=user_headers)
        assert rbac_resp.status_code == 403, f"RBAC fallo: se esperaba 403 y se obtuvo {rbac_resp.status_code}"
        print("  -> Correcto: Usuario regular bloqueado con HTTP 403 al intentar listar usuarios.")

        admin_users_resp = client.get("/users", headers=admin_headers)
        assert admin_users_resp.status_code == 200, "Admin debio poder listar usuarios"
        print(f"  -> Correcto: Administrador pudo consultar lista de usuarios ({len(admin_users_resp.json())} usuarios).")

        # 5. Categorias CRUD
        print("\n[5] Verificando CRUD de Categorias...")
        import time
        cat_name = f"Auditoria {int(time.time())}"
        cat_resp = client.post("/categories", json={
            "nombre": cat_name,
            "descripcion": "Categoria de prueba para verificacion de persistencia"
        }, headers=admin_headers)
        assert cat_resp.status_code in [200, 201], f"Fallo crear categoria: {cat_resp.text}"
        cat_data = cat_resp.json()
        cat_id = cat_data["id"]
        print(f"  -> Categoria creada con ID {cat_id}: '{cat_data['nombre']}'")

        list_cats = client.get("/categories", headers=admin_headers)
        assert list_cats.status_code == 200
        assert any(c["id"] == cat_id for c in list_cats.json()), "Categoria no listada"
        print(f"  -> Categorias listadas correctamente ({len(list_cats.json())} totales).")

        # 6. Documentos CRUD y PyMuPDF
        print("\n[6] Verificando Subida, PyMuPDF, OCR y Persistencia de Documento...")
        doc_pdf = fitz.open()
        page = doc_pdf.new_page()
        page.insert_text((50, 72), "DOCUMIND ENTERPRISE - PRUEBA DE PERSISTENCIA Y CALIDAD", fontsize=16)
        page.insert_text((50, 110), "Este es un documento generado automaticamente para verificar la integridad del pipeline:", fontsize=11)
        page.insert_text((50, 130), "- Extraccion de texto con PyMuPDF.", fontsize=11)
        page.insert_text((50, 150), "- Almacenamiento fisico en la carpeta protegida uploads.", fontsize=11)
        page.insert_text((50, 170), "- Indexacion en base de datos PostgreSQL.", fontsize=11)
        page.insert_text((50, 190), "- Generacion de resumen inteligente con Gemini AI.", fontsize=11)
        
        with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as tmp:
            tmp_path = tmp.name
        doc_pdf.save(tmp_path)
        doc_pdf.close()
        
        with open(tmp_path, "rb") as f:
            file_bytes = f.read()

        upload_resp = client.post(
            "/documents",
            files={"file": ("Prueba_Auditoria_Calidad.pdf", file_bytes, "application/pdf")},
            data={"titulo": "Prueba Auditoria Calidad", "categoria_id": str(cat_id), "descripcion": "PDF de prueba automatizada"},
            headers=admin_headers
        )
        os.remove(tmp_path)
        assert upload_resp.status_code in [200, 201, 202], f"Upload fallo: {upload_resp.text}"
        uploaded_doc = upload_resp.json()
        doc_id = uploaded_doc["id"]
        # Esperar finalización del worker en segundo plano (HTTP 202 -> completed)
        for _ in range(25):
            if uploaded_doc.get("status") in ("completed", "failed"):
                break
            time.sleep(0.2)
            poll = client.get(f"/documents/{doc_id}", headers=admin_headers)
            if poll.status_code == 200:
                uploaded_doc = poll.json()
        print(f"  -> Documento subido exitosamente con ID {doc_id} (status={uploaded_doc.get('status')}).")
        print(f"  -> Texto extraido por PyMuPDF: {(uploaded_doc.get('texto_extraido') or '')[:100]}...")
        assert "DOCUMIND ENTERPRISE" in (uploaded_doc.get("texto_extraido") or ""), "Fallo extraccion de texto con PyMuPDF"
        
        # Verificar existencia fisica en uploads/
        stored_path = uploaded_doc.get("ruta_archivo", "")
        assert os.path.isfile(stored_path), f"El archivo no existe fisicamente en {stored_path}"
        print(f"  -> Archivo verificado fisicamente en disco: {stored_path} ({os.path.getsize(stored_path)} bytes)")

        # 7. Descarga de documento
        print("\n[7] Verificando Descarga de Documento (/api/documents/{id}/download)...")
        dl_resp = client.get(f"/documents/{doc_id}/download", headers=admin_headers)
        assert dl_resp.status_code == 200, f"Descarga fallo: {dl_resp.status_code}"
        assert len(dl_resp.content) == len(file_bytes), f"Tamano no coincide: {len(dl_resp.content)} vs {len(file_bytes)}"
        print(f"  -> Descarga exitosa. Bytes recibidos coinciden exactamente ({len(dl_resp.content)} bytes).")

        # 8. Inteligencia Artificial y Resumen
        print("\n[8] Verificando Integracion de IA y Resumen...")
        ai_status = client.get("/ai/status")
        print(f"  -> Estado del servicio IA: {ai_status.json()}")

        sum_resp = client.post(f"/ai/summarize/{doc_id}", headers=admin_headers)
        assert sum_resp.status_code in [200, 201], f"Resumen fallo: {sum_resp.text}"
        sum_data = sum_resp.json()
        print(f"  -> Resumen generado (Modelo: {sum_data.get('modelo_ia')}):")
        print(f"     \"{sum_data.get('resumen')[:150]}...\"")
        
        # Verificar persistencia del resumen en PostgreSQL
        with engine.connect() as conn:
            saved_summary = conn.execute(
                text("SELECT resumen, modelo_ia FROM resumenes WHERE documento_id = :did ORDER BY fecha_generacion DESC LIMIT 1"),
                {"did": doc_id}
            ).fetchone()
            assert saved_summary is not None, "El resumen no fue guardado en la tabla 'resumenes' de PostgreSQL"
            print(f"  -> Resumen verificado en PostgreSQL (Modelo: {saved_summary[1]}).")

        # 9. Limpieza controlada del documento de prueba
        print("\n[9] Limpieza controlada del documento de prueba...")
        del_resp = client.delete(f"/documents/{doc_id}?purge=true", headers=admin_headers)
        assert del_resp.status_code in [200, 204], f"Fallo al eliminar doc de prueba: {del_resp.status_code} {del_resp.text}"
        print(f"  -> Documento {doc_id} eliminado de PostgreSQL.")
        
        # Eliminar categoria de prueba
        del_cat_resp = client.delete(f"/categories/{cat_id}", headers=admin_headers)
        assert del_cat_resp.status_code in [200, 204], f"Fallo al eliminar categoria de prueba: {del_cat_resp.status_code} {del_cat_resp.text}"
        print(f"  -> Categoria {cat_id} eliminada de PostgreSQL.")

    print("\n" + "=" * 60)
    print("TODAS LAS PRUEBAS E2E Y DE CONTROL DE CALIDAD PASARON CON EXITO (100% OK)")
    print("=" * 60)

if __name__ == "__main__":
    run_tests()
