from fastapi.testclient import TestClient

from app.main import app


def _register_user(client: TestClient, email: str, name: str = "Note User") -> str:
    res = client.post(
        "/api/auth/register",
        json={
            "name": name,
            "email": email,
            "password": "StrongPassword123",
            "role": "Research Scholar",
        },
    )
    assert res.status_code == 201
    return res.json()["access_token"]


def test_notes_crud_and_user_isolation(test_db) -> None:
    """Notes persist across requests and are isolated per authenticated user."""
    with TestClient(app) as client:
        token_a = _register_user(client, "note_a@lab.edu", "User A")
        token_b = _register_user(client, "note_b@lab.edu", "User B")

        # Create note as User A
        create_res = client.post(
            "/api/notes",
            headers={"Authorization": f"Bearer {token_a}"},
            json={
                "title": "Reflection Token Thresholds",
                "content": "Initial observation [Paper 2, Page 4].",
                "tag": "Self-RAG (2024)",
                "linked_paper_label": "Self-RAG (Asai et al., 2024)",
            },
        )
        assert create_res.status_code == 201
        note = create_res.json()
        note_id = note["note_id"]
        assert note["title"] == "Reflection Token Thresholds"

        # User A sees the note; User B does not
        list_a = client.get(
            "/api/notes", headers={"Authorization": f"Bearer {token_a}"}
        )
        assert list_a.status_code == 200
        assert len(list_a.json()) == 1

        list_b = client.get(
            "/api/notes", headers={"Authorization": f"Bearer {token_b}"}
        )
        assert list_b.status_code == 200
        assert list_b.json() == []

        # User B cannot update or delete User A's note
        patch_b = client.patch(
            f"/api/notes/{note_id}",
            headers={"Authorization": f"Bearer {token_b}"},
            json={"title": "Hijacked"},
        )
        assert patch_b.status_code == 403

        del_b = client.delete(
            f"/api/notes/{note_id}",
            headers={"Authorization": f"Bearer {token_b}"},
        )
        assert del_b.status_code == 403

        # User A can update and delete their own note
        patch_a = client.patch(
            f"/api/notes/{note_id}",
            headers={"Authorization": f"Bearer {token_a}"},
            json={"content": "Updated observation with verified citation."},
        )
        assert patch_a.status_code == 200
        assert "Updated observation" in patch_a.json()["content"]

        del_a = client.delete(
            f"/api/notes/{note_id}",
            headers={"Authorization": f"Bearer {token_a}"},
        )
        assert del_a.status_code == 200

        list_a_after = client.get(
            "/api/notes", headers={"Authorization": f"Bearer {token_a}"}
        )
        assert list_a_after.status_code == 200
        assert list_a_after.json() == []
