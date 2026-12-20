import tempfile
from pathlib import Path

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database.base import Base
from app.database.session import get_db
from app.main import app


@pytest.fixture()
def client() -> TestClient:
    """Provide an isolated SQLite database and TestClient per test."""
    with tempfile.TemporaryDirectory() as tmpdir:
        db_path = Path(tmpdir) / "test_auth.db"
        engine = create_engine(
            f"sqlite:///{db_path}",
            connect_args={"check_same_thread": False},
        )
        TestingSessionLocal = sessionmaker(
            autocommit=False, autoflush=False, bind=engine
        )
        Base.metadata.create_all(bind=engine)

        def override_get_db():
            db = TestingSessionLocal()
            try:
                yield db
            finally:
                db.close()

        app.dependency_overrides[get_db] = override_get_db
        with TestClient(app) as test_client:
            yield test_client
        app.dependency_overrides.clear()
        engine.dispose()


def test_register_login_me_and_logout_flow(client: TestClient) -> None:
    """Users can register, inspect session, log out (revoking token), and log back in."""
    reg_res = client.post(
        "/api/auth/register",
        json={
            "name": "Dr. Elena Rostova",
            "email": "elena@stanford.edu",
            "password": "StrongPassword123",
            "role": "Principal Investigator",
        },
    )
    assert reg_res.status_code == 201
    token = reg_res.json()["access_token"]
    assert reg_res.json()["user"]["email"] == "elena@stanford.edu"

    # Duplicate email returns 409
    dup_res = client.post(
        "/api/auth/register",
        json={
            "name": "Elena Duplicate",
            "email": "ELENA@stanford.edu",
            "password": "StrongPassword123",
            "role": "Research Scholar",
        },
    )
    assert dup_res.status_code == 409

    # Unauthenticated /me returns 401
    unauth_res = client.get("/api/auth/me")
    assert unauth_res.status_code == 401

    # Authenticated /me returns profile
    me_res = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_res.status_code == 200
    assert me_res.json()["name"] == "Dr. Elena Rostova"

    # Logout revokes active token
    logout_res = client.post(
        "/api/auth/logout",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert logout_res.status_code == 200

    revoked_me = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert revoked_me.status_code == 401

    # Login with invalid password returns 401
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "elena@stanford.edu", "password": "WrongPassword"},
    )
    assert bad_login.status_code == 401

    # Valid login issues fresh token
    good_login = client.post(
        "/api/auth/login",
        json={"email": "elena@stanford.edu", "password": "StrongPassword123"},
    )
    assert good_login.status_code == 200
    assert good_login.json()["access_token"]


def test_password_recovery_flow(client: TestClient) -> None:
    """Forgot password + reset password allows login with updated credentials."""
    client.post(
        "/api/auth/register",
        json={
            "name": "Scholar One",
            "email": "scholar@mit.edu",
            "password": "InitialPassword1",
            "role": "PhD / Graduate Student",
        },
    )

    forgot_res = client.post(
        "/api/auth/forgot-password",
        json={"email": "scholar@mit.edu"},
    )
    assert forgot_res.status_code == 200
    reset_token = forgot_res.json()["reset_token"]
    assert reset_token

    reset_res = client.post(
        "/api/auth/reset-password",
        json={"token": reset_token, "new_password": "UpdatedPassword2"},
    )
    assert reset_res.status_code == 200

    old_login = client.post(
        "/api/auth/login",
        json={"email": "scholar@mit.edu", "password": "InitialPassword1"},
    )
    assert old_login.status_code == 401

    new_login = client.post(
        "/api/auth/login",
        json={"email": "scholar@mit.edu", "password": "UpdatedPassword2"},
    )
    assert new_login.status_code == 200


def test_user_document_isolation_enforced(client: TestClient) -> None:
    """User B cannot read or delete private documents owned by User A."""
    user_a = client.post(
        "/api/auth/register",
        json={
            "name": "User A",
            "email": "usera@lab.edu",
            "password": "PasswordA123",
            "role": "Research Scholar",
        },
    ).json()
    user_b = client.post(
        "/api/auth/register",
        json={
            "name": "User B",
            "email": "userb@lab.edu",
            "password": "PasswordB123",
            "role": "Research Scholar",
        },
    ).json()

    create_doc = client.post(
        "/api/documents",
        headers={"Authorization": f"Bearer {user_a['access_token']}"},
        json={"file_path": "uploads/user_a_paper.pdf"},
    )
    assert create_doc.status_code == 201
    doc_id = create_doc.json()["document_id"]

    # User B's list does not include User A's document
    list_b = client.get(
        "/api/documents",
        headers={"Authorization": f"Bearer {user_b['access_token']}"},
    )
    assert list_b.status_code == 200
    assert list_b.json() == []

    # User B direct access or delete is forbidden (403)
    get_b = client.get(
        f"/api/documents/{doc_id}",
        headers={"Authorization": f"Bearer {user_b['access_token']}"},
    )
    assert get_b.status_code == 403

    del_b = client.delete(
        f"/api/documents/{doc_id}",
        headers={"Authorization": f"Bearer {user_b['access_token']}"},
    )
    assert del_b.status_code == 403
