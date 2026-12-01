import io
import os

def test_upload_document_success(client, normal_token):
    file_content = b"%PDF-1.4\n1 0 obj\n<< /Title (Test Document) >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF"
    response = client.post(
        "/api/documents",
        headers={"Authorization": f"Bearer {normal_token}"},
        data={"titulo": "Documento de Prueba", "descripcion": "PDF de prueba unitaria"},
        files={"file": ("test_doc.pdf", file_content, "application/pdf")}
    )
    assert response.status_code == 202
    data = response.json()
    assert data["titulo"] == "Documento de Prueba"
    assert data["nombre_archivo"] == "test_doc.pdf"
    assert data["tamano"] == len(file_content)
    assert data["status"] == "pending"
    assert "id" in data
    assert os.path.exists(data["ruta_archivo"])

def test_disallow_unauthorized_extension(client, normal_token):
    bad_content = b"echo 'hacked'"
    response = client.post(
        "/api/documents",
        headers={"Authorization": f"Bearer {normal_token}"},
        data={"titulo": "Script Malicioso"},
        files={"file": ("malware.exe", bad_content, "application/octet-stream")}
    )
    assert response.status_code == 400
    assert "Extensión no permitida" in response.json()["detail"]

def test_document_privacy_isolation(client, normal_token, other_token):
    # normal_user sube un documento privado
    file_content = b"%PDF-1.4\nContenido confidencial de Usuario A\n%%EOF"
    upload_resp = client.post(
        "/api/documents",
        headers={"Authorization": f"Bearer {normal_token}"},
        data={"titulo": "Documento Privado Usuario A"},
        files={"file": ("privado_a.pdf", file_content, "application/pdf")}
    )
    doc_id = upload_resp.json()["id"]

    # other_user intenta consultar el documento de normal_user
    read_resp = client.get(
        f"/api/documents/{doc_id}",
        headers={"Authorization": f"Bearer {other_token}"}
    )
    assert read_resp.status_code == 403
    assert "No tienes permiso" in read_resp.json()["detail"]

    # other_user intenta descargar el archivo de normal_user
    download_resp = client.get(
        f"/api/documents/{doc_id}/download",
        headers={"Authorization": f"Bearer {other_token}"}
    )
    assert download_resp.status_code == 403

def test_admin_can_access_any_document(client, normal_token, admin_token):
    # normal_user sube un documento
    file_content = b"%PDF-1.4\nDocumento para revision admin\n%%EOF"
    upload_resp = client.post(
        "/api/documents",
        headers={"Authorization": f"Bearer {normal_token}"},
        data={"titulo": "Documento para Revision"},
        files={"file": ("revision.pdf", file_content, "application/pdf")}
    )
    doc_id = upload_resp.json()["id"]

    # admin_user puede consultar y descargar
    read_resp = client.get(f"/api/documents/{doc_id}", headers={"Authorization": f"Bearer {admin_token}"})
    assert read_resp.status_code == 200
    assert read_resp.json()["id"] == doc_id

    download_resp = client.get(f"/api/documents/{doc_id}/download", headers={"Authorization": f"Bearer {admin_token}"})
    assert download_resp.status_code == 200

def test_delete_document_and_physical_file(client, normal_token, admin_token):
    file_content = b"%PDF-1.4\nDocumento temporal para borrado\n%%EOF"
    upload_resp = client.post(
        "/api/documents",
        headers={"Authorization": f"Bearer {normal_token}"},
        data={"titulo": "Para Borrar"},
        files={"file": ("borrar.pdf", file_content, "application/pdf")}
    )
    doc_data = upload_resp.json()
    doc_id = doc_data["id"]
    physical_path = doc_data["ruta_archivo"]
    assert os.path.exists(physical_path)

    # Eliminación lógica (soft-delete SRS Fase 1)
    del_resp = client.delete(f"/api/documents/{doc_id}", headers={"Authorization": f"Bearer {normal_token}"})
    assert del_resp.status_code == 204

    # Verificar que el registro ya no es visible en consultas activas
    get_resp = client.get(f"/api/documents/{doc_id}", headers={"Authorization": f"Bearer {normal_token}"})
    assert get_resp.status_code == 404

    # En soft-delete el archivo físico se conserva; si se reactiva para purga admin, ?purge=true lo elimina
    assert os.path.exists(physical_path)

    # Subir otro y purgar físicamente como ADMINISTRADOR
    purge_upload = client.post(
        "/api/documents",
        headers={"Authorization": f"Bearer {admin_token}"},
        data={"titulo": "Para Purga Fisica"},
        files={"file": ("purga.pdf", file_content, "application/pdf")}
    ).json()
    purge_resp = client.delete(
        f"/api/documents/{purge_upload['id']}?purge=true",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert purge_resp.status_code == 204
    assert not os.path.exists(purge_upload["ruta_archivo"])


def test_image_ocr_extraction_with_pillow_mocked_tesseract(client, normal_token, monkeypatch):
    from PIL import Image
    from app.services import extraction_service

    buf = io.BytesIO()
    Image.new("RGB", (60, 20), color=(255, 255, 255)).save(buf, format="PNG")
    png_bytes = buf.getvalue()

    monkeypatch.setattr(extraction_service, "_ocr_pil_image", lambda img: ("Texto OCR de prueba", None))

    resp = client.post(
        "/api/documents/upload",
        headers={"Authorization": f"Bearer {normal_token}"},
        data={"titulo": "Escaneo PNG"},
        files={"file": ("escaneo.png", png_bytes, "image/png")}
    )
    assert resp.status_code == 202
    doc_id = resp.json()["id"]
    detail = client.get(f"/api/documents/{doc_id}", headers={"Authorization": f"Bearer {normal_token}"})
    assert detail.status_code == 200
    assert detail.json()["status"] == "completed"
    assert detail.json()["texto_extraido"] == "Texto OCR de prueba"

def test_disallow_spoofed_magic_bytes_pdf(client, normal_token):
    spoofed_exe = b"MZ\x90\x00\x03\x00\x00\x00fake_executable_renamed_to_pdf"
    response = client.post(
        "/api/documents",
        headers={"Authorization": f"Bearer {normal_token}"},
        data={"titulo": "Falso PDF"},
        files={"file": ("malware.pdf", spoofed_exe, "application/pdf")}
    )
    assert response.status_code == 415
    assert "no corresponde a un formato válido" in response.json()["detail"]

