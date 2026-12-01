def test_summary_requires_extracted_text(client, normal_token):
    # Crear documento sin texto extraído
    file_content = b"%PDF-1.4\nDocumento sin texto\n%%EOF"
    upload_resp = client.post(
        "/api/documents",
        headers={"Authorization": f"Bearer {normal_token}"},
        data={"titulo": "Doc Vacio"},
        files={"file": ("vacio.pdf", file_content, "application/pdf")}
    )
    doc_id = upload_resp.json()["id"]

    # Intentar resumir
    sum_resp = client.post(
        f"/api/ai/documents/{doc_id}/summarize",
        headers={"Authorization": f"Bearer {normal_token}"}
    )
    assert sum_resp.status_code == 400
    assert "no tiene texto extraído" in sum_resp.json()["detail"]

def test_summary_generation_success(client, normal_token, db_session):
    from app.models.document import Document
    file_content = b"%PDF-1.4\nContenido de prueba\n%%EOF"
    upload_resp = client.post(
        "/api/documents",
        headers={"Authorization": f"Bearer {normal_token}"},
        data={"titulo": "Contrato Valioso"},
        files={"file": ("valioso.pdf", file_content, "application/pdf")}
    )
    doc_id = upload_resp.json()["id"]

    # Asignar texto extraído
    doc = db_session.query(Document).filter(Document.id == doc_id).first()
    doc.texto_extraido = (
        "El presente contrato de servicios profesionales celebrado entre Empresa Alfa y Proveedor Beta "
        "establece un valor de $50,000 USD pagadero a 30 días, con vigencia desde el 1 de enero de 2026. "
        "Ambas partes acuerdan confidencialidad estricta y jurisdicción aplicable en Bogotá."
    )
    db_session.commit()

    # Generar resumen
    sum_resp = client.post(
        f"/api/ai/documents/{doc_id}/summarize",
        headers={"Authorization": f"Bearer {normal_token}"}
    )
    assert sum_resp.status_code == 201
    data = sum_resp.json()
    assert data["documento_id"] == doc_id
    assert "resumen" in data
    assert len(data["resumen"]) > 20
    assert data["estado"] == "completado"
    assert data["structured_summary"]["language"] == "es"
    assert len(data["structured_summary"]["key_points"]) >= 1

    # Verificar que fallos del proveedor LLM propagan HTTP 502 (SRS RNF-DIS-02)
    from app.routers import ai as ai_router
    from app.services.ai_service import ExternalAIProviderError

    async def _fail_provider(*args, **kwargs):
        raise ExternalAIProviderError("Fallo simulado 502 del proveedor LLM")

    monkeypatch = __import__("pytest").MonkeyPatch()
    monkeypatch.setattr(ai_router, "generate_document_summary", _fail_provider)
    try:
        fail_resp = client.post(
            f"/api/ai/documents/{doc_id}/summarize",
            headers={"Authorization": f"Bearer {normal_token}"}
        )
        assert fail_resp.status_code == 502
    finally:
        monkeypatch.undo()

    # Consultar historial de resúmenes
    hist_resp = client.get(
        f"/api/ai/documents/{doc_id}/summaries",
        headers={"Authorization": f"Bearer {normal_token}"}
    )
    assert hist_resp.status_code == 200
    assert len(hist_resp.json()) >= 1

def test_legacy_compatibility_endpoints(client, normal_token):
    # Sin token debe ser rechazado (401)
    unauth = client.post("/api/documents/extract", json={"title": "Test"})
    assert unauth.status_code == 401

    headers = {"Authorization": f"Bearer {normal_token}"}

    # /api/documents/extract
    ext_resp = client.post("/api/documents/extract", headers=headers, json={
        "title": "Documento Test",
        "schemaName": "Vendor Invoice",
        "schemaFields": [{"key": "total", "label": "Monto Total", "type": "currency"}]
    })
    assert ext_resp.status_code == 200
    assert "fields" in ext_resp.json()
    assert ext_resp.json()["overallConfidence"] > 90

    # /api/documents/synthesize
    syn_resp = client.post("/api/documents/synthesize", headers=headers, json={
        "documents": [{"title": "Doc A", "id": "1"}],
        "mode": "executive"
    })
    assert syn_resp.status_code == 200
    assert "headline" in syn_resp.json()

    # /api/documents/ask
    ask_resp = client.post("/api/documents/ask", headers=headers, json={
        "document": {"title": "Doc A"},
        "question": "¿Cual es el valor?"
    })
    assert ask_resp.status_code == 200
    assert "answer" in ask_resp.json()

