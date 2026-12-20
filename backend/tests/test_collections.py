"""Phase 10/11: Tests for research collections CRUD and paper membership."""

def test_create_list_and_add_remove_collection(seeded_collections_client):
    """Collections are user-scoped and support adding/removing papers."""
    client = seeded_collections_client["client"]
    token = seeded_collections_client["token"]
    paper_id = seeded_collections_client["paper_id"]

    headers = {"Authorization": f"Bearer {token}"}

    # Unauthenticated list is rejected.
    assert client.get("/api/collections").status_code == 401

    # Create a collection.
    create = client.post(
        "/api/collections",
        headers=headers,
        json={"name": "Agentic RAG Evaluations"},
    )
    assert create.status_code == 201
    collection_id = create.json()["collection_id"]
    assert create.json()["paper_count"] == 0

    # Add a paper to the collection.
    add = client.post(
        f"/api/collections/{collection_id}/papers",
        headers=headers,
        json={"paper_id": paper_id},
    )
    assert add.status_code in (200, 201)
    assert add.json()["paper_id"] == paper_id

    # Adding the same paper again is a conflict.
    dup = client.post(
        f"/api/collections/{collection_id}/papers",
        headers=headers,
        json={"paper_id": paper_id},
    )
    assert dup.status_code == 409

    # List reflects the paper count.
    listed = client.get("/api/collections", headers=headers)
    assert listed.status_code == 200
    coll = next(c for c in listed.json() if c["collection_id"] == collection_id)
    assert coll["paper_count"] == 1

    # Remove the paper.
    remove = client.delete(
        f"/api/collections/{collection_id}/papers/{paper_id}",
        headers=headers,
    )
    assert remove.status_code == 200
    assert remove.json()["message"]

    # Paper count is now zero.
    listed2 = client.get("/api/collections", headers=headers)
    coll2 = next(c for c in listed2.json() if c["collection_id"] == collection_id)
    assert coll2["paper_count"] == 0


def test_collection_isolation_between_users(seeded_collections_client):
    """A different user cannot add/remove papers in another user's collection."""
    client = seeded_collections_client["client"]
    token = seeded_collections_client["token"]
    paper_id = seeded_collections_client["paper_id"]

    headers = {"Authorization": f"Bearer {token}"}
    create = client.post("/api/collections", headers=headers, json={"name": "Private"})
    assert create.status_code == 201
    collection_id = create.json()["collection_id"]

    # Register an attacker user.
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Attacker",
            "email": "attacker@lab.edu",
            "password": "AttackerPassword123",
            "role": "Research Scholar",
        },
    )
    attacker_token = reg.json()["access_token"]

    # Attacker tries to add a paper to the victim's collection.
    attempt = client.post(
        f"/api/collections/{collection_id}/papers",
        headers={"Authorization": f"Bearer {attacker_token}"},
        json={"paper_id": paper_id},
    )
    assert attempt.status_code == 403

    # Attacker cannot list the victim's collections.
    listed = client.get("/api/collections", headers={"Authorization": f"Bearer {attacker_token}"})
    assert listed.status_code == 200
    assert all(c["collection_id"] != collection_id for c in listed.json())
