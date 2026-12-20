-- RAISE Phase 10: Personal Research Notes & RLS Policy
-- Target: PostgreSQL / Supabase

CREATE TABLE IF NOT EXISTS notes (
    note_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users (user_id) ON DELETE CASCADE,
    paper_id UUID REFERENCES papers (paper_id) ON DELETE SET NULL,
    title VARCHAR(500) NOT NULL DEFAULT 'Untitled Research Note',
    content TEXT NOT NULL DEFAULT '',
    tag VARCHAR(100) NOT NULL DEFAULT 'Draft',
    linked_paper_label VARCHAR(255) NOT NULL DEFAULT 'Unlinked Draft',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notes_user_id ON notes (user_id);

ALTER TABLE notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY notes_owner_all ON notes
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
