def test_register_new_user(client):
    response = client.post("/api/auth/register", json={
        "nombre": "Nuevo Usuario",
        "correo": "nuevo@documind.enterprise",
        "password": "PasswordValido123!",
        "rol": "USUARIO"
    })
    assert response.status_code == 201
    data = response.json()
    assert data["nombre"] == "Nuevo Usuario"
    assert data["correo"] == "nuevo@documind.enterprise"
    assert data["rol"] == "USUARIO"
    assert data["activo"] is True
    assert "password_hash" not in data  # No debe exponer hash

def test_register_duplicate_email(client, normal_user):
    response = client.post("/api/auth/register", json={
        "nombre": "Duplicado",
        "correo": normal_user.correo,
        "password": "OtraPassword123!"
    })
    assert response.status_code == 400
    assert "Ya existe un usuario" in response.json()["detail"]

def test_login_success(client, normal_user):
    response = client.post("/api/auth/login", json={
        "correo": normal_user.correo,
        "password": "UserSecret2026!"
    })
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["user"]["correo"] == normal_user.correo

def test_login_wrong_password(client, normal_user):
    response = client.post("/api/auth/login", json={
        "correo": normal_user.correo,
        "password": "BadPassword123"
    })
    assert response.status_code == 401

def test_get_current_user_me(client, normal_token, normal_user):
    response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {normal_token}"})
    assert response.status_code == 200
    data = response.json()
    assert data["correo"] == normal_user.correo
    assert data["id"] == normal_user.id

def test_unauthenticated_access_denied(client):
    response = client.get("/api/auth/me")
    assert response.status_code == 401

def test_public_register_blocks_admin_escalation(client):
    response = client.post("/api/auth/register", json={
        "nombre": "Atacante",
        "correo": "atacante@documind.enterprise",
        "password": "PasswordValido123!",
        "rol": "ADMINISTRADOR"
    })
    assert response.status_code == 201
    assert response.json()["rol"] == "USUARIO"

def test_audit_logs_and_health_ready(client, admin_token, normal_token):
    ready = client.get("/api/health/ready")
    assert ready.status_code == 200
    assert ready.json()["database"] is True

    # Usuario normal no puede consultar bitácora de auditoría
    denied = client.get("/api/audit/logs", headers={"Authorization": f"Bearer {normal_token}"})
    assert denied.status_code == 403

    # Admin sí puede consultar bitácora
    allowed = client.get("/api/audit/logs", headers={"Authorization": f"Bearer {admin_token}"})
    assert allowed.status_code == 200
    assert isinstance(allowed.json(), list)

