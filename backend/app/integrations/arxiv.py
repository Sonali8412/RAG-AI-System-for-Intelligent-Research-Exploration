import xml.etree.ElementTree as ET

import httpx

from app.core.config import get_settings
from app.integrations.semantic_scholar import normalize_doi
from app.schemas.paper import NormalizedPaperCandidate

ATOM_NS = {
    "atom": "http://www.w3.org/2005/Atom",
    "arxiv": "http://arxiv.org/schemas/atom",
}


def parse_arxiv_feed(xml_text: str) -> list[NormalizedPaperCandidate]:
    """Parse arXiv Atom XML response into normalized paper candidates."""
    root = ET.fromstring(xml_text)
    results: list[NormalizedPaperCandidate] = []

    for entry in root.findall("atom:entry", ATOM_NS):
        raw_title = entry.findtext("atom:title", default="", namespaces=ATOM_NS)
        title = " ".join(raw_title.split())
        if not title:
            continue

        raw_summary = entry.findtext("atom:summary", default="", namespaces=ATOM_NS)
        abstract = " ".join(raw_summary.split()) or None

        authors = [
            " ".join((a.findtext("atom:name", default="", namespaces=ATOM_NS)).split())
            for a in entry.findall("atom:author", ATOM_NS)
            if (a.findtext("atom:name", default="", namespaces=ATOM_NS)).strip()
        ]

        published = entry.findtext("atom:published", default="", namespaces=ATOM_NS)
        pub_year: int | None = None
        if len(published) >= 4 and published[:4].isdigit():
            pub_year = int(published[:4])

        raw_doi = entry.findtext("arxiv:doi", default="", namespaces=ATOM_NS)
        entry_id = entry.findtext("atom:id", default="", namespaces=ATOM_NS).strip()

        pdf_url: str | None = None
        for link in entry.findall("atom:link", ATOM_NS):
            if link.attrib.get("title") == "pdf" or link.attrib.get("type") == "application/pdf":
                pdf_url = link.attrib.get("href")
                break
        if not pdf_url and "/abs/" in entry_id:
            pdf_url = entry_id.replace("/abs/", "/pdf/")

        primary_cat = entry.find("arxiv:primary_category", ATOM_NS)
        domain = primary_cat.attrib.get("term") if primary_cat is not None else None

        doi = normalize_doi(raw_doi)
        if not doi and "/abs/" in entry_id:
            arxiv_id = entry_id.rsplit("/abs/", 1)[-1].split("v")[0]
            if arxiv_id:
                doi = f"10.48550/arxiv.{arxiv_id.lower()}"

        results.append(
            NormalizedPaperCandidate(
                title=title,
                abstract=abstract,
                authors=authors,
                publication_year=pub_year,
                doi=doi,
                source="arXiv",
                sources_found=["arXiv"],
                pdf_url=pdf_url,
                access_status="open_access",
                citation_count=None,
                venue="arXiv Preprint",
                domain=domain,
                publication_type="Preprint",
                external_url=entry_id or None,
            )
        )

    return results


async def search_arxiv(
    query: str,
    limit: int = 10,
    client: httpx.AsyncClient | None = None,
) -> list[NormalizedPaperCandidate]:
    """Query arXiv Atom API for scientific preprints."""
    settings = get_settings()
    params = {
        "search_query": f"all:{query}",
        "start": 0,
        "max_results": min(max(limit, 1), 25),
    }

    owns_client = client is None
    active_client = client or httpx.AsyncClient(
        timeout=settings.academic_api_timeout_seconds
    )
    try:
        response = await active_client.get(
            settings.arxiv_api_base_url,
            params=params,
            headers={"User-Agent": "RAISE-Research-Platform/0.1"},
        )
        if response.status_code == 429:
            raise RuntimeError("arXiv rate limit reached (429).")
        response.raise_for_status()
        return parse_arxiv_feed(response.text)
    finally:
        if owns_client:
            await active_client.aclose()
