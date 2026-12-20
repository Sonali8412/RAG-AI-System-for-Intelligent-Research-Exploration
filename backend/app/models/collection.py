from datetime import datetime, timezone
import uuid

from sqlalchemy import DateTime, ForeignKey, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base


class Collection(Base):
    """User-defined research paper collection (PRD Section 8.1: Collections)."""

    __tablename__ = "collections"

    collection_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False,
    )
    collection_name: Mapped[str] = mapped_column(String(255), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    user = relationship("User", back_populates="collections")
    paper_links = relationship(
        "CollectionPaper", back_populates="collection", cascade="all, delete-orphan"
    )


class CollectionPaper(Base):
    """Join table linking collections and saved papers (PRD Section 8.1: Collection_Papers)."""

    __tablename__ = "collection_papers"

    collection_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("collections.collection_id", ondelete="CASCADE"),
        primary_key=True,
    )
    paper_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("papers.paper_id", ondelete="CASCADE"),
        primary_key=True,
    )

    collection = relationship("Collection", back_populates="paper_links")
    paper = relationship("Paper", back_populates="collection_links")
