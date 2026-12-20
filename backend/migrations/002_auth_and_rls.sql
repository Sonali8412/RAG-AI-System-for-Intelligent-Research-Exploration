-- RAISE Phase 3: Authentication Fields, Supabase User Sync & Row-Level Security (RLS)
-- Target: PostgreSQL / Supabase

-- 1. Extend users table for role metadata and optional local credential hash
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS role VARCHAR(100) NOT NULL DEFAULT 'Research Scholar',
    ADD COLUMN IF NOT EXISTS password_hash VARCHAR(512);

-- 2. Sync Supabase Auth signups (auth.users -> public.users)
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.users (user_id, name, email, role)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data ->> 'name', split_part(NEW.email, '@', 1)),
        LOWER(NEW.email),
        COALESCE(NEW.raw_user_meta_data ->> 'role', 'Research Scholar')
    )
    ON CONFLICT (user_id) DO NOTHING;
    RETURN NEW;
END;
$$;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = 'auth') THEN
        DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
        CREATE TRIGGER on_auth_user_created
            AFTER INSERT ON auth.users
            FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();
    END IF;
END;
$$;

-- 3. Enable Row-Level Security across all user-scoped tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE papers ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE collection_papers ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE citations ENABLE ROW LEVEL SECURITY;

-- Users: users can read and update only their own profile
CREATE POLICY users_select_own ON users
    FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY users_update_own ON users
    FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Papers: authenticated researchers can read and insert shared publication metadata
CREATE POLICY papers_read_authenticated ON papers
    FOR SELECT TO authenticated USING (true);
CREATE POLICY papers_insert_authenticated ON papers
    FOR INSERT TO authenticated WITH CHECK (true);

-- Documents: strict owner isolation
CREATE POLICY documents_owner_all ON documents
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Document_Chunks: isolated via owning document
CREATE POLICY document_chunks_owner_all ON document_chunks
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM documents d
            WHERE d.document_id = document_chunks.document_id
              AND d.user_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM documents d
            WHERE d.document_id = document_chunks.document_id
              AND d.user_id = auth.uid()
        )
    );

-- Collections: strict owner isolation
CREATE POLICY collections_owner_all ON collections
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Collection_Papers: isolated via owning collection
CREATE POLICY collection_papers_owner_all ON collection_papers
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM collections c
            WHERE c.collection_id = collection_papers.collection_id
              AND c.user_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM collections c
            WHERE c.collection_id = collection_papers.collection_id
              AND c.user_id = auth.uid()
        )
    );

-- Conversations: strict owner isolation
CREATE POLICY conversations_owner_all ON conversations
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Messages: isolated via owning conversation
CREATE POLICY messages_owner_all ON messages
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM conversations conv
            WHERE conv.conversation_id = messages.conversation_id
              AND conv.user_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM conversations conv
            WHERE conv.conversation_id = messages.conversation_id
              AND conv.user_id = auth.uid()
        )
    );

-- Citations: isolated via owning message -> conversation
CREATE POLICY citations_owner_all ON citations
    FOR ALL USING (
        EXISTS (
            SELECT 1
            FROM messages m
            JOIN conversations conv ON conv.conversation_id = m.conversation_id
            WHERE m.message_id = citations.message_id
              AND conv.user_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1
            FROM messages m
            JOIN conversations conv ON conv.conversation_id = m.conversation_id
            WHERE m.message_id = citations.message_id
              AND conv.user_id = auth.uid()
        )
    );
