import httpx

from app.core.config import get_settings
from app.integrations.common import clean_text, fetch_academic_json, parse_count, parse_year
from app.integrations.semantic_scholar import normalize_doi
from app.schemas.paper import NormalizedPaperCandidate


def _as_list(value: object) -> list[dict]:
    if isinstance(value, list):
        return [v for v in value if isinstance(v, dict)]
    if isinstance(value, dict):
        return [value]
    return []


def _parse_europe_pmc_item(item: dict) -> NormalizedPaperCandidate | None:
    title = clean_text(item.get("title"))
    if not title:
        return None

    authors: list[str] = []
    author_list = item.get("authorList") or {}
    for author in _as_list(author_list.get("author")):
        name = clean_text(author.get("fullName"))
        if name:
            authors.append(name)
    if not authors and item.get("authorString"):
        authors = [
            part.strip()
            for part in str(item["authorString"]).rstrip(".").split(",")
            if part.strip()
        ]

    journal_info = item.get("journalInfo") or {}
    journal = journal_info.get("journal") or {}
    venue = clean_text(journal.get("title")) or clean_text(item.get("journalTitle"))

    pdf_url: str | None = None
    external_url: str | None = None
    fulltext = item.get("fullTextUrlList") or {}
    for link in _as_list(fulltext.get("fullTextUrl")):
        url = link.get("url")
        if not url:
            continue
        style = str(link.get("documentStyle") or "").lower()
        if style == "pdf" and not pdf_url:
            pdf_url = url
        if not external_url:
            external_url = url

    pmid = item.get("pmid")
    pmcid = item.get("pmcid")
    if not external_url:
        if pmid:
            external_url = f"https://europepmc.org/article/MED/{pmid}"
        elif pmcid:
            external_url = f"https://europepmc.org/article/PMC/{pmcid}"
        elif item.get("doi"):
            external_url = f"https://doi.org/{normalize_doi(item.get('doi'))}"

    is_oa = str(item.get("isOpenAccess") or "").upper() == "Y" or bool(pdf_url)
    if is_oa and not pdf_url and pmcid:
        pdf_url = f"https://europepmc.org/articles/{pmcid}?pdf=render"

    pub_types = _as_list(item.get("pubTypeList"))
    pub_type = pub_types[0].get("pubType") if pub_types else None
    if isinstance(pub_type, list) and pub_type:
        pub_type = pub_type[0]
    subjects = _as_list(item.get("subjectCategoryList"))
    domain = subjects[0].get("subjectCategory") if subjects else None

    return NormalizedPaperCandidate(
        title=title,
        abstract=clean_text(item.get("abstractText")),
        authors=authors,
        publication_year=parse_year(item.get("pubYear")),
        doi=normalize_doi(item.get("doi")),
        source="Europe PMC",
        sources_found=["Europe PMC"],
        pdf_url=pdf_url,
        access_status="open_access" if is_oa else "restricted",
        citation_count=parse_count(item.get("citedByCount")),
        venue=venue,
        domain=domain if isinstance(domain, str) else None,
        publication_type=pub_type if isinstance(pub_type, str) else None,
        external_url=external_url,
    )


async def search_europe_pmc(
    query: str,
    limit: int = 10,
    client: httpx.AsyncClient | None = None,
) -> list[NormalizedPaperCandidate]:
    """Query Europe PMC REST search across PubMed, PMC, preprints, and patents."""
    settings = get_settings()
    url = f"{settings.europe_pmc_api_base_url.rstrip('/')}/search"
    payload = await fetch_academic_json(
        url,
        params={
            "query": query,
            "format": "json",
            "pageSize": min(max(limit, 1), 25),
            "resultType": "core",
        },
        source_name="Europe PMC",
        client=client,
        timeout=30.0,
    )
    items = ((payload.get("resultList") or {}).get("result")) or []
    parsed = [_parse_europe_pmc_item(item) for item in items if isinstance(item, dict)]
    return [p for p in parsed if p is not None]
