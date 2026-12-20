"""Phase 5: PDF upload, text extraction, chunking, embedding, and ChromaDB storage."""

from __future__ import annotations

import os
import re
import tempfile
import uuid
from pathlib import Path
from typing import Any

from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.models.document import Document, DocumentChunk
from app.schemas.document import DocumentUploadResponse
from app.services import storage_service

MAX_FILE_SIZE_MB = 50
MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024
ALLOWED_EXTENSIONS = {".pdf"}
ALLOWED_MIME_TYPES = {"application/pdf"}

_TARGET_CHUNK_CHARS = 1000
_CHUNK_OVERLAP_CHARS = 200

_SECTION_HEADER_RE = re.compile(
    r"^\s*(?:\d+\.?\s*)?(abstract|introduction|background|related work|literature review|"
    r"methodology|methods|experimental setup|experiments|results|discussion|conclusion|"
    r"references|acknowledgment|acknowledgements|appendix)\b",
    re.IGNORECASE,
)


class DocumentProcessingService:
    """Orchestrates the PDF ingestion pipeline: extract -> clean -> chunk -> embed -> store."""

    def __init__(self, db: Session):
        self.db = db
        self.settings = get_settings()
        self.upload_dir = Path(self.settings.upload_directory)
        if not self._use_supabase_storage():
            self.upload_dir.mkdir(parents=True, exist_ok=True)
        import chromadb
        from sentence_transformers import SentenceTransformer

        self.embedding_model = SentenceTransformer(self.settings.embedding_model_name)
        self.chroma_client = chromadb.PersistentClient(
            path=self.settings.chroma_persist_directory
        )
        self.collection = self.chroma_client.get_or_create_collection(
            name=self.settings.chroma_collection_name
        )

    def _get_settings(self) -> Settings:
        settings = getattr(self, "settings", None)
        return settings if isinstance(settings, Settings) else get_settings()

    def _use_supabase_storage(self) -> bool:
        settings = self._get_settings()
        provider = settings.storage_provider.strip().lower()
        if provider == "local":
            return False
        if provider == "supabase":
            return True
        return storage_service.supabase_storage_configured(settings)

    def validate_pdf_file(self, filename: str, content_type: str | None, size: int) -> None:
        """Validate file extension, MIME type, and size before accepting the upload."""
        ext = Path(filename).suffix.lower()
        if ext not in ALLOWED_EXTENSIONS:
            raise ValueError(f"Unsupported file extension '{ext}'. Only PDF files are allowed.")
        if content_type and content_type not in ALLOWED_MIME_TYPES:
            raise ValueError(
                f"Unsupported MIME type '{content_type}'. Expected 'application/pdf'."
            )
        if size > MAX_FILE_SIZE_BYTES:
            raise ValueError(
                f"File size {size / (1024 * 1024):.1f} MB exceeds the {MAX_FILE_SIZE_MB} MB limit."
            )
        if size == 0:
            raise ValueError("Uploaded file is empty.")

    def save_uploaded_file(self, file_bytes: bytes, filename: str, user_id: uuid.UUID) -> str:
        """Persist the uploaded PDF in configured storage and return its canonical path."""
        if self._use_supabase_storage():
            return storage_service.upload_document(file_bytes, filename, user_id)
        safe_name = f"{user_id}_{uuid.uuid4().hex}_{Path(filename).name}"
        dest = self.upload_dir / safe_name
        dest.write_bytes(file_bytes)
        return str(dest)

    # ------------------------------------------------------------------ #
    # Extraction
    # ------------------------------------------------------------------ #
    def extract_text_from_pdf(self, file_path: str) -> list[dict[str, Any]]:
        """Extract page-level text from a PDF, falling back to OCR for scanned pages."""
        temp_path: str | None = None
        local_path = file_path
        if storage_service.is_supabase_path(file_path):
            file_bytes, _ = storage_service.download_document(file_path)
            with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as handle:
                handle.write(file_bytes)
                temp_path = handle.name
            local_path = temp_path

        try:
            pages = self._extract_pages_with_pymupdf(local_path)
            self._apply_ocr_fallback(pages, local_path)
            return pages
        finally:
            if temp_path:
                try:
                    os.unlink(temp_path)
                except OSError:
                    pass

    def _extract_pages_with_pymupdf(self, file_path: str) -> list[dict[str, Any]]:
        import fitz

        pages: list[dict[str, Any]] = []
        doc = fitz.open(file_path)
        try:
            for page_index in range(doc.page_count):
                page = doc[page_index]
                text = page.get_text("text") or ""
                pages.append(
                    {
                        "page_number": page_index + 1,
                        "text": text,
                        "char_count": len(text),
                    }
                )
        finally:
            doc.close()
        return pages

    def _apply_ocr_fallback(
        self, pages: list[dict[str, Any]], file_path: str
    ) -> None:
        settings = self._get_settings()
        if not getattr(settings, "ocr_enabled", True):
            return
        threshold = int(getattr(settings, "ocr_min_text_chars", 40))
        ocr_errors: list[str] = []
        for page in pages:
            if int(page.get("char_count", 0)) >= threshold:
                continue
            try:
                ocr_text = self._ocr_page(file_path, int(page["page_number"]) - 1)
            except Exception as exc:
                ocr_errors.append(str(exc))
                continue
            cleaned = self.clean_text(ocr_text)
            if cleaned:
                page["text"] = cleaned
                page["char_count"] = len(cleaned)

        if ocr_errors and not any(int(page.get("char_count", 0)) >= threshold for page in pages):
            raise RuntimeError(
                "Scanned PDF detected but OCR failed: "
                + "; ".join(dict.fromkeys(ocr_errors))
            )

    def _ocr_page(self, file_path: str, page_index: int) -> str:
        import fitz
        import pytesseract
        from PIL import Image

        settings = self._get_settings()
        configured_cmd = str(getattr(settings, "tesseract_cmd", "") or "").strip()
        if configured_cmd:
            pytesseract.pytesseract.tesseract_cmd = configured_cmd

        dpi = int(getattr(settings, "ocr_dpi", 300))
        language = str(getattr(settings, "ocr_language", "eng") or "eng")
        scale = max(dpi, 72) / 72
        doc = fitz.open(file_path)
        try:
            page = doc[page_index]
            pixmap = page.get_pixmap(matrix=fitz.Matrix(scale, scale), alpha=False)
            image = Image.frombytes("RGB", (pixmap.width, pixmap.height), pixmap.samples)
            return pytesseract.image_to_string(image, lang=language)
        finally:
            doc.close()

    # ------------------------------------------------------------------ #
    # Cleaning
    # ------------------------------------------------------------------ #
    @staticmethod
    def clean_text(text: str) -> str:
        """Normalize whitespace (including newlines) and remove control characters."""
        text = text.replace("\x00", "")
        text = re.sub(r"\s+", " ", text)
        return text.strip()

    # ------------------------------------------------------------------ #
    # Section identification
    # ------------------------------------------------------------------ #
    @staticmethod
    def identify_section(text: str) -> str | None:
        """Detect an academic section header from the first line of a chunk."""
        first_line = text.strip().split("\n", 1)[0].strip()
        match = _SECTION_HEADER_RE.match(first_line)
        if match:
            return match.group(1).lower().title()
        return None

    # ------------------------------------------------------------------ #
    # Chunking
    # ------------------------------------------------------------------ #
    @staticmethod
    def _split_into_sentences(text: str) -> list[str]:
        """Crude sentence splitter that keeps common abbreviations intact."""
        protected = re.sub(r"(Mr|Mrs|Dr|Prof|et al|e\.g|i\.e|vs)\.", r"\1<DOT>", text)
        parts = re.split(r"(?<=[.!?])\s+(?=[A-Z0-9\(\[\"'])", protected)
        return [p.replace("<DOT>", ".").strip() for p in parts if p.strip()]

    @staticmethod
    def _expand_oversized_sentences(
        sentences: list[str], target_chars: int
    ) -> list[str]:
        """Hard-split sentences that exceed the target chunk size at word boundaries."""
        expanded: list[str] = []
        for sentence in sentences:
            if len(sentence) <= target_chars:
                expanded.append(sentence)
                continue
            start = 0
            while start < len(sentence):
                end = min(start + target_chars, len(sentence))
                piece = sentence[start:end]
                if end < len(sentence):
                    # Prefer a word boundary near the target.
                    last_space = piece.rfind(" ")
                    if last_space > target_chars * 0.5:
                        piece = sentence[start : start + last_space]
                        start = start + last_space
                    else:
                        start = start + target_chars
                else:
                    start = end
                piece = piece.strip()
                if piece:
                    expanded.append(piece)
        return expanded

    def chunk_document(
        self, pages: list[dict[str, Any]]
    ) -> list[dict[str, Any]]:
        """Split extracted pages into overlapping, sentence-aware chunks.

        Each chunk carries: chunk_text, page_number, section_name, chunk_sequence.
        Long sentences are hard-split so every chunk respects the target size.
        """
        chunks: list[dict[str, Any]] = []
        sequence = 0

        def flush(current: list[str], page_number: int, section: str | None) -> None:
            nonlocal sequence
            if current:
                chunks.append(
                    {
                        "chunk_text": " ".join(current),
                        "page_number": page_number,
                        "section_name": section,
                        "chunk_sequence": sequence,
                    }
                )
                sequence += 1

        for page in pages:
            page_number = page["page_number"]
            raw_text = self.clean_text(page["text"])
            if not raw_text:
                continue

            sentences = self._expand_oversized_sentences(
                self._split_into_sentences(raw_text), _TARGET_CHUNK_CHARS
            )

            current: list[str] = []
            current_section: str | None = None

            for sentence in sentences:
                detected = self.identify_section(sentence)
                if detected and current:
                    # Flush before starting a new section.
                    flush(current, page_number, current_section)
                    current = []
                    current_section = detected
                elif detected:
                    current_section = detected

                if current and len(" ".join(current)) + len(sentence) + 1 > _TARGET_CHUNK_CHARS:
                    # Start a new chunk, carrying a short overlap from the tail.
                    flush(current, page_number, current_section)
                    overlap = " ".join(current)[-_CHUNK_OVERLAP_CHARS:]
                    current = [overlap] if overlap else []
                    current_section = current_section

                current.append(sentence)

            flush(current, page_number, current_section)

        return chunks

    # ------------------------------------------------------------------ #
    # Embeddings & vector storage
    # ------------------------------------------------------------------ #
    def generate_embeddings(self, texts: list[str]) -> list[list[float]]:
        """Generate vector embeddings for a list of text chunks."""
        if not texts:
            return []
        embeddings = self.embedding_model.encode(texts, convert_to_numpy=True)
        return embeddings.tolist()

    def store_in_chromadb(
        self,
        chunks: list[dict[str, Any]],
        document_id: uuid.UUID,
        user_id: uuid.UUID,
    ) -> None:
        """Persist chunk embeddings and citation-ready metadata into ChromaDB."""
        if not chunks:
            return
        texts = [c["chunk_text"] for c in chunks]
        embeddings = self.generate_embeddings(texts)
        ids = [str(c["chunk_id"]) for c in chunks]
        metadatas = [
            {
                "chunk_id": str(c["chunk_id"]),
                "document_id": str(document_id),
                "user_id": str(user_id),
                "page_number": c["page_number"],
                "section_name": c.get("section_name") or "",
                "chunk_sequence": c["chunk_sequence"],
            }
            for c in chunks
        ]
        self.collection.add(ids=ids, embeddings=embeddings, metadatas=metadatas, documents=texts)

    # ------------------------------------------------------------------ #
    # Orchestration
    # ------------------------------------------------------------------ #
    def process_document(
        self, document: Document, file_path: str
    ) -> DocumentUploadResponse:
        """Run the full ingestion pipeline for a document."""
        document.processing_status = "processing"
        self.db.commit()

        try:
            pages = self.extract_text_from_pdf(file_path)
            page_count = len(pages)

            chunks = self.chunk_document(pages)

            # Persist chunks to the relational database.
            db_chunks = []
            for idx, chunk in enumerate(chunks):
                chunk_id = uuid.uuid4()
                chunk["chunk_id"] = chunk_id
                db_chunk = DocumentChunk(
                    chunk_id=chunk_id,
                    document_id=document.document_id,
                    chunk_text=chunk["chunk_text"],
                    page_number=chunk["page_number"],
                    section_name=chunk["section_name"],
                    embedding_reference=str(chunk_id),
                )
                self.db.add(db_chunk)
                db_chunks.append(db_chunk)
            self.db.commit()

            # Store embeddings in ChromaDB using the same stable chunk IDs.
            self.store_in_chromadb(chunks, document.document_id, document.user_id)

            document.processing_status = "completed"
            self.db.commit()

            return DocumentUploadResponse(
                document_id=document.document_id,
                file_path=document.file_path,
                processing_status=document.processing_status,
                chunk_count=len(db_chunks),
                page_count=page_count,
                uploaded_at=document.uploaded_at,
            )
        except Exception as exc:
            document.processing_status = "failed"
            self.db.commit()
            raise RuntimeError(f"Document processing failed: {exc}") from exc
