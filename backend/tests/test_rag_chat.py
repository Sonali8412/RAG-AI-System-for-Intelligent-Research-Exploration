"""Phase 6/7/11: Tests for semantic search and RAG chat (abstention + retrieval)."""

import uuid


def _make_chunk_results(
    fake_collection,
    document_id: uuid.UUID,
    chunk_id: uuid.UUID,
    user_id: uuid.UUID,
    chunk_text: str = "Retrieval augmented generation improves knowledge-intensive tasks.",
):
    fake_collection.results = {
        "ids": [[str(chunk_id)]],
        "documents": [[chunk_text]],
        "metadatas": [
            [
                {
                    "chunk_id": str(chunk_id),
                    "document_id": str(document_id),
                    "user_id": str(user_id),
                    "page_number": 1,
                    "section_name": "Method",
                    "chunk_sequence": 0,
                }
            ]
        ],
        "distances": [[0.25]],
    }


def test_chat_abstains_when_no_relevant_chunks(rag_client):
    """Empty Chroma retrieval triggers the documented abstention response."""
    client = rag_client["client"]
    token = rag_client["token"]
    doc_id = rag_client["document_id"]

    response = client.post(
        "/api/chat",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "message": "What does this paper propose?",
            "document_ids": [doc_id],
            "top_k": 5,
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["abstained"] is True
    assert body["citations"] == []
    assert "sufficient information" in body["answer"].lower()


def test_chat_rejects_unauthenticated(rag_client):
    """Chat endpoint rejects unauthenticated requests."""
    client = rag_client["client"]
    response = client.post(
        "/api/chat",
        json={"message": "hello", "document_ids": []},
    )
    assert response.status_code == 401


def test_chat_with_retrieved_passage_uses_real_service(rag_client):
    """When retrieval returns a passage, the response includes evidence metadata."""
    client = rag_client["client"]
    token = rag_client["token"]
    doc_id = rag_client["document_id"]

    fake_collection = rag_client["fake_collection"]
    _make_chunk_results(
        fake_collection,
        uuid.UUID(doc_id),
        uuid.UUID(rag_client["chunk_ids"][0]),
        uuid.UUID(rag_client["user_id"]),
    )

    response = client.post(
        "/api/chat",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "message": "Explain RAG.",
            "document_ids": [doc_id],
            "top_k": 5,
        },
    )
    assert response.status_code == 200
    body = response.json()
    # Without a Gemini key the service returns a grounded fallback; it must not abstain
    # when retrieval produced results.
    assert body["abstained"] is False
    assert body["answer"].strip() != ""


def test_semantic_search_returns_ranked_passages(rag_client):
    """Semantic search over ChromaDB returns a chunk with metadata and score."""
    client = rag_client["client"]
    token = rag_client["token"]
    doc_id = rag_client["document_id"]

    fake_collection = rag_client["fake_collection"]
    _make_chunk_results(
        fake_collection,
        uuid.UUID(doc_id),
        uuid.UUID(rag_client["chunk_ids"][0]),
        uuid.UUID(rag_client["user_id"]),
    )

    response = client.post(
        "/api/search/semantic",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "query": "retrieval augmented generation",
            "document_ids": [doc_id],
            "top_k": 5,
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["query"] == "retrieval augmented generation"
    assert len(body["results"]) == 1
    result = body["results"][0]
    assert result["document_id"] == doc_id
    assert result["page_number"] == 1
    assert result["section_name"] == "Method"
    assert 0.0 <= result["score"] <= 1.0
    assert "Retrieval augmented" in result["chunk_text"]


def test_semantic_search_rejects_unauthenticated(rag_client):
    """Semantic search requires an authenticated bearer token."""
    client = rag_client["client"]
    response = client.post(
        "/api/search/semantic",
        json={"query": "x", "top_k": 3},
    )
    assert response.status_code == 401
