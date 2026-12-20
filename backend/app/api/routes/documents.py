import uuid

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_owned_document
from app.database.session import get_db
from app.models.document import Document, DocumentChunk
from app.models.paper import Paper
from app.models.user import User
from app.services import storage_service
from app.services.document_processing_service import DocumentProcessingService
from app.services.rag_service import RAGService
from app.schemas.auth import MessageResponse
from app.schemas.chat import SummarizeRequest, SummarizeResponse
from app.schemas.document import (
    DocumentCreateRequest,
    DocumentResponse,
    DocumentStatusResponse,
    DocumentUploadResponse,
)

router = APIRouter(prefix="/api/documents", tags=["Documents"])


@router.get("", response_model=list[DocumentResponse])
def list_my_documents(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[DocumentResponse]:
    """List only documents owned by the authenticated user."""
    docs = db.scalars(
        select(Document)
        .where(Document.user_id == current_user.user_id)
        .order_by(Document.uploaded_at.desc())
    ).all()
    return [DocumentResponse.model_validate(doc) for doc in docs]


@router.post("", response_model=DocumentResponse, status_code=status.HTTP_201_CREATED)
def create_document_record(
    payload: DocumentCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentResponse:
    """Register a private document record owned by the authenticated user."""
    doc = Document(
        user_id=current_user.user_id,
        paper_id=payload.paper_id,
        file_path=payload.file_path.strip(),
        processing_status="pending",
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return DocumentResponse.model_validate(doc)


@router.post("/upload", response_model=DocumentUploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    paper_id: uuid.UUID | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentUploadResponse:
    """Upload a PDF, extract text, chunk, embed, and store it for RAG retrieval."""
    contents = await file.read()

    service = DocumentProcessingService(db)
    try:
        service.validate_pdf_file(
            filename=file.filename or "uploaded.pdf",
            content_type=file.content_type,
            size=len(contents),
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    file_path = service.save_uploaded_file(
        file_bytes=contents,
        filename=file.filename or "uploaded.pdf",
        user_id=current_user.user_id,
    )

    document = Document(
        user_id=current_user.user_id,
        paper_id=paper_id,
        file_path=file_path,
        processing_status="pending",
    )
    db.add(document)
    db.commit()
    db.refresh(document)

    try:
        return service.process_document(document, file_path)
    except RuntimeError:
        if storage_service.is_supabase_path(file_path):
            try:
                storage_service.delete_document(file_path)
            except RuntimeError:
                pass
        raise


@router.get("/{document_id}", response_model=DocumentResponse)
def get_document_record(
    document_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentResponse:
    """Retrieve a single document after validating user ownership."""
    doc = require_owned_document(document_id, db, current_user)
    return DocumentResponse.model_validate(doc)


@router.get("/{document_id}/status", response_model=DocumentStatusResponse)
def get_document_status(
    document_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentStatusResponse:
    """Return the processing status of an uploaded document."""
    doc = require_owned_document(document_id, db, current_user)
    chunk_count = db.scalars(
        select(DocumentChunk).where(DocumentChunk.document_id == document_id)
    ).all()
    return DocumentStatusResponse(
        document_id=doc.document_id,
        processing_status=doc.processing_status,
        chunk_count=len(chunk_count),
        error_message=None if doc.processing_status != "failed" else "Processing failed.",
    )


@router.delete("/{document_id}", response_model=MessageResponse)
def delete_document_record(
    document_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    """Delete a document after validating user ownership."""
    doc = require_owned_document(document_id, db, current_user)
    file_path = doc.file_path
    db.delete(doc)
    db.commit()
    if storage_service.is_supabase_path(file_path):
        try:
            storage_service.delete_document(file_path)
        except RuntimeError as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Document record deleted, but storage cleanup failed: {exc}",
            ) from exc
    return MessageResponse(message="Document deleted.")


@router.post("/{document_id}/summarize", response_model=SummarizeResponse)
async def summarize_document(
    document_id: uuid.UUID,
    payload: SummarizeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SummarizeResponse:
    """Generate a structured, citation-grounded summary of an uploaded document."""
    doc = require_owned_document(document_id, db, current_user)

    chunks = db.scalars(
        select(DocumentChunk).where(DocumentChunk.document_id == document_id)
    ).all()
    if not chunks:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Document has no indexed chunks. Ensure processing completed.",
        )

    rag_service = RAGService(db)
    context_passages = [
        {
            "document_id": doc.document_id,
            "chunk_id": c.chunk_id,
            "text": c.chunk_text,
            "page_number": c.page_number,
            "section_name": c.section_name,
            "label": f"[Doc {str(doc.document_id)[:8]}, p.{c.page_number}]",
        }
        for c in chunks[:8]
    ]

    summary_prompt = (
        "Generate a structured research summary of the document using ONLY the "
        "provided evidence. Include these sections: Research Objective, Problem "
        "Statement, Proposed Methodology, Dataset Used, Experimental Setup, Key "
        "Findings, Results, Research Limitations, Future Research Directions. "
        "Mark any section as 'Not mentioned in document' if unsupported. Cite "
        "each section with [Source N] notation."
    )
    context_text = "\n\n".join(
        f"{p['label']} {p['text']}" for p in context_passages
    )

    settings = rag_service.settings
    if not settings.gemini_api_key:
        combined = "\n".join(p["text"] for p in context_passages)
        return SummarizeResponse(
            document_id=doc.document_id,
            summary=f"Gemini API key not configured. Here is the extracted document content:\n\n{combined[:2000]}",
            sections={},
            citations=[],
        )

    import httpx

    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{settings.gemini_model}:generateContent?key={settings.gemini_api_key}"
    )
    payload_json = {
        "contents": [
            {
                "parts": [
                    {
                        "text": (
                            f"{summary_prompt}\n\n"
                            f"Document Evidence:\n{context_text}\n\n"
                            "Return the structured summary with citations:"
                        )
                    }
                ]
            }
        ],
        "generationConfig": {
            "temperature": 0.2,
            "maxOutputTokens": 1500,
            "topP": 0.9,
        },
    }

    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.post(url, json=payload_json)
        response.raise_for_status()
        data = response.json()

    summary_text = data.get("candidates", [{}])[0].get(
        "content", {}
    ).get("parts", [{}])[0].get("text", "")

    citations = []
    for idx, p in enumerate(context_passages):
        citations.append(
            {
                "citation_id": f"sum-cite-{idx + 1}",
                "document_id": p["document_id"],
                "chunk_id": p["chunk_id"],
                "page_number": p.get("page_number"),
                "section_name": p.get("section_name"),
                "quote": p["text"][:300],
                "label": p["label"],
            }
        )

    return SummarizeResponse(
        document_id=doc.document_id,
        summary=summary_text or "No summary could be generated.",
        sections={"structured_summary": summary_text},
        citations=citations,
    )
