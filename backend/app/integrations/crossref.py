import re

import httpx

from app.core.config import get_settings
from app.integrations.semantic_scholar import normalize_doi
from app.schemas.paper import NormalizedPaperCandidate

_TAG_RE = re.compile(r"<[^>]+>")


def _clean_jats(text: str | None) -> str | None:
    if not text:
        return None
    stripped = _TAG_RE.sub(" ", text)
    cleaned = " ".join(stripped.split())
    return cleaned or None


def _parse_crossref_item(item: dict) -> NormalizedPaperCandidate | None:
    titles = item.get("title") or []
    title = " ".join(str(titles[0]).split()) if titles else ""
    if not title:
        return None

    authors: list[str] = []
    for author in item.get("author") or []:
        given = (author.get("given") or "").strip()
        family = (author.get("family") or "").strip()
        full_name = f"{given} {family}".strip() or (author.get("name") or "").strip()
        if full_name:
            authors.append(full_name)

    pub_year: int | None = None
    for date_key in ("published-print", "published-online", "issued", "created"):
        parts = (item.get(date_key) or {}).get("date-parts") or []
        if parts and parts[0] and isinstance(parts[0][0], int):
            pub_year = parts[0][0]
            break

    pdf_url: str | None = None
    for link in item.get("link") or []:
        if (link.get("content-type") or "").lower() == "application/pdf":
            pdf_url = link.get("URL")
            break

    containers = item.get("container-title") or []
    subjects = item.get("subject") or []

    return NormalizedPaperCandidate(
        title=title,
        abstract=_clean_jats(item.get("abstract")),
        authors=authors,
        publication_year=pub_year,
        doi=normalize_doi(item.get("DOI")),
        source="Crossref",
        sources_found=["Crossref"],
        pdf_url=pdf_url,
        access_status="open_access" if pdf_url else "restricted",
        citation_count=item.get("is-referenced-by-count"),
        venue=str(containers[0]).strip() if containers else item.get("publisher"),
        domain=str(subjects[0]).strip() if subjects else None,
        publication_type=item.get("type"),
        external_url=item.get("URL"),
    )


async def search_crossref(
    query: str,
    limit: int = 10,
    client: httpx.AsyncClient | None = None,
) -> list[NormalizedPaperCandidate]:
    """Query Crossref Works API for DOI-verified academic metadata."""
    settings = get_settings()
    url = f"{settings.crossref_api_base_url.rstrip('/')}/works"
    params: dict[str, str | int] = {
        "query": query,
        "rows": min(max(limit, 1), 25),
    }
    if settings.crossref_mailto:
        params["mailto"] = settings.crossref_mailto

    headers = {
        "Accept": "application/json",
        "User-Agent": (
            f"RAISE/0.1 (mailto:{settings.crossref_mailto})"
            if settings.crossref_mailto
            else "RAISE/0.1"
        ),
    }

    owns_client = client is None
    active_client = client or httpx.AsyncClient(
        timeout=settings.academic_api_timeout_seconds
    )
    try:
        response = await active_client.get(url, params=params, headers=headers)
        if response.status_code == 429:
            raise RuntimeError("Crossref rate limit reached (429).")
        response.raise_for_status()
        payload = response.json()
    finally:
        if owns_client:
            await active_client.aclose()

    items = (payload.get("message") or {}).get("items") or []
    parsed = [_parse_crossref_item(item) for item in items]
    return [p for p in parsed if p is not None]


async def fetch_crossref_by_doi(
    doi: str,
    client: httpx.AsyncClient | None = None,
) -> NormalizedPaperCandidate | None:
    """Verify and retrieve canonical metadata for a specific DOI from Crossref."""
    cleaned_doi = normalize_doi(doi)
    if not cleaned_doi:
        return None
    settings = get_settings()
    url = f"{settings.crossref_api_base_url.rstrip('/')}/works/{cleaned_doi}"

    owns_client = client is None
    active_client = client or httpx.AsyncClient(
        timeout=settings.academic_api_timeout_seconds
    )
    try:
        response = await active_client.get(
            url, headers={"Accept": "application/json"}
        )
        if response.status_code == 404:
            return None
        response.raise_for_status()
        payload = response.json()
    finally:
        if owns_client:
            await active_client.aclose()

    item = payload.get("message")
    return _parse_crossref_item(item) if isinstance(item, dict) else None
