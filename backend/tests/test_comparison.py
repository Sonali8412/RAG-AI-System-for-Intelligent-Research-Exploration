"""Phase 9/11: Tests for multi-paper comparison with citations."""

import uuid


def test_compare_two_papers_returns_parameters_and_citations(rag_client):
    """Comparison returns the full parameter matrix and references real chunks."""
    client = rag_client["client"]
    token = rag_client["token"]
    paper_ids = rag_client["paper_ids"]

    response = client.post(
        "/api/papers/compare",
        headers={"Authorization": f"Bearer {token}"},
        json={"paper_ids": paper_ids},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["comparison_id"]

    parameters = {p["parameter"]: p["values"] for p in body["parameters"]}
    for expected in [
        "Research Objective",
        "Methodology",
        "Dataset",
        "Experimental Setup",
        "Results",
        "Limitations",
        "Future Scope",
    ]:
        assert expected in parameters

    # Every compared paper appears in each parameter's values map.
    for param_values in parameters.values():
        assert paper_ids[0] in param_values
        assert paper_ids[1] in param_values

    # Citations reference real chunks from the seeded documents.
    assert len(body["citations"]) > 0
    for cit in body["citations"]:
        assert cit["chunk_id"]
        assert cit["document_id"]
        assert cit["label"].startswith("[Doc")


def test_compare_requires_two_papers(rag_client):
    """Comparison rejects fewer than two paper IDs."""
    client = rag_client["client"]
    token = rag_client["token"]
    paper_ids = rag_client["paper_ids"]

    response = client.post(
        "/api/papers/compare",
        headers={"Authorization": f"Bearer {token}"},
        json={"paper_ids": [paper_ids[0]]},
    )
    assert response.status_code == 422


def test_compare_rejects_unknown_paper(rag_client):
    """Comparison returns 404 when one of the requested papers does not exist."""
    client = rag_client["client"]
    token = rag_client["token"]
    paper_ids = rag_client["paper_ids"]

    missing = str(uuid.uuid4())
    response = client.post(
        "/api/papers/compare",
        headers={"Authorization": f"Bearer {token}"},
        json={"paper_ids": [paper_ids[0], missing]},
    )
    assert response.status_code == 404
