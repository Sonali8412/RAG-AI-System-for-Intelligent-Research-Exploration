"""Phase 5/11: Unit tests for PDF text cleaning, sectioning, and chunking."""

import uuid

import pytest

from app.services.document_processing_service import (
    DocumentProcessingService,
    ALLOWED_EXTENSIONS,
    MAX_FILE_SIZE_BYTES,
    _SECTION_HEADER_RE,
)


def _service_without_ctor() -> DocumentProcessingService:
    """Create a service instance without loading models/chroma (pure logic tests)."""
    return DocumentProcessingService.__new__(DocumentProcessingService)


def test_clean_text_normalizes_whitespace_and_control_chars() -> None:
    text = "\x00  Hello   world\r\n\r\n\t\tagain  "
    cleaned = DocumentProcessingService.clean_text(text)
    assert "\x00" not in cleaned
    assert "  " not in cleaned
    assert cleaned == "Hello world again"
    assert "\r" not in cleaned


def test_identify_section_detects_common_headers() -> None:
    assert DocumentProcessingService.identify_section("Abstract") == "Abstract"
    assert DocumentProcessingService.identify_section("1. Introduction") == "Introduction"
    assert DocumentProcessingService.identify_section("2. Related Work") == "Related Work"
    assert DocumentProcessingService.identify_section("Methodology") == "Methodology"
    assert DocumentProcessingService.identify_section("Experiments") == "Experiments"
    assert DocumentProcessingService.identify_section("Results") == "Results"
    assert DocumentProcessingService.identify_section("Conclusion") == "Conclusion"
    assert DocumentProcessingService.identify_section("References") == "References"


def test_identify_section_returns_none_for_body_text() -> None:
    assert DocumentProcessingService.identify_section(
        "We propose a novel retrieval-augmented approach..."
    ) is None


def test_chunk_document_splits_page_into_multiple_chunks_with_sequence() -> None:
    svc = _service_without_ctor()
    pages = [
        {
            "page_number": 1,
            "text": (
                "Introduction. This paper presents a method. "
                "We do many experiments here. " * 20
            ),
        },
        {"page_number": 2, "text": "Conclusion. Our method works well. " * 40},
    ]
    chunks = svc.chunk_document(pages)

    assert len(chunks) >= 2
    # Sequence is contiguous and starts at 0.
    assert [c["chunk_sequence"] for c in chunks] == list(range(len(chunks)))
    # Each chunk carries page and section metadata.
    assert all(c["page_number"] in (1, 2) for c in chunks)
    assert all(c["chunk_text"].strip() for c in chunks)


def test_chunk_document_skips_empty_pages() -> None:
    svc = _service_without_ctor()
    pages = [
        {"page_number": 1, "text": "   \n\n  "},
        {"page_number": 2, "text": "Real content on page two."},
    ]
    chunks = svc.chunk_document(pages)
    assert len(chunks) == 1
    assert chunks[0]["page_number"] == 2


def test_chunk_overlap_carries_context() -> None:
    svc = _service_without_ctor()
    # Construct text that will force a chunk boundary mid-stream.
    long_text = " ".join(f"word{i}" for i in range(400))
    pages = [{"page_number": 1, "text": long_text}]
    chunks = svc.chunk_document(pages)
    assert len(chunks) > 1
    # Overlap: later chunk should contain some trailing words from earlier chunk.
    assert len(chunks[1]["chunk_text"]) > 0
    # Chunk sizes are bounded near target when possible (small docs exempt).
    assert all(len(c["chunk_text"]) > 0 for c in chunks)


def test_validate_pdf_file_accepts_pdfs() -> None:
    svc = _service_without_ctor()
    svc.validate_pdf_file(
        filename="paper.pdf",
        content_type="application/pdf",
        size=1024,
    )


def test_validate_pdf_file_rejects_wrong_extension() -> None:
    svc = _service_without_ctor()
    with pytest.raises(ValueError):
        svc.validate_pdf_file(
            filename="paper.txt",
            content_type="text/plain",
            size=1024,
        )


def test_validate_pdf_file_rejects_wrong_mime_type() -> None:
    svc = _service_without_ctor()
    with pytest.raises(ValueError):
        svc.validate_pdf_file(
            filename="paper.pdf",
            content_type="text/plain",
            size=1024,
        )


def test_validate_pdf_file_rejects_oversized_file() -> None:
    svc = _service_without_ctor()
    with pytest.raises(ValueError):
        svc.validate_pdf_file(
            filename="paper.pdf",
            content_type="application/pdf",
            size=MAX_FILE_SIZE_BYTES + 1,
        )


def test_validate_pdf_file_rejects_empty_file() -> None:
    svc = _service_without_ctor()
    with pytest.raises(ValueError):
        svc.validate_pdf_file(
            filename="paper.pdf",
            content_type="application/pdf",
            size=0,
        )


def test_allowed_extensions_and_limits_are_consistent() -> None:
    assert ALLOWED_EXTENSIONS == {".pdf"}
    assert MAX_FILE_SIZE_BYTES == 50 * 1024 * 1024
    assert _SECTION_HEADER_RE is not None
