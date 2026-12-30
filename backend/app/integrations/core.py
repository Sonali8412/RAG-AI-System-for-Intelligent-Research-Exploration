import httpx

from app.core.config import get_settings
from app.integrations.common import clean_text, fetch_academic_json, parse_count, parse_year
from app.integrations.semantic_scholar import normalize_doi
from app.schemas.paper import NormalizedPaperCandidate


def _parse_core_item(item: dict) -> NormalizedPaperCandidate | None:
    title = clean_text(item.get("title"))
    if not title:
        return None

    authors: list[str] = []
    for author in item.get("authors") or []:
        if isinstance(author, str):
            name = clean_text(author)
        elif isinstance(author, dict):
            name = clean_text(author.get("name"))
        else:
            name = None
        if name:
            authors.append(name)

    journal = item.get("journal") or {}
    venue = clean_text(journal.get("name")) if isinstance(journal, dict) else clean_text(journal)

    subjects = [
        clean_text(subject)
        for subject in (item.get("subjects") or [])
        if clean_text(subject)
    ]

    pdf_url = clean_text(item.get("downloadUrl"))
    if not pdf_url:
        for url in item.get("sourceFulltextUrls") or []:
            if clean_text(url):
                pdf_url = clean_text(url)
                break

    return NormalizedPaperCandidate(
        title=title,
        abstract=clean_text(item.get("abstract")),
        authors=authors,
        publication_year=parse_year(item.get("yearPublished")),
        doi=normalize_doi(item.get("doi")),
        source="CORE",
        sources_found=["CORE"],
        pdf_url=pdf_url,
        access_status="open_access" if pdf_url else "restricted",
        citation_count=parse_count(item.get("citationCount")),
        venue=venue,
        domain=subjects[0] if subjects else None,
        publication_type=clean_text(item.get("publicationType")),
        external_url=clean_text(item.get("url")),
    )


async def search_core(
    query: str,
    limit: int = 10,
    client: httpx.AsyncClient | None = None,
) -> list[NormalizedPaperCandidate]:
    """Query the CORE Open Access aggregator API (requires CORE_API_KEY)."""
    settings = get_settings()
    if not settings.core_api_key:
        raise RuntimeError("CORE API key is not configured.")
    url = f"{settings.core_api_base_url.rstrip('/')}/search/works"
    payload = await fetch_academic_json(
        url,
        params={"q": query, "limit": min(max(limit, 1), 25)},
        source_name="CORE",
        headers={
            "Accept": "application/json",
            "Authorization": f"Bearer {settings.core_api_key}",
        },
        client=client,
    )
    results = payload.get("results") or []
    parsed = [_parse_core_item(item) for item in results if isinstance(item, dict)]
    return [p for p in parsed if p is not None]
