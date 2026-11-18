import pytest
from app.core.security import get_password_hash, verify_password, create_access_token, decode_access_token

def test_argon2_password_hashing():
    password = "SuperSecurePassword123!"
    hashed = get_password_hash(password)

    # El hash debe empezar con $argon2
    assert hashed.startswith("$argon2")
    assert hashed != password

    # Verificación positiva
    assert verify_password(password, hashed) is True

    # Verificación negativa
    assert verify_password("WrongPassword!", hashed) is False

def test_jwt_token_creation_and_decoding():
    user_id = 42
    role = "ADMINISTRADOR"
    token = create_access_token(subject=user_id, role=role)

    assert isinstance(token, str)
    assert len(token) > 20

    payload = decode_access_token(token)
    assert payload is not None
    assert payload["sub"] == str(user_id)
    assert payload["role"] == role
    assert "exp" in payload

def test_jwt_invalid_token():
    invalid_token = "invalid.token.payload"
    assert decode_access_token(invalid_token) is None

