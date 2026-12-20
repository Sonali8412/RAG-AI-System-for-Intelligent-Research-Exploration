from typing import Literal
from datetime import datetime
import uuid

from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    """User question sent to the RAG research assistant."""

    message: str = Field(min_length=1, max_length=2000)
    document_ids: list[uuid.UUID] = Field(default_factory=list)
    top_k: int = Field(default=5, ge=1, le=20)
    conversation_id: uuid.UUID | None = None


class CitationOut(BaseModel):
    """A single verified citation attached to an AI answer."""

    citation_id: str
    document_id: uuid.UUID
    chunk_id: uuid.UUID
    page_number: int | None
    section_name: str | None
    quote: str
    label: str


class ChatResponse(BaseModel):
    """Evidence-grounded AI response with verified citations."""

    message_id: uuid.UUID
    conversation_id: uuid.UUID | None = None
    answer: str
    citations: list[CitationOut] = Field(default_factory=list)
    evidence_passages: list[dict] = Field(default_factory=list)
    abstained: bool = False


class SemanticSearchRequest(BaseModel):
    """Semantic retrieval query over indexed document chunks."""

    query: str = Field(min_length=1, max_length=500)
    document_ids: list[uuid.UUID] = Field(default_factory=list)
    top_k: int = Field(default=5, ge=1, le=20)


class SemanticSearchResult(BaseModel):
    """A single retrieved chunk with metadata and similarity score."""

    chunk_id: uuid.UUID
    document_id: uuid.UUID
    page_number: int | None
    section_name: str | None
    chunk_text: str
    score: float


class SemanticSearchResponse(BaseModel):
    """Retrieved passages relevant to the user query."""

    query: str
    results: list[SemanticSearchResult] = Field(default_factory=list)


class SummarizeRequest(BaseModel):
    """Request to generate a structured summary of a document."""

    document_id: uuid.UUID
    summary_type: str = Field(default="structured")


class SummarizeResponse(BaseModel):
    """Generated structured research summary with citations."""

    document_id: uuid.UUID
    summary: str
    sections: dict[str, str] = Field(default_factory=dict)
    citations: list[CitationOut] = Field(default_factory=list)


class ComparisonRequest(BaseModel):
    """Request to compare multiple papers across shared attributes."""

    paper_ids: list[uuid.UUID] = Field(min_length=2, max_length=4)


class ComparisonAttribute(BaseModel):
    """A single comparable attribute across papers."""

    parameter: str
    values: dict[uuid.UUID, str] = Field(default_factory=dict)


class ComparisonResponse(BaseModel):
    """Structured multi-paper comparison table with citations."""

    comparison_id: uuid.UUID
    parameters: list[ComparisonAttribute] = Field(default_factory=list)
    citations: list[CitationOut] = Field(default_factory=list)


class CollectionCreateRequest(BaseModel):
    """Request to create a new user-owned research collection."""

    name: str = Field(min_length=1, max_length=255)


class CollectionResponse(BaseModel):
    """Serialized research collection belonging to an authenticated user."""

    collection_id: uuid.UUID
    user_id: uuid.UUID
    collection_name: str
    created_at: datetime
    paper_count: int = 0

    model_config = {"from_attributes": True}


class CollectionPaperRequest(BaseModel):
    """Request to add a paper to a collection."""

    paper_id: uuid.UUID


class CollectionPaperResponse(BaseModel):
    """Confirmation that a paper was added to or removed from a collection."""

    collection_id: uuid.UUID
    paper_id: uuid.UUID
    message: str


class ConversationCreateRequest(BaseModel):
    """Request to start a new research conversation."""

    title: str | None = Field(default=None, max_length=500)


class ConversationMessageOut(BaseModel):
    """A persisted message within a research conversation."""

    message_id: uuid.UUID
    role: str
    message_content: str
    created_at: datetime

    model_config = {"from_attributes": True}


class ConversationOut(BaseModel):
    """Serialized research conversation with its message history."""

    conversation_id: uuid.UUID
    title: str
    created_at: datetime
    messages: list[ConversationMessageOut] = Field(default_factory=list)

    model_config = {"from_attributes": True}
