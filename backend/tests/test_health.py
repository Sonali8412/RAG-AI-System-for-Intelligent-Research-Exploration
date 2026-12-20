from fastapi.testclient import TestClient

from app.database.base import Base
from app.main import app


def test_health_endpoint_returns_ok() -> None:
    """GET /api/health returns 200 with service metadata."""
    with TestClient(app) as client:
        response = client.get("/api/health")

    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["service"] == "RAISE API"
    assert "timestamp" in payload


def test_prd_database_tables_registered() -> None:
    """All nine PRD Section 8.1 tables are registered in SQLAlchemy metadata."""
    expected_tables = {
        "users",
        "papers",
        "documents",
        "document_chunks",
        "collections",
        "collection_papers",
        "conversations",
        "messages",
        "citations",
    }
    assert expected_tables.issubset(set(Base.metadata.tables.keys()))
