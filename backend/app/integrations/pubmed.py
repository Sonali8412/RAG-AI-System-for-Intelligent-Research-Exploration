import xml.etree.ElementTree as ET

import httpx

from app.core.config import get_settings
from app.integrations.common import clean_text, parse_year
from app.integrations.semantic_scholar import normalize_doi
from app.schemas.paper import NormalizedPaperCandidate


def _text_of(element: ET.Element | None) -> str | None:
    if element is None:
        return None
    return clean_text("".join(element.itertext()))


def parse_pubmed_xml(xml_text: str) -> list[NormalizedPaperCandidate]:
    """Parse NCBI PubMed efetch XML into normalized publication candidates."""
    try:
        root = ET.fromstring(xml_text)
    except ET.ParseError:
        return []

    results: list[NormalizedPaperCandidate] = []
    for article in root.findall(".//PubmedArticle"):
        citation = article.find("MedlineCitation")
        if citation is None:
            continue
        article_node = citation.find("Article")
        if article_node is None:
            continue

        title = _text_of(article_node.find("ArticleTitle"))
        if not title:
            continue

        authors: list[str] = []
        for author in article_node.findall("./AuthorList/Author"):
            forename = _text_of(author.find("ForeName")) or ""
            lastname = _text_of(author.find("LastName")) or ""
            collective = _text_of(author.find("CollectiveName"))
            name = f"{forename} {lastname}".strip() or collective
            if name:
                authors.append(name)

        abstract_parts = [
            f"{node.attrib['Label']}: {text}"
            if node.attrib.get("Label") and not text.lower().startswith(node.attrib["Label"].lower())
            else text
            for node in article_node.findall("./Abstract/AbstractText")
            if (text := _text_of(node))
        ]

        doi: str | None = None
        for el in article_node.findall("ELocationID"):
            if el.attrib.get("EIdType", "").lower() == "doi":
                doi = normalize_doi(_text_of(el))
                break

        pmcid: str | None = None
        article_ids = article.findall("./PubmedData/ArticleIdList/ArticleId") + (
            citation.findall("./PubmedData/ArticleIdList/ArticleId")
        )
        for el in article_ids:
            id_type = el.attrib.get("IdType", "").lower()
            if id_type == "doi" and not doi:
                doi = normalize_doi(_text_of(el))
            elif id_type == "pmc" and not pmcid:
                pmcid = _text_of(el)

        pmid = _text_of(citation.find("PMID"))
        year = parse_year(_text_of(article_node.find("./Journal/JournalIssue/PubDate/Year")))
        if year is None:
            year = parse_year(_text_of(article_node.find("./Journal/JournalIssue/PubDate/MedlineDate")))
        venue = _text_of(article_node.find("./Journal/Title"))
        subjects = [
            text
            for node in article_node.findall("./PublicationTypeList/PublicationType")
            if (text := _text_of(node))
        ]

        pdf_url = f"https://pmc.ncbi.nlm.nih.gov/articles/{pmcid}/pdf/" if pmcid else None
        external_url = (
            f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/"
            if pmid
            else (f"https://doi.org/{doi}" if doi else None)
        )

        results.append(
            NormalizedPaperCandidate(
                title=title,
                abstract=" ".join(abstract_parts) or None,
                authors=authors,
                publication_year=year,
                doi=doi,
                source="PubMed",
                sources_found=["PubMed"],
                pdf_url=pdf_url,
                access_status="open_access" if pmcid else "restricted",
                venue=venue,
                domain=subjects[0] if subjects else None,
                publication_type=subjects[0] if subjects else None,
                external_url=external_url,
            )
        )
    return results


async def search_pubmed(
    query: str,
    limit: int = 10,
    client: httpx.AsyncClient | None = None,
) -> list[NormalizedPaperCandidate]:
    """Query NCBI PubMed E-utilities (esearch + efetch) for biomedical literature."""
    settings = get_settings()
    base = settings.pubmed_api_base_url.rstrip("/")
    clamped = min(max(limit, 1), 25)
    owns_client = client is None
    active_client = client or httpx.AsyncClient(
        timeout=settings.academic_api_timeout_seconds
    )
    try:
        search_response = await active_client.get(
            f"{base}/esearch.fcgi",
            params={
                "db": "pubmed",
                "term": query,
                "retmode": "json",
                "retmax": clamped,
                "sort": "relevance",
            },
            headers={"Accept": "application/json"},
        )
        if search_response.status_code == 429:
            raise RuntimeError("PubMed rate limit reached (429).")
        search_response.raise_for_status()
        ids = (search_response.json().get("esearchresult") or {}).get("idlist") or []
        if not ids:
            return []

        fetch_response = await active_client.get(
            f"{base}/efetch.fcgi",
            params={"db": "pubmed", "id": ",".join(ids), "retmode": "xml"},
            headers={"Accept": "application/xml"},
        )
        if fetch_response.status_code == 429:
            raise RuntimeError("PubMed rate limit reached (429).")
        fetch_response.raise_for_status()
        return parse_pubmed_xml(fetch_response.text)
    finally:
        if owns_client:
            await active_client.aclose()
