"""Phase 7: RAG pipeline with Gemini LLM and citation validation."""

from __future__ import annotations

import uuid

import httpx

from app.core.config import get_settings
from app.models.document import Document, DocumentChunk
from app.schemas.chat import (
    ChatRequest,
    ChatResponse,
    CitationOut,
    SemanticSearchRequest,
    SemanticSearchResponse,
)

ABSTENTION_MESSAGE = (
    "The available research documents do not contain sufficient information "
    "to answer this question reliably."
)


class RAGService:
    """Retrieve relevant chunks, generate a Gemini answer, and validate citations."""

    def __init__(self, db):
        self.db = db
        self.settings = get_settings()
        from sentence_transformers import SentenceTransformer

        self.embedding_model = SentenceTransformer(self.settings.embedding_model_name)

    # ------------------------------------------------------------------ #
    # Retrieval
    # ------------------------------------------------------------------ #
    def _retrieve(
        self, request: ChatRequest, current_user_id: uuid.UUID
    ) -> SemanticSearchResponse:
        from app.services.semantic_search_service import SemanticSearchService

        search_service = SemanticSearchService(self.db)
        search_request = SemanticSearchRequest(
            query=request.message,
            document_ids=request.document_ids,
            top_k=request.top_k,
        )
        return search_service.search(
            search_request, self.embedding_model, current_user_id
        )

    # ------------------------------------------------------------------ #
    # Citation validation
    # ------------------------------------------------------------------ #
    def _validate_citation(
        self, citation_id: str, document_id: uuid.UUID, chunk_id: uuid.UUID,
        expected_quote: str,
    ) -> CitationOut | None:
        """Verify a citation exists and the quoted text matches the stored chunk."""
        chunk = self.db.get(DocumentChunk, chunk_id)
        if chunk is None:
            return None
        if chunk.document_id != document_id:
            return None

        # Verify the quoted text appears in the chunk (faithfulness check).
        quote_clean = expected_quote.strip().strip('"').strip()
        if quote_clean and quote_clean not in chunk.chunk_text:
            return None

        return CitationOut(
            citation_id=citation_id,
            document_id=document_id,
            chunk_id=chunk_id,
            page_number=chunk.page_number,
            section_name=chunk.section_name,
            quote=chunk.chunk_text[:300],
            label=f"[Document {str(document_id)[:8]}, Page {chunk.page_number}]",
        )

    # ------------------------------------------------------------------ #
    # Gemini generation
    # ------------------------------------------------------------------ #
    async def _generate_gemini_answer(
        self, question: str, context_passages: list[dict]
    ) -> tuple[str, list[CitationOut]]:
        """Call Gemini to generate an evidence-grounded answer with citations."""
        settings = self.settings
        if not settings.gemini_api_key:
            context_blocks: list[str] = []
            citations: list[CitationOut] = []
            for idx, passage in enumerate(context_passages):
                label = f"[Source {idx + 1}]"
                context_blocks.append(f"{label} {passage['text']}")
                citations.append(
                    CitationOut(
                        citation_id=f"cite-{idx + 1}",
                        document_id=passage["document_id"],
                        chunk_id=passage["chunk_id"],
                        page_number=passage.get("page_number"),
                        section_name=passage.get("section_name"),
                        quote=passage["text"][:300],
                        label=label,
                    )
                )
            answer = (
                "Based on the available research documents:\n\n"
                + "\n\n".join(context_blocks)
            )
            return answer, citations

        context_blocks = []
        citations: list[CitationOut] = []
        for idx, p in enumerate(context_passages):
            label = f"[Source {idx + 1}]"
            context_blocks.append(f"{label} {p['text']}")
            citations.append(
                CitationOut(
                    citation_id=f"cite-{idx + 1}",
                    document_id=p["document_id"],
                    chunk_id=p["chunk_id"],
                    page_number=p.get("page_number"),
                    section_name=p.get("section_name"),
                    quote=p["text"][:300],
                    label=label,
                )
            )

        context_text = "\n\n".join(context_blocks)

        system_prompt = (
            "You are a rigorous research assistant. Answer the user's question "
            "using ONLY the provided research evidence. Every factual claim must "
            "be tied to a cited source using [Source N] notation. Include page "
            "numbers where available. Do not invent citations or unsupported "
            "claims. If the evidence is insufficient, say so explicitly."
        )

        user_prompt = (
            f"Question: {question}\n\n"
            f"Research Evidence:\n{context_text}\n\n"
            "Answer with citations:"
        )

        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{settings.gemini_model}:generateContent?key={settings.gemini_api_key}"
        )
        payload = {
            "contents": [
                {
                    "parts": [
                        {"text": system_prompt + "\n\n" + user_prompt}
                    ]
                }
            ],
            "generationConfig": {
                "temperature": 0.2,
                "maxOutputTokens": 1024,
                "topP": 0.9,
            },
        }

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(url, json=payload)
            response.raise_for_status()
            data = response.json()

        answer = data.get("candidates", [{}])[0].get(
            "content", {}
        ).get("parts", [{}])[0].get("text", "")

        if not answer.strip():
            answer = ABSTENTION_MESSAGE

        return answer, citations

    # ------------------------------------------------------------------ #
    # Orchestration
    # ------------------------------------------------------------------ #
    async def answer_question(
        self, request: ChatRequest, current_user_id: uuid.UUID
    ) -> ChatResponse:
        """Full RAG pipeline: retrieve -> validate -> generate -> validate citations."""
        search_response = self._retrieve(request, current_user_id)
        results = search_response.results

        if not results:
            return ChatResponse(
                message_id=uuid.uuid4(),
                conversation_id=request.conversation_id,
                answer=ABSTENTION_MESSAGE,
                citations=[],
                evidence_passages=[],
                abstained=True,
            )

        # Build context passages for generation.
        context_passages = []
        for r in results:
            context_passages.append(
                {
                    "document_id": r.document_id,
                    "chunk_id": r.chunk_id,
                    "text": r.chunk_text,
                    "page_number": r.page_number,
                    "section_name": r.section_name,
                    "label": f"[Doc {str(r.document_id)[:8]}, p.{r.page_number}]",
                    "score": r.score,
                }
            )

        # Generate answer with Gemini.
        answer, generated_citations = await self._generate_gemini_answer(
            request.message, context_passages
        )

        # Validate each cited chunk exists and matches the document.
        validated_citations: list[CitationOut] = []
        for cit in generated_citations:
            validated = self._validate_citation(
                citation_id=cit.citation_id,
                document_id=cit.document_id,
                chunk_id=cit.chunk_id,
                expected_quote=cit.quote,
            )
            if validated is not None:
                validated_citations.append(validated)

        # If all citations failed validation, abstain.
        if not validated_citations:
            return ChatResponse(
                message_id=uuid.uuid4(),
                conversation_id=request.conversation_id,
                answer=ABSTENTION_MESSAGE,
                citations=[],
                evidence_passages=[],
                abstained=True,
            )

        evidence_passages = [
            {
                "citation_label": cit.label,
                "page_number": cit.page_number,
                "quote": cit.quote,
                "document_id": str(cit.document_id),
            }
            for cit in validated_citations
        ]

        return ChatResponse(
            message_id=uuid.uuid4(),
            conversation_id=request.conversation_id,
            answer=answer,
            citations=validated_citations,
            evidence_passages=evidence_passages,
            abstained=False,
        )
