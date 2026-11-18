def test_admin_create_category(client, admin_token):
    response = client.post(
        "/api/categories",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"nombre": "Contratos Comerciales", "descripcion": "Acuerdos y MSA"}
    )
    assert response.status_code == 201
    data = response.json()
    assert data["nombre"] == "Contratos Comerciales"
    assert data["descripcion"] == "Acuerdos y MSA"
    assert "id" in data

def test_user_cannot_create_category(client, normal_token):
    response = client.post(
        "/api/categories",
        headers={"Authorization": f"Bearer {normal_token}"},
        json={"nombre": "Categoria Prohibida", "descripcion": "No autorizada"}
    )
    # Debe rechazar con 403 Forbidden por no ser ADMINISTRADOR
    assert response.status_code == 403

def test_list_categories(client, normal_token, admin_token):
    # Crear una categoría primero con admin
    client.post(
        "/api/categories",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"nombre": "Facturas Proveedores", "descripcion": "Invoices"}
    )

    # Usuario normal puede listar
    response = client.get("/api/categories", headers={"Authorization": f"Bearer {normal_token}"})
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 1
    assert any(c["nombre"] == "Facturas Proveedores" for c in data)

def test_admin_update_category(client, admin_token):
    create_resp = client.post(
        "/api/categories",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"nombre": "Estados Financieros", "descripcion": "Balances"}
    )
    cat_id = create_resp.json()["id"]

    update_resp = client.put(
        f"/api/categories/{cat_id}",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"nombre": "Balances Consolidados", "descripcion": "Actualizado"}
    )
    assert update_resp.status_code == 200
    assert update_resp.json()["nombre"] == "Balances Consolidados"

def test_admin_delete_category(client, admin_token):
    create_resp = client.post(
        "/api/categories",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"nombre": "Para Borrar", "descripcion": "Temporal"}
    )
    cat_id = create_resp.json()["id"]

    del_resp = client.delete(f"/api/categories/{cat_id}", headers={"Authorization": f"Bearer {admin_token}"})
    assert del_resp.status_code == 204

    # Verificar que ya no existe
    get_resp = client.get(f"/api/categories/{cat_id}", headers={"Authorization": f"Bearer {admin_token}"})
    assert get_resp.status_code == 404

