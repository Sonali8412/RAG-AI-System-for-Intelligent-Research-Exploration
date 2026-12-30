import re

import httpx

from app.core.config import get_settings

_TAG_RE = re.compile(r"<[^>]+>")


def clean_text(text: str | None) -> str | None:
    if not text:
        return None
    cleaned = " ".join(_TAG_RE.sub(" ", str(text)).split())
    return cleaned or None


def parse_year(value: object) -> int | None:
    if value is None:
        return None
    match = re.search(r"(1[89]\d{2}|20\d{2}|21\d{2})", str(value))
    return int(match.group(1)) if match else None


def parse_count(value: object) -> int | None:
    if value is None:
        return None
    try:
        return max(0, int(str(value).strip()))
    except (TypeError, ValueError):
        return None


async def fetch_academic_json(
    url: str,
    params: dict[str, str | int],
    *,
    source_name: str,
    headers: dict[str, str] | None = None,
    client: httpx.AsyncClient | None = None,
    timeout: float | None = None,
) -> dict:
    settings = get_settings()
    owns_client = client is None
    active_client = client or httpx.AsyncClient(
        timeout=timeout or settings.academic_api_timeout_seconds
    )
    try:
        response = await active_client.get(
            url,
            params=params,
            headers=headers or {"Accept": "application/json"},
            follow_redirects=True,
        )
        if response.status_code == 429:
            raise RuntimeError(f"{source_name} rate limit reached (429).")
        response.raise_for_status()
        payload = response.json()
    finally:
        if owns_client:
            await active_client.aclose()
    return payload if isinstance(payload, dict) else {}
