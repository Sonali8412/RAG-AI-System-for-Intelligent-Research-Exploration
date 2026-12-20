"""Phase 10: Research collections and saved-paper management."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_owned_collection
from app.database.session import get_db
from app.models.collection import Collection, CollectionPaper
from app.models.paper import Paper
from app.models.user import User
from app.schemas.chat import (
    CollectionCreateRequest,
    CollectionPaperRequest,
    CollectionPaperResponse,
    CollectionResponse,
)
from app.schemas.paper import PaperOut

router = APIRouter(prefix="/api/collections", tags=["Collections"])


@router.get("", response_model=list[CollectionResponse])
def list_my_collections(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[CollectionResponse]:
    """List only collections owned by the authenticated user."""
    collections = db.scalars(
        select(Collection)
        .where(Collection.user_id == current_user.user_id)
        .order_by(Collection.created_at.desc())
    ).all()
    results = []
    for col in collections:
        paper_count = db.scalars(
            select(CollectionPaper).where(
                CollectionPaper.collection_id == col.collection_id
            )
        ).all()
        results.append(
            CollectionResponse(
                collection_id=col.collection_id,
                user_id=col.user_id,
                collection_name=col.collection_name,
                created_at=col.created_at,
                paper_count=len(paper_count),
            )
        )
    return results


@router.post("", response_model=CollectionResponse, status_code=status.HTTP_201_CREATED)
def create_collection(
    payload: CollectionCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CollectionResponse:
    """Create a new research collection owned by the authenticated user."""
    collection = Collection(
        user_id=current_user.user_id,
        collection_name=payload.name.strip(),
    )
    db.add(collection)
    db.commit()
    db.refresh(collection)
    return CollectionResponse(
        collection_id=collection.collection_id,
        user_id=collection.user_id,
        collection_name=collection.collection_name,
        created_at=collection.created_at,
        paper_count=0,
    )


@router.get("/{collection_id}/papers", response_model=list[PaperOut])
def list_collection_papers(
    collection_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[PaperOut]:
    require_owned_collection(collection_id, db, current_user)
    papers = db.scalars(
        select(Paper)
        .join(CollectionPaper, CollectionPaper.paper_id == Paper.paper_id)
        .where(CollectionPaper.collection_id == collection_id)
        .order_by(Paper.title)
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


@router.post("/{collection_id}/papers", response_model=CollectionPaperResponse)
def add_paper_to_collection(
    collection_id: uuid.UUID,
    payload: CollectionPaperRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CollectionPaperResponse:
    """Save a paper into a user-owned collection."""
    require_owned_collection(collection_id, db, current_user)

    paper = db.get(Paper, payload.paper_id)
    if paper is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Paper not found.",
        )

    existing = db.scalars(
        select(CollectionPaper).where(
            CollectionPaper.collection_id == collection_id,
            CollectionPaper.paper_id == payload.paper_id,
        )
    ).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Paper is already in this collection.",
        )

    link = CollectionPaper(
        collection_id=collection_id,
        paper_id=payload.paper_id,
    )
    db.add(link)
    db.commit()
    return CollectionPaperResponse(
        collection_id=collection_id,
        paper_id=payload.paper_id,
        message="Paper added to collection.",
    )


@router.delete("/{collection_id}/papers/{paper_id}", response_model=CollectionPaperResponse)
def remove_paper_from_collection(
    collection_id: uuid.UUID,
    paper_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CollectionPaperResponse:
    """Remove a saved paper from a user-owned collection."""
    require_owned_collection(collection_id, db, current_user)

    link = db.scalars(
        select(CollectionPaper).where(
            CollectionPaper.collection_id == collection_id,
            CollectionPaper.paper_id == paper_id,
        )
    ).first()
    if link is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Paper is not in this collection.",
        )

    db.delete(link)
    db.commit()
    return CollectionPaperResponse(
        collection_id=collection_id,
        paper_id=paper_id,
        message="Paper removed from collection.",
    )
