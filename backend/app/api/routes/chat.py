"""Phase 7: RAG chat endpoint and Phase 6: Semantic search endpoint."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_owned_document
from app.database.session import get_db
from app.models.user import User
from app.services.conversation_service import get_owned_conversation, persist_chat_turn
from app.services.rag_service import RAGService
from app.services.semantic_search_service import SemanticSearchService
from app.schemas.chat import (
    ChatRequest,
    ChatResponse,
    SemanticSearchRequest,
    SemanticSearchResponse,
)

router = APIRouter(tags=["RAG & Semantic Search"])


@router.post("/api/chat", response_model=ChatResponse)
async def chat(
    request: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ChatResponse:
    """Ask an evidence-grounded research question over indexed PDF documents."""
    for doc_id in request.document_ids:
        require_owned_document(doc_id, db, current_user)
    if request.conversation_id:
        get_owned_conversation(db, request.conversation_id, current_user)

    rag_service = RAGService(db)
    response = await rag_service.answer_question(request, current_user.user_id)
    return persist_chat_turn(db, current_user, request, response)


@router.post("/api/search/semantic", response_model=SemanticSearchResponse)
async def semantic_search(
    request: SemanticSearchRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SemanticSearchResponse:
    """Perform similarity-based retrieval over indexed document chunks."""
    for doc_id in request.document_ids:
        require_owned_document(doc_id, db, current_user)

    from sentence_transformers import SentenceTransformer
    from app.core.config import get_settings

    settings = get_settings()
    embedding_model = SentenceTransformer(settings.embedding_model_name)

    search_service = SemanticSearchService(db)
    return search_service.search(request, embedding_model, current_user.user_id)
