import asyncio
from dataclasses import dataclass
import math
import re
import time

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.integrations.arxiv import search_arxiv
from app.integrations.core import search_core
from app.integrations.crossref import search_crossref
from app.integrations.datacite import search_datacite
from app.integrations.doaj import search_doaj
from app.integrations.europe_pmc import search_europe_pmc
from app.integrations.openaire import search_openaire
from app.integrations.openalex import search_openalex
from app.integrations.plos import search_plos
from app.integrations.pubmed import search_pubmed
from app.integrations.semantic_scholar import normalize_doi, search_semantic_scholar
from app.models.paper import Paper
from app.schemas.paper import (
    NormalizedPaperCandidate,
    PaperOut,
    PaperSearchResponse,
    SourceCatalogItem,
    SourceCatalogResponse,
    SourceKey,
    SourceSearchStatus,
)

CACHE_TTL_SECONDS = 300
_TITLE_CLEAN_RE = re.compile(r"[^a-z0-9]+")

_SOURCE_RUNNERS = {
    "semantic_scholar": ("Semantic Scholar", search_semantic_scholar),
    "openalex": ("OpenAlex", search_openalex),
    "arxiv": ("arXiv", search_arxiv),
    "crossref": ("Crossref", search_crossref),
    "pubmed": ("PubMed", search_pubmed),
    "europe_pmc": ("Europe PMC", search_europe_pmc),
    "doaj": ("DOAJ", search_doaj),
    "openaire": ("OpenAIRE", search_openaire),
    "plos": ("PLOS", search_plos),
    "datacite": ("DataCite", search_datacite),
    "core": ("CORE", search_core),
}

SOURCE_CATALOG: dict[str, str] = {
    "semantic_scholar": "AI and multidisciplinary literature with citation graphs",
    "openalex": "250M+ scholarly works across all disciplines",
    "arxiv": "Physics, mathematics, computer science, and quantitative preprints",
    "crossref": "Publisher DOI metadata and citation counts",
    "pubmed": "Biomedical and life sciences literature (NCBI)",
    "europe_pmc": "PubMed, PMC full text, preprints, and life sciences",
    "doaj": "Peer-reviewed open-access journals",
    "openaire": "European research repositories and open publications",
    "plos": "PLOS open-access journal articles",
    "datacite": "Registered research outputs and DOI metadata",
    "core": "Open-access research aggregator (requires CORE_API_KEY)",
}

DEFAULT_SOURCES: tuple[SourceKey, ...] = tuple(SOURCE_CATALOG.keys())


def _source_enabled(key: str) -> bool:
    if key == "core":
        return bool(get_settings().core_api_key)
    return True


def get_source_catalog() -> SourceCatalogResponse:
    """Return metadata for all supported academic discovery sources."""
    return SourceCatalogResponse(
        sources=[
            SourceCatalogItem(
                key=key,  # type: ignore[arg-type]
                name=_SOURCE_RUNNERS[key][0],
                description=SOURCE_CATALOG[key],
                enabled=_source_enabled(key),
            )
            for key in DEFAULT_SOURCES
            if key in _SOURCE_RUNNERS
        ]
    )


def available_source_keys() -> list[SourceKey]:
    """Return the keys of enabled academic sources."""
    return [
        key  # type: ignore[misc]
        for key in DEFAULT_SOURCES
        if key in _SOURCE_RUNNERS and _source_enabled(key)
    ]


@dataclass
class _CacheEntry:
    expires_at: float
    candidates: list[NormalizedPaperCandidate]
    source_statuses: list[SourceSearchStatus]


_SEARCH_CACHE: dict[tuple[str, tuple[str, ...], int], _CacheEntry] = {}


def clear_search_cache() -> None:
    """Clear the in-memory academic search metadata cache."""
    _SEARCH_CACHE.clear()


def _normalize_title_key(title: str) -> str:
    return _TITLE_CLEAN_RE.sub("", title.lower())


def _relevance_score(paper: NormalizedPaperCandidate, query: str) -> float:
    terms = [term for term in _TITLE_CLEAN_RE.split(query.lower()) if len(term) > 2]
    title = paper.title.lower()
    abstract = (paper.abstract or "").lower()
    context = f"{paper.venue or ''} {paper.domain or ''}".lower()
    score = sum(
        (6.0 if term in title else 0.0)
        + (2.0 if term in abstract else 0.0)
        + (1.0 if term in context else 0.0)
        for term in terms
    )
    if paper.citation_count:
        score += min(3.0, math.log1p(paper.citation_count) / 3.0)
    if paper.publication_year:
        score += max(0.0, (paper.publication_year - 2018) * 0.15)
    return score


def _merge_candidate(
    existing: NormalizedPaperCandidate,
    incoming: NormalizedPaperCandidate,
) -> NormalizedPaperCandidate:
    """Merge duplicate publication records while preserving primary provenance."""
    merged_sources = list(existing.sources_found)
    for src in incoming.sources_found:
        if src not in merged_sources:
            merged_sources.append(src)

    best_access = (
        "open_access"
        if "open_access" in (existing.access_status, incoming.access_status)
        else existing.access_status
    )

    best_citations = existing.citation_count
    if incoming.citation_count is not None and (
        best_citations is None or incoming.citation_count > best_citations
    ):
        best_citations = incoming.citation_count

    return existing.model_copy(
        update={
            "abstract": existing.abstract or incoming.abstract,
            "authors": existing.authors if existing.authors else incoming.authors,
            "publication_year": existing.publication_year or incoming.publication_year,
            "doi": existing.doi or incoming.doi,
            "pdf_url": existing.pdf_url or incoming.pdf_url,
            "access_status": best_access,
            "citation_count": best_citations,
            "venue": existing.venue or incoming.venue,
            "domain": existing.domain or incoming.domain,
            "publication_type": existing.publication_type or incoming.publication_type,
            "external_url": existing.external_url or incoming.external_url,
            "sources_found": merged_sources,
        }
    )


def deduplicate_candidates(
    candidates: list[NormalizedPaperCandidate],
) -> list[NormalizedPaperCandidate]:
    """Deduplicate papers across sources using normalized DOI first, then normalized title."""
    merged: list[NormalizedPaperCandidate] = []
    doi_index: dict[str, int] = {}
    title_index: dict[str, int] = {}

    for candidate in candidates:
        doi_key = normalize_doi(candidate.doi)
        title_key = _normalize_title_key(candidate.title)

        match_idx: int | None = None
        if doi_key and doi_key in doi_index:
            match_idx = doi_index[doi_key]
        elif title_key and title_key in title_index:
            match_idx = title_index[title_key]

        if match_idx is not None:
            merged[match_idx] = _merge_candidate(merged[match_idx], candidate)
            if doi_key and doi_key not in doi_index:
                doi_index[doi_key] = match_idx
            if title_key and title_key not in title_index:
                title_index[title_key] = match_idx
        else:
            idx = len(merged)
            merged.append(candidate)
            if doi_key:
                doi_index[doi_key] = idx
            if title_key:
                title_index[title_key] = idx

    return merged


def _upsert_papers(
    db: Session, candidates: list[NormalizedPaperCandidate]
) -> list[PaperOut]:
    """Persist normalized discovery results to the papers table and return PaperOut list."""
    persisted: list[PaperOut] = []

    for cand in candidates:
        doi = normalize_doi(cand.doi)
        existing: Paper | None = None
        if doi:
            existing = db.scalar(select(Paper).where(Paper.doi == doi))
        if existing is None:
            existing = db.scalar(
                select(Paper).where(
                    Paper.title == cand.title, Paper.source == cand.source
                )
            )

        if existing is None:
            existing = Paper(
                title=cand.title,
                abstract=cand.abstract,
                authors=cand.authors,
                publication_year=cand.publication_year,
                doi=doi,
                source=cand.source,
                pdf_url=cand.pdf_url,
                access_status=cand.access_status,
                citation_count=cand.citation_count,
                venue=cand.venue,
                domain=cand.domain,
                publication_type=cand.publication_type,
                external_url=cand.external_url,
            )
            db.add(existing)
            db.flush()
        else:
            existing.abstract = existing.abstract or cand.abstract
            if not existing.authors and cand.authors:
                existing.authors = cand.authors
            existing.publication_year = existing.publication_year or cand.publication_year
            existing.pdf_url = existing.pdf_url or cand.pdf_url
            if cand.access_status == "open_access":
                existing.access_status = "open_access"
            if cand.citation_count is not None and (
                existing.citation_count is None
                or cand.citation_count > existing.citation_count
            ):
                existing.citation_count = cand.citation_count
            existing.venue = existing.venue or cand.venue
            existing.domain = existing.domain or cand.domain
            existing.publication_type = existing.publication_type or cand.publication_type
            existing.external_url = existing.external_url or cand.external_url

        persisted.append(
            PaperOut(
                paper_id=existing.paper_id,
                title=existing.title,
                abstract=existing.abstract,
                authors=existing.authors or [],
                publication_year=existing.publication_year,
                doi=existing.doi,
                source=existing.source,
                sources_found=cand.sources_found or [existing.source],
                pdf_url=existing.pdf_url,
                access_status=existing.access_status,
                citation_count=existing.citation_count,
                venue=existing.venue,
                domain=existing.domain,
                publication_type=existing.publication_type,
                external_url=existing.external_url,
            )
        )

    db.commit()
    return persisted


async def search_academic_papers(
    db: Session,
    *,
    query: str,
    sources: list[SourceKey],
    per_source_limit: int = 8,
    year_from: int | None = None,
    year_to: int | None = None,
    author: str | None = None,
    domain: str | None = None,
    open_access_only: bool = False,
    sort: str = "relevance",
) -> PaperSearchResponse:
    """Search integrated academic APIs, deduplicate, cache, persist, and filter results."""
    cleaned_query = query.strip()
    ordered_sources = tuple(sorted(set(sources)))
    cache_key = (cleaned_query.lower(), ordered_sources, per_source_limit)

    now = time.monotonic()
    cached_entry = _SEARCH_CACHE.get(cache_key)
    from_cache = False

    if cached_entry is not None and cached_entry.expires_at > now:
        deduped = cached_entry.candidates
        source_statuses = cached_entry.source_statuses
        from_cache = True
    else:
        active_sources = [src for src in ordered_sources if src in _SOURCE_RUNNERS]
        tasks = [
            _SOURCE_RUNNERS[src][1](cleaned_query, limit=per_source_limit)
            for src in active_sources
        ]
        raw_results = await asyncio.gather(*tasks, return_exceptions=True)

        combined: list[NormalizedPaperCandidate] = []
        source_statuses = []

        for src, outcome in zip(active_sources, raw_results, strict=True):
            display_name = _SOURCE_RUNNERS[src][0]
            if isinstance(outcome, Exception):
                source_statuses.append(
                    SourceSearchStatus(
                        source=display_name,
                        ok=False,
                        count=0,
                        error=str(outcome),
                    )
                )
            else:
                source_statuses.append(
                    SourceSearchStatus(
                        source=display_name,
                        ok=True,
                        count=len(outcome),
                    )
                )
                combined.extend(outcome)

        deduped = deduplicate_candidates(combined)
        # Only cache when at least one source succeeded
        if any(s.ok for s in source_statuses):
            _SEARCH_CACHE[cache_key] = _CacheEntry(
                expires_at=now + CACHE_TTL_SECONDS,
                candidates=deduped,
                source_statuses=source_statuses,
            )

    # Apply post-retrieval filters
    author_q = (author or "").strip().lower()
    domain_q = (domain or "").strip().lower()

    filtered: list[NormalizedPaperCandidate] = []
    for paper in deduped:
        if open_access_only and paper.access_status != "open_access":
            continue
        if year_from is not None and (
            paper.publication_year is None or paper.publication_year < year_from
        ):
            continue
        if year_to is not None and (
            paper.publication_year is None or paper.publication_year > year_to
        ):
            continue
        if author_q and not any(author_q in a.lower() for a in paper.authors):
            continue
        if domain_q and domain_q != "all domains":
            haystack = f"{paper.domain or ''} {paper.venue or ''} {paper.title}".lower()
            if domain_q not in haystack:
                continue
        filtered.append(paper)

    if sort == "newest":
        filtered.sort(key=lambda p: p.publication_year or 0, reverse=True)
    elif sort == "cited":
        filtered.sort(key=lambda p: p.citation_count or 0, reverse=True)
    else:
        filtered.sort(
            key=lambda p: (
                _relevance_score(p, cleaned_query),
                p.citation_count or 0,
                p.publication_year or 0,
            ),
            reverse=True,
        )

    persisted_papers = _upsert_papers(db, filtered)

    return PaperSearchResponse(
        query=cleaned_query,
        total=len(persisted_papers),
        cached=from_cache,
        source_statuses=source_statuses,
        papers=persisted_papers,
    )
