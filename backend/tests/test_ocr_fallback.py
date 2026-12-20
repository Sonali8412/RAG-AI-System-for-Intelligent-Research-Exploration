import pytest

from app.core.config import Settings
from app.services.document_processing_service import DocumentProcessingService


def _service(settings: Settings) -> DocumentProcessingService:
    service = DocumentProcessingService.__new__(DocumentProcessingService)
    service.settings = settings
    return service


def test_ocr_fallback_replaces_empty_page_text(monkeypatch):
    service = _service(Settings(ocr_enabled=True, ocr_min_text_chars=40))
    pages = [{"page_number": 1, "text": "", "char_count": 0}]
    monkeypatch.setattr(
        service,
        "_extract_pages_with_pymupdf",
        lambda _: pages,
    )
    monkeypatch.setattr(
        service,
        "_ocr_page",
        lambda _, page_index: "Scanned paper method section." if page_index == 0 else "",
    )

    result = service.extract_text_from_pdf("scanned.pdf")

    assert result[0]["text"] == "Scanned paper method section."
    assert result[0]["char_count"] > 0


def test_text_pages_do_not_trigger_ocr(monkeypatch):
    service = _service(Settings(ocr_enabled=True, ocr_min_text_chars=40))
    pages = [
        {
            "page_number": 1,
            "text": "This PDF already contains enough extractable text.",
            "char_count": 52,
        }
    ]
    monkeypatch.setattr(service, "_extract_pages_with_pymupdf", lambda _: pages)

    def fail_ocr(*args, **kwargs):
        raise AssertionError("OCR should not run for text-based pages")

    monkeypatch.setattr(service, "_ocr_page", fail_ocr)

    result = service.extract_text_from_pdf("text.pdf")

    assert result[0]["text"].startswith("This PDF already")


def test_ocr_disabled_keeps_extracted_text(monkeypatch):
    service = _service(Settings(ocr_enabled=False))
    pages = [{"page_number": 1, "text": "", "char_count": 0}]
    monkeypatch.setattr(service, "_extract_pages_with_pymupdf", lambda _: pages)

    result = service.extract_text_from_pdf("scanned.pdf")

    assert result[0]["text"] == ""


def test_ocr_failure_surfaces_when_no_usable_text(monkeypatch):
    service = _service(Settings(ocr_enabled=True, ocr_min_text_chars=40))
    pages = [{"page_number": 1, "text": "", "char_count": 0}]
    monkeypatch.setattr(service, "_extract_pages_with_pymupdf", lambda _: pages)

    def fail_ocr(*args, **kwargs):
        raise RuntimeError("tesseract missing")

    monkeypatch.setattr(service, "_ocr_page", fail_ocr)

    with pytest.raises(RuntimeError, match="OCR failed"):
        service.extract_text_from_pdf("scanned.pdf")
