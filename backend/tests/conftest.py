import os
import sys

os.environ["TESTING"] = "True"

backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import sessionmaker

from app.database.base import Base
from app.database.connection import get_db, engine
from app.main import app
from app.models.user import User
from app.models.category import Category
from app.models.document import Document
from app.core.security import get_password_hash, create_access_token

TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture(autouse=True)
def clean_db():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)

@pytest.fixture()
def db_session():
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()

@pytest.fixture()
def client(db_session):
    def override_get_db():
        session = TestingSessionLocal()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()

@pytest.fixture()
def admin_user(db_session) -> User:
    user = User(
        nombre="Administrador Sistema",
        correo="admin@documind.enterprise",
        password_hash=get_password_hash("AdminSecret2026!"),
        rol="ADMINISTRADOR",
        activo=True
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user

@pytest.fixture()
def normal_user(db_session) -> User:
    user = User(
        nombre="Usuario Auditor",
        correo="auditor@documind.enterprise",
        password_hash=get_password_hash("UserSecret2026!"),
        rol="USUARIO",
        activo=True
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user

@pytest.fixture()
def other_user(db_session) -> User:
    user = User(
        nombre="Otro Usuario",
        correo="otro@documind.enterprise",
        password_hash=get_password_hash("OtroSecret2026!"),
        rol="USUARIO",
        activo=True
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user

@pytest.fixture()
def admin_token(admin_user) -> str:
    return create_access_token(subject=admin_user.id, role=admin_user.rol)

@pytest.fixture()
def normal_token(normal_user) -> str:
    return create_access_token(subject=normal_user.id, role=normal_user.rol)

@pytest.fixture()
def other_token(other_user) -> str:
    return create_access_token(subject=other_user.id, role=other_user.rol)
