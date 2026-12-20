"""Shared pytest fixtures for the RAISE backend test suite.

Fixtures provide an isolated SQLite database, authenticated test clients, and
mocked SentenceTransformer/ChromaDB dependencies so RAG/retrieval endpoints can
be exercised without downloading models or hitting vector stores.
"""

from __future__ import annotations

import uuid
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database.base import Base
from app.database.session import get_db
from app.main import app
from app.models.document import Document, DocumentChunk
from app.models.paper import Paper


class _FakeArray(list):
    def tolist(self):
        return list(self)


class FakeEmbeddingModel:
    """Deterministic placeholder embedding model (4-dim, zero vectors)."""

    def encode(self, texts, convert_to_numpy=False):
        return _FakeArray([[0.0, 0.0, 0.0, 0.0] for _ in texts])


class FakeChromaCollection:
    """Controllable ChromaDB collection stub."""

    def __init__(self, results=None):
        self.results = results or {
            "ids": [[]],
            "documents": [[]],
            "metadatas": [[]],
            "distances": [[]],
        }

    def query(self, **kwargs):
        return self.results

    def add(self, **kwargs):
        return None


class FakeChromaClient:
    """Minimal ChromaDB client stub returning a preconfigured collection."""

    def __init__(self, collection):
        self._collection = collection

    def get_or_create_collection(self, name):
        return self._collection


def _empty_chroma_results():
    return {"ids": [[]], "documents": [[]], "metadatas": [[]], "distances": [[]]}


def _populated_chroma_results(
    document_id: uuid.UUID,
    chunk_id: uuid.UUID,
    user_id: uuid.UUID,
    chunk_text: str = "Retrieval augmented generation methods improve knowledge-intensive tasks.",
):
    return {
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


@pytest.fixture()
def test_db():
    """Yield a fresh SQLite sessionmaker per test."""
    with __import__("tempfile").TemporaryDirectory() as tmpdir:
        db_path = Path(tmpdir) / "test_raise.db"
        engine = create_engine(
            f"sqlite:///{db_path}",
            connect_args={"check_same_thread": False},
        )
        TestingSessionLocal = sessionmaker(
            autocommit=False, autoflush=False, bind=engine
        )
        Base.metadata.create_all(bind=engine)
        yield TestingSessionLocal
        engine.dispose()


@pytest.fixture()
def rag_client(test_db, monkeypatch):
    """Authenticated client with mocked embeddings and empty Chroma retrieval.

    Yields a dict with client, token, paper_ids, document_id, and a reference to
    the fake collection so tests can swap retrieval results.
    """
    fake_embedding = FakeEmbeddingModel()
    fake_collection = FakeChromaCollection(_empty_chroma_results())
    fake_client = FakeChromaClient(fake_collection)

    # Patch the embedding model and ChromaDB client in every module that uses them.
    import builtins
    import sys
    import types

    fake_st_module = types.ModuleType("sentence_transformers")
    fake_st_module.SentenceTransformer = lambda *a, **k: fake_embedding
    sys.modules["sentence_transformers"] = fake_st_module

    fake_chromadb_module = types.ModuleType("chromadb")
    fake_chromadb_module.PersistentClient = lambda *a, **k: fake_client
    sys.modules["chromadb"] = fake_chromadb_module

    original_import = builtins.__import__

    def patched_import(name, *args, **kwargs):
        if name == "sentence_transformers":
            return fake_st_module
        if name == "chromadb":
            return fake_chromadb_module
        return original_import(name, *args, **kwargs)

    monkeypatch.setattr(builtins, "__import__", patched_import)

    def override_get_db():
        db = test_db()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as client:
        reg = client.post(
            "/api/auth/register",
            json={
                "name": "RAG Tester",
                "email": "rag@lab.edu",
                "password": "TestPassword123",
                "role": "Research Scholar",
            },
        )
        token = reg.json()["access_token"]
        user_id = uuid.UUID(reg.json()["user"]["user_id"])

        db = test_db()
        papers = []
        documents = []
        chunks = []
        paper_ids: list[str] = []
        document_ids: list[str] = []
        chunk_ids: list[str] = []
        for i in range(2):
            paper = Paper(
                title=f"Seeded Paper {i + 1}",
                authors=[f"Author {i + 1}"],
                source="Test",
                publication_year=2023,
                abstract="Seeded abstract.",
                doi=f"10.9999/test.{i + 1}",
            )
            db.add(paper)
            db.flush()
            papers.append(paper)
            paper_ids.append(str(paper.paper_id))

            doc = Document(
                user_id=user_id,
                paper_id=paper.paper_id,
                file_path=f"uploads/test_{i}.pdf",
                processing_status="completed",
            )
            db.add(doc)
            db.flush()
            documents.append(doc)
            document_ids.append(str(doc.document_id))

            chunk = DocumentChunk(
                document_id=doc.document_id,
                chunk_text=(
                    "Retrieval augmented generation improves knowledge-intensive "
                    f"tasks with evidence from page {i + 1}."
                ),
                page_number=i + 1,
                section_name="Method",
                embedding_reference=str(i),
            )
            db.add(chunk)
            db.flush()
            chunks.append(chunk)
            chunk_ids.append(str(chunk.chunk_id))
        db.commit()
        db.close()

        yield {
            "client": client,
            "token": token,
            "paper_ids": paper_ids,
            "document_id": document_ids[0],
            "document_ids": document_ids,
            "chunk_ids": chunk_ids,
            "user_id": str(user_id),
            "fake_collection": fake_collection,
        }

    app.dependency_overrides.clear()


@pytest.fixture()
def seeded_collections_client(test_db):
    """Authenticated client with a seeded paper and a per-test DB override."""
    def override_get_db():
        db = test_db()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as client:
        reg = client.post(
            "/api/auth/register",
            json={
                "name": "Collection User",
                "email": "collector@lab.edu",
                "password": "TestPassword123",
                "role": "Research Scholar",
            },
        )
        token = reg.json()["access_token"]
        user_id = uuid.UUID(reg.json()["user"]["user_id"])

        db = test_db()
        paper = Paper(
            title="Collection Paper",
            authors=["Test Author"],
            source="Test",
            publication_year=2024,
        )
        db.add(paper)
        db.commit()
        paper_id = paper.paper_id
        db.close()

        yield {"client": client, "token": token, "paper_id": str(paper_id), "user_id": str(user_id)}

    app.dependency_overrides.clear()
