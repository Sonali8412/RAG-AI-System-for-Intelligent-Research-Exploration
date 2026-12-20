import httpx

from app.core.config import get_settings
from app.integrations.semantic_scholar import normalize_doi
from app.schemas.paper import NormalizedPaperCandidate


def reconstruct_openalex_abstract(inverted_index: dict[str, list[int]] | None) -> str | None:
    """Reconstruct plain abstract text from OpenAlex abstract_inverted_index."""
    if not inverted_index:
        return None
    positioned_words: list[tuple[int, str]] = []
    for word, positions in inverted_index.items():
        for pos in positions:
            positioned_words.append((pos, word))
    if not positioned_words:
        return None
    positioned_words.sort(key=lambda pair: pair[0])
    return " ".join(word for _, word in positioned_words).strip() or None


async def search_openalex(
    query: str,
    limit: int = 10,
    client: httpx.AsyncClient | None = None,
) -> list[NormalizedPaperCandidate]:
    """Query OpenAlex Works API for scholarly works and open-access metadata."""
    settings = get_settings()
    url = f"{settings.openalex_api_base_url.rstrip('/')}/works"
    params: dict[str, str | int] = {
        "search": query,
        "per-page": min(max(limit, 1), 25),
    }
    if settings.openalex_email:
        params["mailto"] = settings.openalex_email

    owns_client = client is None
    active_client = client or httpx.AsyncClient(
        timeout=settings.academic_api_timeout_seconds
    )
    try:
        response = await active_client.get(
            url, params=params, headers={"Accept": "application/json"}
        )
        if response.status_code == 429:
            raise RuntimeError("OpenAlex rate limit reached (429).")
        response.raise_for_status()
        payload = response.json()
    finally:
        if owns_client:
            await active_client.aclose()

    results: list[NormalizedPaperCandidate] = []
    for item in payload.get("results") or []:
        title = (item.get("display_name") or item.get("title") or "").strip()
        if not title:
            continue

        doi = normalize_doi(item.get("doi"))
        authors = [
            (auth.get("author") or {}).get("display_name", "").strip()
            for auth in (item.get("authorships") or [])
            if (auth.get("author") or {}).get("display_name")
        ]
        oa = item.get("open_access") or {}
        best_oa = item.get("best_oa_location") or {}
        pdf_url = best_oa.get("pdf_url") or oa.get("oa_url")
        is_oa = bool(oa.get("is_oa")) or bool(pdf_url)

        primary_location = item.get("primary_location") or {}
        source_obj = primary_location.get("source") or {}
        venue = (source_obj.get("display_name") or "").strip() or None
        concepts = item.get("concepts") or []
        domain = (concepts[0].get("display_name") if concepts else None) or None

        results.append(
            NormalizedPaperCandidate(
                title=title,
                abstract=reconstruct_openalex_abstract(
                    item.get("abstract_inverted_index")
                ),
                authors=authors,
                publication_year=item.get("publication_year"),
                doi=doi,
                source="OpenAlex",
                sources_found=["OpenAlex"],
                pdf_url=pdf_url,
                access_status="open_access" if is_oa else "restricted",
                citation_count=item.get("cited_by_count"),
                venue=venue,
                domain=domain,
                publication_type=item.get("type"),
                external_url=item.get("id"),
            )
        )
    return results
