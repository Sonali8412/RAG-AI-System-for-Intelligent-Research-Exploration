-- RAISE Phase 4: Enrich papers table with discovery metadata fields
-- Target: PostgreSQL / Supabase

ALTER TABLE papers
    ADD COLUMN IF NOT EXISTS citation_count INTEGER,
    ADD COLUMN IF NOT EXISTS venue VARCHAR(500),
    ADD COLUMN IF NOT EXISTS domain VARCHAR(255),
    ADD COLUMN IF NOT EXISTS publication_type VARCHAR(100),
    ADD COLUMN IF NOT EXISTS external_url TEXT;
