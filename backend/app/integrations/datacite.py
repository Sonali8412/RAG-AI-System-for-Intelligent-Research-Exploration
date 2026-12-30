import httpx

from app.core.config import get_settings
from app.integrations.common import clean_text, fetch_academic_json, parse_year
from app.integrations.semantic_scholar import normalize_doi
from app.schemas.paper import NormalizedPaperCandidate


def _parse_datacite_item(item: dict) -> NormalizedPaperCandidate | None:
    attributes = item.get("attributes") or {}
    titles = attributes.get("titles") or []
    title = clean_text(titles[0].get("title")) if titles else None
    if not title:
        return None

    doi = normalize_doi(attributes.get("doi"))
    creators = [
        clean_text(creator.get("name"))
        for creator in (attributes.get("creators") or [])
        if isinstance(creator, dict) and clean_text(creator.get("name"))
    ]
    subjects = [
        clean_text(subject.get("subject"))
        for subject in (attributes.get("subjects") or [])
        if isinstance(subject, dict) and clean_text(subject.get("subject"))
    ]
    descriptions = [
        clean_text(desc.get("description"))
        for desc in (attributes.get("descriptions") or [])
        if isinstance(desc, dict) and clean_text(desc.get("description"))
    ]
    types = attributes.get("types") or {}

    return NormalizedPaperCandidate(
        title=title,
        abstract=descriptions[0] if descriptions else None,
        authors=creators,
        publication_year=parse_year(attributes.get("publicationYear")),
        doi=doi,
        source="DataCite",
        sources_found=["DataCite"],
        pdf_url=None,
        access_status="unknown",
        venue=clean_text(attributes.get("publisher")),
        domain=subjects[0] if subjects else None,
        publication_type=clean_text(types.get("resourceTypeGeneral")),
        external_url=clean_text(attributes.get("url"))
        or (f"https://doi.org/{doi}" if doi else None),
    )


async def search_datacite(
    query: str,
    limit: int = 10,
    client: httpx.AsyncClient | None = None,
) -> list[NormalizedPaperCandidate]:
    """Query the DataCite DOI Commons API for registered research outputs."""
    settings = get_settings()
    url = f"{settings.datacite_api_base_url.rstrip('/')}/dois"
    payload = await fetch_academic_json(
        url,
        params={
            "query": query,
            "page[size]": min(max(limit, 1), 25),
        },
        source_name="DataCite",
        client=client,
        timeout=30.0,
    )
    data = payload.get("data") or []
    parsed = [_parse_datacite_item(item) for item in data if isinstance(item, dict)]
    return [p for p in parsed if p is not None]
