from __future__ import annotations

import uuid
from pathlib import Path
from urllib.parse import quote

import httpx

from app.core.config import Settings, get_settings

STORAGE_PREFIX = "supabase://"


def _is_placeholder(value: str) -> bool:
    cleaned = value.strip()
    return not cleaned or cleaned.startswith("your-") or "your-project" in cleaned


def supabase_storage_configured(settings: Settings | None = None) -> bool:
    settings = settings or get_settings()
    return (
        not _is_placeholder(settings.supabase_url)
        and not _is_placeholder(settings.supabase_service_role_key)
        and bool(settings.supabase_storage_bucket)
    )


def is_supabase_path(file_path: str) -> bool:
    return file_path.startswith(STORAGE_PREFIX)


def _bucket_and_key(file_path: str) -> tuple[str, str]:
    if not is_supabase_path(file_path):
        raise ValueError("Path is not a Supabase Storage reference.")
    remainder = file_path[len(STORAGE_PREFIX) :]
    bucket, separator, key = remainder.partition("/")
    if not separator or not bucket or not key:
        raise ValueError("Malformed Supabase Storage reference.")
    return bucket, key


def _headers(settings: Settings) -> dict[str, str]:
    return {
        "apikey": settings.supabase_service_role_key,
        "Authorization": f"Bearer {settings.supabase_service_role_key}",
    }


def upload_document(
    file_bytes: bytes,
    filename: str,
    user_id: uuid.UUID,
    settings: Settings | None = None,
) -> str:
    settings = settings or get_settings()
    if not supabase_storage_configured(settings):
        raise RuntimeError("Supabase Storage is not configured.")

    safe_name = Path(filename).name.replace("/", "_").replace("\\", "_")
    object_key = f"users/{user_id}/{uuid.uuid4().hex}/{safe_name}"
    url = (
        f"{settings.supabase_url.rstrip('/')}/storage/v1/object/"
        f"{quote(settings.supabase_storage_bucket, safe='')}/{quote(object_key, safe='/')}"
    )
    with httpx.Client(timeout=30.0) as client:
        response = client.post(
            url,
            headers=_headers(settings) | {"Content-Type": "application/pdf"},
            content=file_bytes,
        )
    if response.status_code >= 400:
        raise RuntimeError(
            f"Supabase Storage upload failed ({response.status_code}): {response.text[:200]}"
        )
    return f"{STORAGE_PREFIX}{settings.supabase_storage_bucket}/{object_key}"


def download_document(
    file_path: str,
    settings: Settings | None = None,
) -> tuple[bytes, str]:
    settings = settings or get_settings()
    bucket, key = _bucket_and_key(file_path)
    url = (
        f"{settings.supabase_url.rstrip('/')}/storage/v1/object/"
        f"{quote(bucket, safe='')}/{quote(key, safe='/')}"
    )
    with httpx.Client(timeout=30.0) as client:
        response = client.get(url, headers=_headers(settings))
    if response.status_code >= 400:
        raise RuntimeError(
            f"Supabase Storage download failed ({response.status_code}): {response.text[:200]}"
        )
    return response.content, key.rsplit("/", 1)[-1]


def delete_document(file_path: str, settings: Settings | None = None) -> None:
    settings = settings or get_settings()
    bucket, key = _bucket_and_key(file_path)
    url = (
        f"{settings.supabase_url.rstrip('/')}/storage/v1/object/"
        f"{quote(bucket, safe='')}/{quote(key, safe='/')}"
    )
    with httpx.Client(timeout=30.0) as client:
        response = client.delete(url, headers=_headers(settings))
    if response.status_code >= 400:
        raise RuntimeError(
            f"Supabase Storage delete failed ({response.status_code}): {response.text[:200]}"
        )
