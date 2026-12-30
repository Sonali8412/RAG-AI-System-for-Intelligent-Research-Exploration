import httpx

from app.core.config import get_settings
from app.integrations.common import clean_text, fetch_academic_json, parse_count, parse_year
from app.integrations.semantic_scholar import normalize_doi
from app.schemas.paper import NormalizedPaperCandidate


def _value(node: object) -> str | None:
    if isinstance(node, dict):
        return clean_text(node.get("$"))
    if isinstance(node, (str, int, float)):
        return clean_text(node)
    return None


def _as_list(value: object) -> list[object]:
    if value is None:
        return []
    return value if isinstance(value, list) else [value]


def _parse_openaire_item(item: dict) -> NormalizedPaperCandidate | None:
    entity = ((item.get("metadata") or {}).get("oaf:entity")) or {}
    record = entity.get("oaf:result") or {}
    if not isinstance(record, dict):
        return None

    title = _value(record.get("title"))
    if not title:
        return None

    authors: list[str] = []
    for creator in _as_list(record.get("creator")):
        if not isinstance(creator, dict):
            continue
        name = _value(creator) or " ".join(
            str(creator.get(key) or "").strip()
            for key in ("@name", "@surname")
        ).strip()
        if name:
            authors.append(name)

    doi: str | None = None
    for pid in _as_list(record.get("pid")):
        if not isinstance(pid, dict):
            continue
        schema = str(pid.get("@schema") or pid.get("@classid") or "").lower()
        candidate = _value(pid)
        if candidate and ("doi" in schema or candidate.lower().startswith("10.")):
            doi = normalize_doi(candidate)
            break

    citation_count: int | None = None
    for measure in _as_list(record.get("measure")):
        if isinstance(measure, dict) and measure.get("@id") == "citationCount":
            citation_count = parse_count(measure.get("@score"))
            break

    fulltext = _value(record.get("fulltext"))
    access = record.get("bestaccessright") or {}
    access_id = str(access.get("@classid") or access.get("@classname") or "").lower() if isinstance(access, dict) else ""
    is_oa = "open" in access_id or bool(fulltext)

    context = record.get("context") or {}
    journal = (context.get("journal") or {}) if isinstance(context, dict) else {}
    venue = _value(journal.get("title")) or _value(record.get("publisher"))
    if isinstance(venue, list):
        venue = _value(venue[0]) if venue else None

    original_ids = [
        _value(entry) for entry in _as_list(record.get("originalId")) if _value(entry)
    ]
    external_url = (
        f"https://doi.org/{doi}"
        if doi
        else (original_ids[0] if original_ids else fulltext)
    )

    return NormalizedPaperCandidate(
        title=title,
        abstract=_value(record.get("description")),
        authors=authors,
        publication_year=parse_year(_value(record.get("dateofacceptance"))),
        doi=doi,
        source="OpenAIRE",
        sources_found=["OpenAIRE"],
        pdf_url=fulltext if fulltext and fulltext.lower().endswith(".pdf") else None,
        access_status="open_access" if is_oa else "restricted",
        citation_count=citation_count,
        venue=venue,
        publication_type=_value(record.get("resourcetype")),
        external_url=external_url,
    )


async def search_openaire(
    query: str,
    limit: int = 10,
    client: httpx.AsyncClient | None = None,
) -> list[NormalizedPaperCandidate]:
    """Query OpenAIRE Graph API for European and open scholarly publications."""
    settings = get_settings()
    url = f"{settings.openaire_api_base_url.rstrip('/')}/search/publications"
    payload = await fetch_academic_json(
        url,
        params={
            "keywords": query,
            "format": "json",
            "size": min(max(limit, 1), 25),
        },
        source_name="OpenAIRE",
        client=client,
    )
    results = ((payload.get("response") or {}).get("results") or {}).get("result") or []
    parsed = [_parse_openaire_item(item) for item in results if isinstance(item, dict)]
    return [p for p in parsed if p is not None]
