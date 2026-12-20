import uuid

import jwt
from fastapi.testclient import TestClient

from app.core import security
from app.core.config import Settings
from app.database.session import get_db
from app.main import app
from app.models.user import User


def _client(test_db):
    def override_get_db():
        db = test_db()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    return TestClient(app)


def _supabase_token(user_id: uuid.UUID, email: str) -> str:
    return jwt.encode(
        {
            "sub": str(user_id),
            "email": email,
            "aud": "authenticated",
            "role": "authenticated",
            "user_metadata": {"name": "Supabase Researcher"},
        },
        "supabase-test-jwt-secret-with-at-least-32-bytes",
        algorithm="HS256",
    )


def test_supabase_jwt_provisions_public_user(test_db, monkeypatch):
    monkeypatch.setattr(
        security,
        "get_settings",
        lambda: Settings(
            auth_jwt_secret="local-test-jwt-secret-with-at-least-32-bytes",
            supabase_jwt_secret="supabase-test-jwt-secret-with-at-least-32-bytes",
            app_env="development",
        ),
    )
    user_id = uuid.uuid4()
    token = _supabase_token(user_id, "supabase@lab.edu")

    with _client(test_db) as client:
        response = client.get(
            "/api/auth/me",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 200
    body = response.json()
    assert body["user_id"] == str(user_id)
    assert body["email"] == "supabase@lab.edu"
    assert body["name"] == "Supabase Researcher"

    app.dependency_overrides.clear()


def test_supabase_identity_cannot_adopt_existing_email(test_db, monkeypatch):
    monkeypatch.setattr(
        security,
        "get_settings",
        lambda: Settings(
            auth_jwt_secret="local-test-jwt-secret-with-at-least-32-bytes",
            supabase_jwt_secret="supabase-test-jwt-secret-with-at-least-32-bytes",
            app_env="development",
        ),
    )
    db = test_db()
    db.add(
        User(
            user_id=uuid.uuid4(),
            name="Local User",
            email="conflict@lab.edu",
            role="Research Scholar",
        )
    )
    db.commit()
    db.close()

    with _client(test_db) as client:
        response = client.get(
            "/api/auth/me",
            headers={
                "Authorization": f"Bearer {_supabase_token(uuid.uuid4(), 'conflict@lab.edu')}"
            },
        )

    assert response.status_code == 401
    app.dependency_overrides.clear()
