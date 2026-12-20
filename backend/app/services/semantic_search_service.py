"""Phase 6: Semantic search over indexed document chunks in ChromaDB."""

from __future__ import annotations

import uuid
from typing import Any

from app.core.config import get_settings
from app.models.document import Document, DocumentChunk
from app.schemas.chat import SemanticSearchRequest, SemanticSearchResponse, SemanticSearchResult


class SemanticSearchService:
    """Retrieves semantically relevant document chunks from ChromaDB."""

    def __init__(self, db):
        self.db = db
        self.settings = get_settings()
        import chromadb

        self.chroma_client = chromadb.PersistentClient(
            path=self.settings.chroma_persist_directory
        )
        self.collection = self.chroma_client.get_or_create_collection(
            name=self.settings.chroma_collection_name
        )

    def search(
        self,
        request: SemanticSearchRequest,
        embedding_model,
        current_user_id: uuid.UUID,
    ) -> SemanticSearchResponse:
        """Convert the query to an embedding and perform user-scoped vector retrieval."""
        query_embedding = embedding_model.encode(
            [request.query], convert_to_numpy=True
        ).tolist()

        user_filter: dict[str, Any] = {"user_id": {"$eq": str(current_user_id)}}
        if request.document_ids:
            where_filter: dict[str, Any] = {
                "$and": [
                    user_filter,
                    {"document_id": {"$in": [str(d) for d in request.document_ids]}},
                ]
            }
        else:
            where_filter = user_filter

        results = self.collection.query(
            query_embeddings=query_embedding,
            n_results=request.top_k,
            where=where_filter,
            include=["documents", "metadatas", "distances"],
        )

        search_results: list[SemanticSearchResult] = []
        ids = results.get("ids", [[]])[0]
        documents = results.get("documents", [[]])[0]
        metadatas = results.get("metadatas", [[]])[0]
        distances = results.get("distances", [[]])[0]

        for idx, vector_id in enumerate(ids):
            metadata = metadatas[idx] if idx < len(metadatas) else {}
            distance = distances[idx] if idx < len(distances) else 1.0
            score = max(0.0, 1.0 - distance)

            doc_id = metadata.get("document_id")
            chunk_id = metadata.get("chunk_id") or vector_id
            if not doc_id:
                continue

            try:
                document_uuid = uuid.UUID(str(doc_id))
                chunk_uuid = uuid.UUID(str(chunk_id))
            except (TypeError, ValueError):
                continue

            document = self.db.get(Document, document_uuid)
            chunk = self.db.get(DocumentChunk, chunk_uuid)
            if document is None or document.user_id != current_user_id:
                continue
            if chunk is None or chunk.document_id != document_uuid:
                continue

            retrieved_text = documents[idx] if idx < len(documents) else ""
            search_results.append(
                SemanticSearchResult(
                    chunk_id=chunk_uuid,
                    document_id=document_uuid,
                    page_number=chunk.page_number or metadata.get("page_number"),
                    section_name=chunk.section_name or metadata.get("section_name") or None,
                    chunk_text=chunk.chunk_text or retrieved_text,
                    score=round(score, 4),
                )
            )

        return SemanticSearchResponse(query=request.query, results=search_results)

    def get_chunk_by_id(self, chunk_id: uuid.UUID) -> DocumentChunk | None:
        """Fetch a stored chunk by its chunk_id for citation validation."""
        return self.db.get(DocumentChunk, chunk_id)
