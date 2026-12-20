import uuid
from pathlib import Path

import pytest

from app.core.config import Settings
from app.services import storage_service
from app.services.document_processing_service import DocumentProcessingService


class _FakeResponse:
    def __init__(self, status_code: int, content: bytes = b"", text: str = ""):
        self.status_code = status_code
        self.content = content
        self.text = text


class _FakeClient:
    def __init__(self, response: _FakeResponse):
        self.response = response
        self.calls: list[tuple[str, str, dict]] = []

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return None

    def post(self, url, headers, content):
        self.calls.append(("POST", url, headers))
        return self.response

    def get(self, url, headers):
        self.calls.append(("GET", url, headers))
        return self.response

    def delete(self, url, headers):
        self.calls.append(("DELETE", url, headers))
        return self.response


def _settings() -> Settings:
    return Settings(
        supabase_url="https://example.supabase.co",
        supabase_anon_key="anon-key",
        supabase_service_role_key="service-role-key",
        supabase_storage_bucket="research-papers",
        storage_provider="auto",
    )


def test_supabase_storage_enabled_for_real_settings():
    assert storage_service.supabase_storage_configured(_settings()) is True


def test_supabase_storage_disabled_for_placeholders():
    settings = Settings(
        supabase_url="https://your-project-ref.supabase.co",
        supabase_service_role_key="your-supabase-service-role-key",
    )
    assert storage_service.supabase_storage_configured(settings) is False


def test_upload_document_returns_canonical_storage_path(monkeypatch):
    client = _FakeClient(_FakeResponse(200))
    monkeypatch.setattr(storage_service.httpx, "Client", lambda **_: client)

    path = storage_service.upload_document(b"%PDF-1.4", "paper.pdf", uuid.uuid4(), _settings())

    assert path.startswith(storage_service.STORAGE_PREFIX)
    assert path.endswith("/paper.pdf")
    assert client.calls[0][0] == "POST"
    assert client.calls[0][2]["Authorization"].startswith("Bearer service-role-key")


def test_document_service_uses_supabase_storage(monkeypatch):
    service = DocumentProcessingService.__new__(DocumentProcessingService)
    service.settings = _settings()
    expected = "supabase://research-papers/users/abc/paper.pdf"
    monkeypatch.setattr(
        storage_service,
        "upload_document",
        lambda *args, **kwargs: expected,
    )

    result = service.save_uploaded_file(b"%PDF", "paper.pdf", uuid.uuid4())

    assert result == expected


def test_document_service_local_storage_when_disabled(tmp_path, monkeypatch):
    monkeypatch.setattr(
        "app.services.document_processing_service.get_settings",
        lambda: Settings(storage_provider="local", upload_directory=str(tmp_path)),
    )
    service = DocumentProcessingService.__new__(DocumentProcessingService)
    service.settings = Settings(storage_provider="local", upload_directory=str(tmp_path))
    service.upload_dir = tmp_path

    result = service.save_uploaded_file(b"%PDF", "paper.pdf", uuid.uuid4())

    assert result.startswith(str(tmp_path))
    assert Path(result).exists()
