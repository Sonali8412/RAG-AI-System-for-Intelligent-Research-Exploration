import httpx

from app.core.config import get_settings
from app.integrations.common import clean_text, fetch_academic_json, parse_year
from app.integrations.semantic_scholar import normalize_doi
from app.schemas.paper import NormalizedPaperCandidate


def _first(value: object) -> str | None:
    if isinstance(value, list):
        return clean_text(value[0]) if value else None
    return clean_text(value)


def _parse_plos_item(item: dict) -> NormalizedPaperCandidate | None:
    title = _first(item.get("title"))
    if not title:
        return None

    doi = normalize_doi(_first(item.get("doi")))
    abstracts = item.get("abstract") or []
    if isinstance(abstracts, str):
        abstracts = [abstracts]
    abstract = clean_text(" ".join(str(part) for part in abstracts if part))

    pmid = _first(item.get("pmid"))
    external_url = f"https://doi.org/{doi}" if doi else None

    return NormalizedPaperCandidate(
        title=title,
        abstract=abstract,
        authors=[
            name
            for author in (item.get("author") or [])
            if (name := clean_text(author))
        ],
        publication_year=parse_year(_first(item.get("publication_date"))),
        doi=doi,
        source="PLOS",
        sources_found=["PLOS"],
        pdf_url=None,
        access_status="open_access",
        venue=_first(item.get("journal")),
        publication_type="Journal Article",
        external_url=external_url or (
            f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/" if pmid else None
        ),
    )


async def search_plos(
    query: str,
    limit: int = 10,
    client: httpx.AsyncClient | None = None,
) -> list[NormalizedPaperCandidate]:
    """Query the PLOS Solr search API for open-access journal articles."""
    settings = get_settings()
    url = f"{settings.plos_api_base_url.rstrip('/')}/search"
    payload = await fetch_academic_json(
        url,
        params={
            "q": query,
            "wt": "json",
            "rows": min(max(limit, 1), 25),
            "fl": "id,doi,title,author,publication_date,journal,abstract,pmid",
        },
        source_name="PLOS",
        client=client,
    )
    docs = ((payload.get("response") or {}).get("docs")) or []
    parsed = [_parse_plos_item(doc) for doc in docs if isinstance(doc, dict)]
    return [p for p in parsed if p is not None]
