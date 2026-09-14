from __future__ import annotations

import jwt
import pytest
from fastapi.testclient import TestClient

from api.core.config import Settings
from api.main import app
from api.security import auth as auth_module

TEST_SECRET = "test-secret"


@pytest.fixture(autouse=True)
def _use_test_secret(monkeypatch):
    monkeypatch.setattr(auth_module, "settings", Settings(supabase_jwt_secret=TEST_SECRET))


def _make_token(secret: str = TEST_SECRET, **overrides) -> str:
    payload = {
        "sub": "11111111-1111-1111-1111-111111111111",
        "email": "student@example.com",
        "aud": "authenticated",
        "iat": 0,
        "exp": 9_999_999_999,
    }
    payload.update(overrides)
    return jwt.encode(payload, secret, algorithm="HS256")


def test_me_without_token_is_unauthorized():
    client = TestClient(app)
    response = client.get("/me")
    assert response.status_code == 401


def test_me_with_wrong_secret_is_unauthorized():
    client = TestClient(app)
    token = _make_token(secret="wrong-secret")
    response = client.get("/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 401


def test_me_with_valid_token_returns_user():
    client = TestClient(app)
    token = _make_token()
    response = client.get("/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    body = response.json()
    assert body["id"] == "11111111-1111-1111-1111-111111111111"
    assert body["email"] == "student@example.com"
