import httpx

from app.core.config import get_settings
from app.schemas.paper import NormalizedPaperCandidate


def normalize_doi(raw_doi: str | None) -> str | None:
    """Normalize DOI strings by stripping URL prefixes and lowercasing."""
    if not raw_doi:
        return None
    cleaned = raw_doi.strip()
    for prefix in ("https://doi.org/", "http://doi.org/", "doi:"):
        if cleaned.lower().startswith(prefix):
            cleaned = cleaned[len(prefix) :]
    cleaned = cleaned.strip().lower()
    return cleaned or None


async def search_semantic_scholar(
    query: str,
    limit: int = 10,
    client: httpx.AsyncClient | None = None,
) -> list[NormalizedPaperCandidate]:
    """Query Semantic Scholar Graph API for papers matching natural-language query."""
    settings = get_settings()
    url = f"{settings.semantic_scholar_base_url.rstrip('/')}/paper/search"
    fields = (
        "title,abstract,year,authors,externalIds,openAccessPdf,"
        "citationCount,venue,publicationTypes,fieldsOfStudy,url"
    )
    headers: dict[str, str] = {"Accept": "application/json"}
    if settings.semantic_scholar_api_key:
        headers["x-api-key"] = settings.semantic_scholar_api_key

    params = {"query": query, "limit": min(max(limit, 1), 25), "fields": fields}

    owns_client = client is None
    active_client = client or httpx.AsyncClient(
        timeout=settings.academic_api_timeout_seconds
    )
    try:
        response = await active_client.get(url, params=params, headers=headers)
        if response.status_code == 429:
            raise RuntimeError("Semantic Scholar rate limit reached (429).")
        response.raise_for_status()
        payload = response.json()
    finally:
        if owns_client:
            await active_client.aclose()

    results: list[NormalizedPaperCandidate] = []
    for item in payload.get("data") or []:
        title = (item.get("title") or "").strip()
        if not title:
            continue
        ext_ids = item.get("externalIds") or {}
        doi = normalize_doi(ext_ids.get("DOI"))
        oa_pdf = (item.get("openAccessPdf") or {}).get("url")
        authors = [
            a.get("name", "").strip()
            for a in (item.get("authors") or [])
            if a.get("name")
        ]
        pub_types = item.get("publicationTypes") or []
        fields_of_study = item.get("fieldsOfStudy") or []

        results.append(
            NormalizedPaperCandidate(
                title=title,
                abstract=(item.get("abstract") or "").strip() or None,
                authors=authors,
                publication_year=item.get("year"),
                doi=doi,
                source="Semantic Scholar",
                sources_found=["Semantic Scholar"],
                pdf_url=oa_pdf,
                access_status="open_access" if oa_pdf else "restricted",
                citation_count=item.get("citationCount"),
                venue=(item.get("venue") or "").strip() or None,
                domain=fields_of_study[0] if fields_of_study else None,
                publication_type=pub_types[0] if pub_types else None,
                external_url=item.get("url"),
            )
        )
    return results
