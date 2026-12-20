from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.auth import router as auth_router
from app.api.routes.chat import router as chat_router
from app.api.routes.collections import router as collections_router
from app.api.routes.conversations import router as conversations_router
from app.api.routes.documents import router as documents_router
from app.api.routes.health import router as health_router
from app.api.routes.notes import router as notes_router
from app.api.routes.papers import router as papers_router
from app.core.config import get_settings
from app.database.base import Base
from app.database.session import engine
from app.models import (  # noqa: F401 - ensures ORM models register on Base.metadata
    Citation,
    Collection,
    CollectionPaper,
    Conversation,
    Document,
    DocumentChunk,
    Message,
    Note,
    Paper,
    User,
)

settings = get_settings()


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Create development SQLite tables on startup when using SQLite."""
    if settings.database_url.startswith("sqlite"):
        Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="RAISE (AI Retrieval-Augmented Intelligent Research Exploration) Backend API",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(auth_router)
app.include_router(documents_router)
app.include_router(papers_router)
app.include_router(chat_router)
app.include_router(collections_router)
app.include_router(conversations_router)
app.include_router(notes_router)
