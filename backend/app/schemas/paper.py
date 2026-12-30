from typing import Literal
import uuid

from pydantic import BaseModel, Field


SourceKey = Literal[
    "semantic_scholar",
    "openalex",
    "arxiv",
    "crossref",
    "pubmed",
    "europe_pmc",
    "doaj",
    "openaire",
    "plos",
    "datacite",
    "core",
]


class NormalizedPaperCandidate(BaseModel):
    """Normalized publication metadata returned by individual academic integrations."""

    title: str
    abstract: str | None = None
    authors: list[str] = Field(default_factory=list)
    publication_year: int | None = None
    doi: str | None = None
    source: str
    sources_found: list[str] = Field(default_factory=list)
    pdf_url: str | None = None
    access_status: str = "unknown"
    citation_count: int | None = None
    venue: str | None = None
    domain: str | None = None
    publication_type: str | None = None
    external_url: str | None = None


class PaperOut(NormalizedPaperCandidate):
    """Persisted paper record returned to clients (aligned with PRD Section 8.1)."""

    paper_id: uuid.UUID


class SourceSearchStatus(BaseModel):
    """Per-source execution status returned with search responses."""

    source: str
    ok: bool
    count: int = 0
    error: str | None = None


class PaperSearchResponse(BaseModel):
    """Unified multi-source academic search response."""

    query: str
    total: int
    cached: bool = False
    source_statuses: list[SourceSearchStatus] = Field(default_factory=list)
    papers: list[PaperOut] = Field(default_factory=list)


class SourceCatalogItem(BaseModel):
    """Metadata describing a federated academic source."""

    key: SourceKey
    name: str
    description: str
    enabled: bool = True


class SourceCatalogResponse(BaseModel):
    """Catalog of available academic discovery sources."""

    sources: list[SourceCatalogItem] = Field(default_factory=list)
