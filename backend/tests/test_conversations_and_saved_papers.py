"""Tests for conversation persistence, saved papers, and collection paper listing."""

import uuid


def _auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_conversation_crud_and_chat_persistence(rag_client):
    client = rag_client["client"]
    token = rag_client["token"]

    created = client.post(
        "/api/conversations",
        headers=_auth_headers(token),
        json={"title": "RAG follow-up"},
    )
    assert created.status_code == 201
    conversation_id = created.json()["conversation_id"]

    listed = client.get("/api/conversations", headers=_auth_headers(token))
    assert listed.status_code == 200
    assert any(item["conversation_id"] == conversation_id for item in listed.json())

    chat = client.post(
        "/api/chat",
        headers=_auth_headers(token),
        json={
            "message": "What does this paper propose?",
            "document_ids": [rag_client["document_id"]],
            "conversation_id": conversation_id,
        },
    )
    assert chat.status_code == 200
    assert chat.json()["conversation_id"] == conversation_id

    detail = client.get(
        f"/api/conversations/{conversation_id}",
        headers=_auth_headers(token),
    )
    assert detail.status_code == 200
    messages = detail.json()["messages"]
    assert [message["role"] for message in messages] == ["user", "assistant"]
    assert messages[0]["message_content"] == "What does this paper propose?"


def test_conversation_requires_ownership(rag_client):
    client = rag_client["client"]
    owner_token = rag_client["token"]

    created = client.post(
        "/api/conversations",
        headers=_auth_headers(owner_token),
        json={"title": "Private"},
    )
    conversation_id = created.json()["conversation_id"]

    second_user = client.post(
        "/api/auth/register",
        json={
            "name": "Second User",
            "email": "second@lab.edu",
            "password": "TestPassword123",
            "role": "Research Scholar",
        },
    )
    assert second_user.status_code == 201
    other_token = second_user.json()["access_token"]

    response = client.get(
        f"/api/conversations/{conversation_id}",
        headers=_auth_headers(other_token),
    )
    assert response.status_code == 403


def test_saved_papers_endpoints(rag_client):
    client = rag_client["client"]
    token = rag_client["token"]
    paper_id = rag_client["paper_ids"][0]

    initial = client.get("/api/papers/saved", headers=_auth_headers(token))
    assert initial.status_code == 200
    assert initial.json() == []

    saved = client.post(
        f"/api/papers/{paper_id}/save",
        headers=_auth_headers(token),
    )
    assert saved.status_code == 200
    assert saved.json()["paper_id"] == paper_id

    listed = client.get("/api/papers/saved", headers=_auth_headers(token))
    assert listed.status_code == 200
    assert [paper["paper_id"] for paper in listed.json()] == [paper_id]

    removed = client.delete(
        f"/api/papers/{paper_id}/save",
        headers=_auth_headers(token),
    )
    assert removed.status_code == 200

    listed_again = client.get("/api/papers/saved", headers=_auth_headers(token))
    assert listed_again.json() == []


def test_collection_paper_listing(rag_client):
    client = rag_client["client"]
    token = rag_client["token"]
    paper_id = rag_client["paper_ids"][1]

    collection = client.post(
        "/api/collections",
        headers=_auth_headers(token),
        json={"name": "Reading List"},
    )
    assert collection.status_code == 201
    collection_id = collection.json()["collection_id"]

    added = client.post(
        f"/api/collections/{collection_id}/papers",
        headers=_auth_headers(token),
        json={"paper_id": paper_id},
    )
    assert added.status_code == 200

    papers = client.get(
        f"/api/collections/{collection_id}/papers",
        headers=_auth_headers(token),
    )
    assert papers.status_code == 200
    assert [paper["paper_id"] for paper in papers.json()] == [paper_id]


def test_saved_papers_requires_authentication(rag_client):
    client = rag_client["client"]
    paper_id = str(uuid.uuid4())
    assert client.get("/api/papers/saved").status_code == 401
    assert client.post(f"/api/papers/{paper_id}/save").status_code == 401
