-- RAISE Initial Database Schema (PRD v1.0 - Section 8.1)
-- Target: PostgreSQL / Supabase

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Users
CREATE TABLE IF NOT EXISTS users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(320) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Papers
CREATE TABLE IF NOT EXISTS papers (
    paper_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    abstract TEXT,
    authors JSONB NOT NULL DEFAULT '[]'::jsonb,
    publication_year INTEGER,
    doi VARCHAR(255) UNIQUE,
    source VARCHAR(100) NOT NULL,
    pdf_url TEXT,
    access_status VARCHAR(50) NOT NULL DEFAULT 'unknown'
);

CREATE INDEX IF NOT EXISTS idx_papers_publication_year ON papers (publication_year);
CREATE INDEX IF NOT EXISTS idx_papers_source ON papers (source);

-- 3. Documents
CREATE TABLE IF NOT EXISTS documents (
    document_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    paper_id UUID REFERENCES papers (paper_id) ON DELETE SET NULL,
    user_id UUID NOT NULL REFERENCES users (user_id) ON DELETE CASCADE,
    file_path TEXT NOT NULL,
    processing_status VARCHAR(50) NOT NULL DEFAULT 'pending',
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_documents_user_id ON documents (user_id);
CREATE INDEX IF NOT EXISTS idx_documents_paper_id ON documents (paper_id);

-- 4. Document_Chunks
CREATE TABLE IF NOT EXISTS document_chunks (
    chunk_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES documents (document_id) ON DELETE CASCADE,
    chunk_text TEXT NOT NULL,
    page_number INTEGER,
    section_name VARCHAR(255),
    embedding_reference VARCHAR(255)
);

CREATE INDEX IF NOT EXISTS idx_document_chunks_document_id ON document_chunks (document_id);

-- 5. Collections
CREATE TABLE IF NOT EXISTS collections (
    collection_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users (user_id) ON DELETE CASCADE,
    collection_name VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_collections_user_id ON collections (user_id);

-- 6. Collection_Papers
CREATE TABLE IF NOT EXISTS collection_papers (
    collection_id UUID NOT NULL REFERENCES collections (collection_id) ON DELETE CASCADE,
    paper_id UUID NOT NULL REFERENCES papers (paper_id) ON DELETE CASCADE,
    PRIMARY KEY (collection_id, paper_id)
);

-- 7. Conversations
CREATE TABLE IF NOT EXISTS conversations (
    conversation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users (user_id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL DEFAULT 'New Research Conversation',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON conversations (user_id);

-- 8. Messages
CREATE TABLE IF NOT EXISTS messages (
    message_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES conversations (conversation_id) ON DELETE CASCADE,
    role VARCHAR(32) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
    message_content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages (conversation_id);

-- 9. Citations
CREATE TABLE IF NOT EXISTS citations (
    citation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id UUID NOT NULL REFERENCES messages (message_id) ON DELETE CASCADE,
    document_id UUID NOT NULL REFERENCES documents (document_id) ON DELETE CASCADE,
    chunk_id UUID NOT NULL REFERENCES document_chunks (chunk_id) ON DELETE CASCADE,
    page_number INTEGER,
    supporting_text TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_citations_message_id ON citations (message_id);
CREATE INDEX IF NOT EXISTS idx_citations_chunk_id ON citations (chunk_id);
