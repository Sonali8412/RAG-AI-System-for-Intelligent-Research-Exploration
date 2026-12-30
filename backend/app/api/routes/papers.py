from typing import Literal
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database.session import get_db
from app.integrations.crossref import fetch_crossref_by_doi
from app.models.collection import Collection, CollectionPaper
from app.models.document import Document, DocumentChunk
from app.models.paper import Paper
from app.models.user import User
from app.schemas.auth import MessageResponse
from app.schemas.chat import (
    CollectionPaperResponse,
    ComparisonAttribute,
    ComparisonRequest,
    ComparisonResponse,
)
from app.schemas.paper import (
    NormalizedPaperCandidate,
    PaperOut,
    PaperSearchResponse,
    SourceCatalogResponse,
    SourceKey,
)
from app.services.paper_search_service import (
    available_source_keys,
    get_source_catalog,
    search_academic_papers,
)

router = APIRouter(prefix="/api/papers", tags=["Papers"])


def _get_or_create_saved_collection(
    db: Session, current_user: User
) -> Collection:
    collection = db.scalar(
        select(Collection).where(
            Collection.user_id == current_user.user_id,
            Collection.collection_name == "Saved Papers",
        )
    )
    if collection is None:
        collection = Collection(
            user_id=current_user.user_id,
            collection_name="Saved Papers",
        )
        db.add(collection)
        db.commit()
        db.refresh(collection)
    return collection


@router.get("/sources", response_model=SourceCatalogResponse)
def list_academic_sources() -> SourceCatalogResponse:
    """List all supported academic discovery sources and their availability."""
    return get_source_catalog()


@router.get("/search", response_model=PaperSearchResponse)
async def search_papers(
    q: str = Query(..., min_length=2, max_length=300),
    sources: str | None = Query(
        default=None,
        description="Comma-separated source keys from /api/papers/sources",
    ),
    year_from: int | None = Query(default=None, ge=1900, le=2100),
    year_to: int | None = Query(default=None, ge=1900, le=2100),
    author: str | None = Query(default=None, max_length=120),
    domain: str | None = Query(default=None, max_length=120),
    open_access_only: bool = Query(default=False),
    sort: Literal["relevance", "newest", "cited"] = Query(default="relevance"),
    limit: int = Query(default=6, ge=1, le=20),
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PaperSearchResponse:
    """Search integrated academic databases and return normalized, deduplicated papers."""
    enabled_sources = available_source_keys()
    selected_sources: list[SourceKey] = list(enabled_sources)
    if sources:
        parsed = [
            s.strip().lower()
            for s in sources.split(",")
            if s.strip().lower() in enabled_sources
        ]
        if not parsed:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No valid academic sources selected.",
            )
        selected_sources = parsed  # type: ignore[assignment]

    return await search_academic_papers(
        db,
        query=q,
        sources=selected_sources,
        per_source_limit=limit,
        year_from=year_from,
        year_to=year_to,
        author=author,
        domain=domain,
        open_access_only=open_access_only,
        sort=sort,
    )


@router.get("/verify-doi", response_model=NormalizedPaperCandidate)
async def verify_doi_via_crossref(
    doi: str = Query(..., min_length=4, max_length=255),
    _: User = Depends(get_current_user),
) -> NormalizedPaperCandidate:
    """Verify and retrieve publication metadata for a DOI using Crossref."""
    candidate = await fetch_crossref_by_doi(doi)
    if candidate is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="DOI record not found in Crossref.",
        )
    return candidate


@router.get("/saved", response_model=list[PaperOut])
def list_saved_papers(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[PaperOut]:
    collection = db.scalar(
        select(Collection).where(
            Collection.user_id == current_user.user_id,
            Collection.collection_name == "Saved Papers",
        )
    )
    if collection is None:
        return []
    papers = db.scalars(
        select(Paper)
        .join(CollectionPaper, CollectionPaper.paper_id == Paper.paper_id)
        .where(CollectionPaper.collection_id == collection.collection_id)
        .order_by(Paper.publication_year.desc())
    ).all()
    return [
        PaperOut(
            paper_id=paper.paper_id,
            title=paper.title,
            abstract=paper.abstract,
            authors=paper.authors or [],
            publication_year=paper.publication_year,
            doi=paper.doi,
            source=paper.source,
            sources_found=[paper.source],
            pdf_url=paper.pdf_url,
            access_status=paper.access_status,
            citation_count=paper.citation_count,
            venue=paper.venue,
            domain=paper.domain,
            publication_type=paper.publication_type,
            external_url=paper.external_url,
        )
        for paper in papers
    ]


@router.post("/{paper_id}/save", response_model=CollectionPaperResponse)
def save_paper(
    paper_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CollectionPaperResponse:
    paper = db.get(Paper, paper_id)
    if paper is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Paper not found.",
        )

    collection = _get_or_create_saved_collection(db, current_user)
    existing = db.scalar(
        select(CollectionPaper).where(
            CollectionPaper.collection_id == collection.collection_id,
            CollectionPaper.paper_id == paper_id,
        )
    )
    if existing is None:
        db.add(
            CollectionPaper(
                collection_id=collection.collection_id,
                paper_id=paper_id,
            )
        )
        db.commit()

    return CollectionPaperResponse(
        collection_id=collection.collection_id,
        paper_id=paper_id,
        message="Paper saved.",
    )


@router.delete("/{paper_id}/save", response_model=MessageResponse)
def unsave_paper(
    paper_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    collection = db.scalar(
        select(Collection).where(
            Collection.user_id == current_user.user_id,
            Collection.collection_name == "Saved Papers",
        )
    )
    if collection is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Saved paper not found.",
        )

    link = db.scalar(
        select(CollectionPaper).where(
            CollectionPaper.collection_id == collection.collection_id,
            CollectionPaper.paper_id == paper_id,
        )
    )
    if link is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Saved paper not found.",
        )

    db.delete(link)
    db.commit()
    return MessageResponse(message="Paper removed from saved papers.")


@router.get("/{paper_id}", response_model=PaperOut)
def get_paper_details(
    paper_id: uuid.UUID,
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PaperOut:
    """Retrieve stored publication metadata by paper_id."""
    paper = db.get(Paper, paper_id)
    if paper is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Paper not found.",
        )
    return PaperOut(
        paper_id=paper.paper_id,
        title=paper.title,
        abstract=paper.abstract,
        authors=paper.authors or [],
        publication_year=paper.publication_year,
        doi=paper.doi,
        source=paper.source,
        sources_found=[paper.source],
        pdf_url=paper.pdf_url,
        access_status=paper.access_status,
        citation_count=paper.citation_count,
        venue=paper.venue,
        domain=paper.domain,
        publication_type=paper.publication_type,
        external_url=paper.external_url,
    )


@router.post("/compare", response_model=ComparisonResponse)
async def compare_papers(
    payload: ComparisonRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ComparisonResponse:
    """Compare multiple papers across shared research attributes with citations."""
    papers = []
    for paper_id in payload.paper_ids:
        paper = db.get(Paper, paper_id)
        if paper is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Paper {paper_id} not found.",
            )
        papers.append(paper)

    parameters = [
        "Research Objective",
        "Methodology",
        "Dataset",
        "Experimental Setup",
        "Results",
        "Limitations",
        "Future Scope",
    ]

    comparison_attributes: list[ComparisonAttribute] = []
    citations = []

    for param in parameters:
        values: dict[uuid.UUID, str] = {}
        for paper in papers:
            # Find relevant chunks mentioning this parameter across the paper's documents.
            chunks = db.scalars(
                select(DocumentChunk)
                .join(Document, DocumentChunk.document_id == Document.document_id)
                .where(Document.paper_id == paper.paper_id)
                .where(DocumentChunk.chunk_text.ilike(f"%{param}%"))
                .limit(1)
            ).all()
            if chunks:
                values[paper.paper_id] = chunks[0].chunk_text[:200]
            else:
                values[paper.paper_id] = "Not mentioned in indexed content."
        comparison_attributes.append(
            ComparisonAttribute(parameter=param, values=values)
        )

    # Build citations from all chunks referenced across compared papers.
    for paper in papers:
        chunks = db.scalars(
            select(DocumentChunk)
            .join(Document, DocumentChunk.document_id == Document.document_id)
            .where(Document.paper_id == paper.paper_id)
            .limit(2)
        ).all()
        for c in chunks:
            citations.append(
                {
                    "citation_id": f"comp-cite-{c.chunk_id}",
                    "document_id": c.document_id,
                    "chunk_id": c.chunk_id,
                    "page_number": c.page_number,
                    "section_name": c.section_name,
                    "quote": c.chunk_text[:300],
                    "label": f"[Doc {str(c.document_id)[:8]}, p.{c.page_number}]",
                }
            )

    return ComparisonResponse(
        comparison_id=uuid.uuid4(),
        parameters=comparison_attributes,
        citations=citations,
    )
