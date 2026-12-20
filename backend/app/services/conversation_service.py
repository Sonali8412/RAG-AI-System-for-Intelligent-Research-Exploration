from __future__ import annotations

import uuid

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.citation import Citation
from app.models.conversation import Conversation, Message
from app.models.user import User
from app.schemas.chat import ChatRequest, ChatResponse


def create_conversation(
    db: Session, current_user: User, title: str | None = None
) -> Conversation:
    conversation = Conversation(
        user_id=current_user.user_id,
        title=(title or "New Research Conversation").strip()[:500],
    )
    db.add(conversation)
    db.commit()
    db.refresh(conversation)
    return conversation


def get_owned_conversation(
    db: Session, conversation_id: uuid.UUID, current_user: User
) -> Conversation:
    conversation = db.get(Conversation, conversation_id)
    if conversation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found.",
        )
    if conversation.user_id != current_user.user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to access this conversation.",
        )
    return conversation


def persist_chat_turn(
    db: Session,
    current_user: User,
    request: ChatRequest,
    response: ChatResponse,
) -> ChatResponse:
    conversation = (
        get_owned_conversation(db, request.conversation_id, current_user)
        if request.conversation_id
        else create_conversation(db, current_user, request.message[:80])
    )

    user_message = Message(
        conversation_id=conversation.conversation_id,
        role="user",
        message_content=request.message,
    )
    assistant_message = Message(
        conversation_id=conversation.conversation_id,
        role="assistant",
        message_content=response.answer,
    )
    db.add_all([user_message, assistant_message])
    db.flush()

    for citation in response.citations:
        db.add(
            Citation(
                message_id=assistant_message.message_id,
                document_id=citation.document_id,
                chunk_id=citation.chunk_id,
                page_number=citation.page_number,
                supporting_text=citation.quote,
            )
        )

    if len(conversation.messages) == 0 and conversation.title == "New Research Conversation":
        conversation.title = request.message[:500]

    db.commit()
    db.refresh(assistant_message)

    response.conversation_id = conversation.conversation_id
    response.message_id = assistant_message.message_id
    return response


def list_user_conversations(db: Session, current_user: User) -> list[Conversation]:
    return list(
        db.scalars(
            select(Conversation)
            .where(Conversation.user_id == current_user.user_id)
            .order_by(Conversation.created_at.desc())
        ).all()
    )
