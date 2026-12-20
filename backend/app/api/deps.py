import uuid

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import InvalidTokenError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import decode_token
from app.database.session import get_db
from app.models.collection import Collection
from app.models.conversation import Conversation
from app.models.document import Document
from app.models.user import User

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Validate Bearer JWT and return the authenticated User record."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials were not provided.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        claims = decode_token(credentials.credentials, expected_type="access")
        user_id = uuid.UUID(str(claims["sub"]))
    except (InvalidTokenError, KeyError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    user = db.get(User, user_id)
    if user is None:
        email = str(claims.get("email", "")).strip().lower()
        if email:
            existing_by_email = db.scalar(select(User).where(User.email == email))
            if existing_by_email is not None and existing_by_email.user_id != user_id:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Authenticated identity does not match this account.",
                    headers={"WWW-Authenticate": "Bearer"},
                )
            metadata = claims.get("user_metadata")
            if not isinstance(metadata, dict):
                metadata = {}
            user = User(
                user_id=user_id,
                name=str(metadata.get("name") or email.split("@", 1)[0]),
                email=email,
                role=str(metadata.get("role") or "Research Scholar"),
            )
            db.add(user)
            db.commit()
            db.refresh(user)

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authenticated user record not found.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return user


def require_owned_document(
    document_id: uuid.UUID,
    db: Session,
    current_user: User,
) -> Document:
    """Fetch a document and verify it belongs to current_user."""
    document = db.get(Document, document_id)
    if document is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found.",
        )
    if document.user_id != current_user.user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to access this document.",
        )
    return document


def require_owned_collection(
    collection_id: uuid.UUID,
    db: Session,
    current_user: User,
) -> Collection:
    """Fetch a collection and verify it belongs to current_user."""
    collection = db.get(Collection, collection_id)
    if collection is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Collection not found.",
        )
    if collection.user_id != current_user.user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to access this collection.",
        )
    return collection


def require_owned_conversation(
    conversation_id: uuid.UUID,
    db: Session,
    current_user: User,
) -> Conversation:
    """Fetch a conversation and verify it belongs to current_user."""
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
