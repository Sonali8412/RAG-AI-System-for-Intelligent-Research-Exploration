from datetime import datetime
import uuid

from pydantic import BaseModel, Field


class DocumentCreateRequest(BaseModel):
    """Payload to register a user-owned document record."""

    file_path: str = Field(min_length=1, max_length=1000)
    paper_id: uuid.UUID | None = None


class DocumentResponse(BaseModel):
    """Serialized document metadata belonging to an authenticated user."""

    document_id: uuid.UUID
    paper_id: uuid.UUID | None
    user_id: uuid.UUID
    file_path: str
    processing_status: str
    uploaded_at: datetime

    model_config = {"from_attributes": True}


class DocumentUploadResponse(BaseModel):
    """Response returned after a PDF is uploaded and processed."""

    document_id: uuid.UUID
    file_path: str
    processing_status: str
    chunk_count: int
    page_count: int
    uploaded_at: datetime

    model_config = {"from_attributes": True}


class DocumentStatusResponse(BaseModel):
    """Processing status for a user-owned document."""

    document_id: uuid.UUID
    processing_status: str
    chunk_count: int
    error_message: str | None = None

    model_config = {"from_attributes": True}
