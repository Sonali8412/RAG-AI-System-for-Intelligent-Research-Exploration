from datetime import datetime
import uuid

from pydantic import BaseModel, Field


class NoteCreateRequest(BaseModel):
    """Payload to create a personal research note."""

    title: str = Field(default="Untitled Research Note", min_length=1, max_length=500)
    content: str = Field(default="")
    tag: str = Field(default="Draft", min_length=1, max_length=100)
    linked_paper_label: str = Field(default="Unlinked Draft", max_length=255)
    paper_id: uuid.UUID | None = None


class NoteUpdateRequest(BaseModel):
    """Payload to update an existing personal research note."""

    title: str | None = Field(default=None, min_length=1, max_length=500)
    content: str | None = None
    tag: str | None = Field(default=None, min_length=1, max_length=100)
    linked_paper_label: str | None = Field(default=None, max_length=255)
    paper_id: uuid.UUID | None = None


class NoteResponse(BaseModel):
    """Serialized personal research note returned to its owner."""

    note_id: uuid.UUID
    user_id: uuid.UUID
    paper_id: uuid.UUID | None
    title: str
    content: str
    tag: str
    linked_paper_label: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
