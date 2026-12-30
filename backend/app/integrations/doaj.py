from urllib.parse import quote

import httpx

from app.core.config import get_settings
from app.integrations.common import clean_text, fetch_academic_json, parse_year
from app.integrations.semantic_scholar import normalize_doi
from app.schemas.paper import NormalizedPaperCandidate


def _parse_doaj_item(result: dict) -> NormalizedPaperCandidate | None:
    bibjson = result.get("bibjson") or {}
    title = clean_text(bibjson.get("title"))
    if not title:
        return None

    doi: str | None = None
    for identifier in bibjson.get("identifier") or []:
        if str(identifier.get("type") or "").lower() == "doi":
            doi = normalize_doi(identifier.get("id"))
            break

    authors = [
        clean_text(author.get("name"))
        for author in (bibjson.get("author") or [])
        if isinstance(author, dict) and clean_text(author.get("name"))
    ]

    pdf_url: str | None = None
    external_url: str | None = None
    for link in bibjson.get("link") or []:
        url = link.get("url")
        if not url:
            continue
        if str(link.get("type") or "").lower() == "fulltext" and not pdf_url:
            pdf_url = url
        if not external_url:
            external_url = url
    if not external_url and doi:
        external_url = f"https://doi.org/{doi}"

    journal = bibjson.get("journal") or {}
    keywords = [str(k).strip() for k in (bibjson.get("keywords") or []) if str(k).strip()]
    subjects = [
        str(s.get("term") or "").strip()
        for s in (bibjson.get("subject") or [])
        if isinstance(s, dict) and s.get("term")
    ]

    return NormalizedPaperCandidate(
        title=title,
        abstract=clean_text(bibjson.get("abstract")),
        authors=authors,
        publication_year=parse_year(bibjson.get("year")),
        doi=doi,
        source="DOAJ",
        sources_found=["DOAJ"],
        pdf_url=pdf_url,
        access_status="open_access",
        venue=clean_text(journal.get("title")) or clean_text(journal.get("publisher")),
        domain=(keywords or subjects or [None])[0],
        publication_type="Journal Article",
        external_url=external_url,
    )


async def search_doaj(
    query: str,
    limit: int = 10,
    client: httpx.AsyncClient | None = None,
) -> list[NormalizedPaperCandidate]:
    """Query the Directory of Open Access Journals article search API."""
    settings = get_settings()
    url = f"{settings.doaj_api_base_url.rstrip('/')}/search/articles/{quote(query.strip(), safe='')}"
    payload = await fetch_academic_json(
        url,
        params={"pageSize": min(max(limit, 1), 25)},
        source_name="DOAJ",
        client=client,
    )
    results = payload.get("results") or []
    parsed = [_parse_doaj_item(item) for item in results if isinstance(item, dict)]
    return [p for p in parsed if p is not None]
