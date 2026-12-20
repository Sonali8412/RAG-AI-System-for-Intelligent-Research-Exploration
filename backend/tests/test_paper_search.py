import tempfile
from pathlib import Path

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database.base import Base
from app.database.session import get_db
from app.integrations.arxiv import parse_arxiv_feed
from app.integrations.openalex import reconstruct_openalex_abstract
from app.main import app
from app.schemas.paper import NormalizedPaperCandidate
from app.services import paper_search_service


@pytest.fixture()
def auth_client() -> tuple[TestClient, str]:
    """Provide an isolated SQLite DB, TestClient, and authenticated Bearer token."""
    paper_search_service.clear_search_cache()
    with tempfile.TemporaryDirectory() as tmpdir:
        db_path = Path(tmpdir) / "test_papers.db"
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
        with TestClient(app) as client:
            reg = client.post(
                "/api/auth/register",
                json={
                    "name": "Search Tester",
                    "email": "searcher@lab.edu",
                    "password": "TestPassword123",
                    "role": "Research Scholar",
                },
            )
            token = reg.json()["access_token"]
            yield client, token
        app.dependency_overrides.clear()
        engine.dispose()


def test_openalex_abstract_and_arxiv_xml_parsers() -> None:
    """OpenAlex inverted index and arXiv Atom XML parse into clean metadata."""
    abstract = reconstruct_openalex_abstract(
        {"Retrieval": [0], "augmented": [1], "generation": [2], "works.": [3]}
    )
    assert abstract == "Retrieval augmented generation works."

    sample_atom = """<?xml version="1.0" encoding="UTF-8"?>
    <feed xmlns="http://www.w3.org/2005/Atom" xmlns:arxiv="http://arxiv.org/schemas/atom">
      <entry>
        <id>http://arxiv.org/abs/2310.11511v1</id>
        <published>2023-10-17T00:00:00Z</published>
        <title>Self-RAG: Learning to Retrieve, Generate, and Critique</title>
        <summary>Adaptive retrieval with reflection tokens.</summary>
        <author><name>Akari Asai</name></author>
        <arxiv:primary_category term="cs.CL"/>
        <link title="pdf" type="application/pdf" href="https://arxiv.org/pdf/2310.11511"/>
      </entry>
    </feed>"""
    parsed = parse_arxiv_feed(sample_atom)
    assert len(parsed) == 1
    assert parsed[0].source == "arXiv"
    assert parsed[0].publication_year == 2023
    assert parsed[0].doi == "10.48550/arxiv.2310.11511"
    assert parsed[0].pdf_url == "https://arxiv.org/pdf/2310.11511"


def test_search_dedup_partial_failure_caching_and_detail_lookup(
    auth_client: tuple[TestClient, str],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Multi-source search deduplicates by DOI, handles partial failure, caches, and serves /api/papers/{id}."""
    client, token = auth_client
    call_counts = {"semantic_scholar": 0, "openalex": 0, "arxiv": 0, "crossref": 0}

    async def mock_semantic_scholar(query: str, limit: int = 10):
        call_counts["semantic_scholar"] += 1
        raise RuntimeError("Semantic Scholar rate limit reached (429).")

    async def mock_openalex(query: str, limit: int = 10):
        call_counts["openalex"] += 1
        return [
            NormalizedPaperCandidate(
                title="Self-RAG: Learning to Retrieve, Generate, and Critique",
                abstract=None,
                authors=["Akari Asai"],
                publication_year=2024,
                doi="10.48550/arXiv.2310.11511",
                source="OpenAlex",
                sources_found=["OpenAlex"],
                pdf_url=None,
                access_status="restricted",
                citation_count=912,
                venue="ICLR",
                domain="Natural Language Processing",
            )
        ]

    async def mock_arxiv(query: str, limit: int = 10):
        call_counts["arxiv"] += 1
        return [
            NormalizedPaperCandidate(
                title="Self-RAG: Learning to Retrieve, Generate, and Critique",
                abstract="Adaptive retrieval with reflection tokens.",
                authors=["Akari Asai", "Zeqiu Wu"],
                publication_year=2023,
                doi="10.48550/arxiv.2310.11511",
                source="arXiv",
                sources_found=["arXiv"],
                pdf_url="https://arxiv.org/pdf/2310.11511",
                access_status="open_access",
                citation_count=None,
                venue="arXiv Preprint",
                domain="cs.CL",
            )
        ]

    async def mock_crossref(query: str, limit: int = 10):
        call_counts["crossref"] += 1
        return []

    monkeypatch.setattr(
        paper_search_service,
        "_SOURCE_RUNNERS",
        {
            "semantic_scholar": ("Semantic Scholar", mock_semantic_scholar),
            "openalex": ("OpenAlex", mock_openalex),
            "arxiv": ("arXiv", mock_arxiv),
            "crossref": ("Crossref", mock_crossref),
        },
    )

    # Unauthenticated request rejected
    unauth = client.get("/api/papers/search?q=self-rag")
    assert unauth.status_code == 401

    # First authenticated search: merges OpenAlex + arXiv duplicate, handles 429 cleanly
    res1 = client.get(
        "/api/papers/search?q=self-rag",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res1.status_code == 200
    body1 = res1.json()
    assert body1["cached"] is False
    assert body1["total"] == 1
    paper = body1["papers"][0]
    assert paper["doi"] == "10.48550/arxiv.2310.11511"
    assert paper["pdf_url"] == "https://arxiv.org/pdf/2310.11511"
    assert paper["abstract"] == "Adaptive retrieval with reflection tokens."
    assert paper["citation_count"] == 912
    assert set(paper["sources_found"]) == {"OpenAlex", "arXiv"}

    statuses = {s["source"]: s for s in body1["source_statuses"]}
    assert statuses["Semantic Scholar"]["ok"] is False
    assert statuses["OpenAlex"]["ok"] is True

    # Second identical search hits cache without calling upstream runners again
    res2 = client.get(
        "/api/papers/search?q=self-rag",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res2.status_code == 200
    assert res2.json()["cached"] is True
    assert call_counts["openalex"] == 1

    # Detail lookup by persisted paper_id succeeds
    detail = client.get(
        f"/api/papers/{paper['paper_id']}",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert detail.status_code == 200
    assert detail.json()["title"] == paper["title"]
