"""Phase 10: Personal research notes endpoints."""

from __future__ import annotations

from datetime import datetime, timezone
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database.session import get_db
from app.models.note import Note
from app.models.user import User
from app.schemas.auth import MessageResponse
from app.schemas.note import NoteCreateRequest, NoteResponse, NoteUpdateRequest

router = APIRouter(prefix="/api/notes", tags=["Notes"])


def _get_owned_note(note_id: uuid.UUID, db: Session, user: User) -> Note:
    note = db.get(Note, note_id)
    if note is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found.",
        )
    if note.user_id != user.user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to access this note.",
        )
    return note


@router.get("", response_model=list[NoteResponse])
def list_notes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[NoteResponse]:
    """List personal research notes owned by the authenticated user."""
    notes = db.scalars(
        select(Note)
        .where(Note.user_id == current_user.user_id)
        .order_by(Note.updated_at.desc())
    ).all()
    return [NoteResponse.model_validate(n) for n in notes]


@router.post("", response_model=NoteResponse, status_code=status.HTTP_201_CREATED)
def create_note(
    payload: NoteCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> NoteResponse:
    """Create a new personal research note."""
    note = Note(
        user_id=current_user.user_id,
        paper_id=payload.paper_id,
        title=payload.title.strip(),
        content=payload.content,
        tag=payload.tag.strip(),
        linked_paper_label=payload.linked_paper_label.strip() or "Unlinked Draft",
    )
    db.add(note)
    db.commit()
    db.refresh(note)
    return NoteResponse.model_validate(note)


@router.patch("/{note_id}", response_model=NoteResponse)
def update_note(
    note_id: uuid.UUID,
    payload: NoteUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> NoteResponse:
    """Update a personal research note after verifying ownership."""
    note = _get_owned_note(note_id, db, current_user)
    if payload.title is not None:
        note.title = payload.title.strip()
    if payload.content is not None:
        note.content = payload.content
    if payload.tag is not None:
        note.tag = payload.tag.strip()
    if payload.linked_paper_label is not None:
        note.linked_paper_label = payload.linked_paper_label.strip()
    if payload.paper_id is not None:
        note.paper_id = payload.paper_id
    note.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(note)
    return NoteResponse.model_validate(note)


@router.delete("/{note_id}", response_model=MessageResponse)
def delete_note(
    note_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    """Delete a personal research note after verifying ownership."""
    note = _get_owned_note(note_id, db, current_user)
    db.delete(note)
    db.commit()
    return MessageResponse(message="Note deleted.")
