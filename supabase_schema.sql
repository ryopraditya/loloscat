-- =========================================================================
-- LolosCAT — Supabase PostgreSQL Schema & Row-Level Security (RLS)
-- Project: https://cilkaplwocsyjhbotutc.supabase.co
-- Jalankan sekali di Supabase Dashboard -> SQL Editor.
-- =========================================================================

-- 1. QUESTION PACKAGES
CREATE TABLE IF NOT EXISTS public.question_packages (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL DEFAULT 'SKD',
    description TEXT,
    total_questions INTEGER NOT NULL DEFAULT 0,
    time_limit_minutes INTEGER NOT NULL DEFAULT 100,
    passing_grade_twk INTEGER NOT NULL DEFAULT 65,
    passing_grade_tiu INTEGER NOT NULL DEFAULT 80,
    passing_grade_tkp INTEGER NOT NULL DEFAULT 166,
    is_public BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. QUESTIONS
CREATE TABLE IF NOT EXISTS public.questions (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    package_id TEXT NOT NULL REFERENCES public.question_packages(id) ON DELETE CASCADE,
    question_number INTEGER,
    category VARCHAR(50) NOT NULL DEFAULT 'TWK',
    subtopic VARCHAR(150),
    text TEXT NOT NULL,
    image_url TEXT,
    options JSONB NOT NULL DEFAULT '[]'::jsonb,
    correct_answer VARCHAR(10) NOT NULL,
    discussion_text TEXT,
    discussion_image_url TEXT,
    tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. EXAM RESULTS
CREATE TABLE IF NOT EXISTS public.exam_results (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    package_id TEXT,
    package_title VARCHAR(255),
    category VARCHAR(50) DEFAULT 'SKD',
    total_score INTEGER NOT NULL DEFAULT 0,
    score_twk INTEGER NOT NULL DEFAULT 0,
    score_tiu INTEGER NOT NULL DEFAULT 0,
    score_tkp INTEGER NOT NULL DEFAULT 0,
    is_passed BOOLEAN NOT NULL DEFAULT false,
    breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
    user_answers JSONB NOT NULL DEFAULT '{}'::jsonb,
    uncertain_answers JSONB NOT NULL DEFAULT '{}'::jsonb,
    time_spent_seconds INTEGER NOT NULL DEFAULT 0,
    total_questions INTEGER NOT NULL DEFAULT 110,
    correct_count INTEGER NOT NULL DEFAULT 0,
    wrong_count INTEGER NOT NULL DEFAULT 0,
    completed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. MISTAKE BANK
CREATE TABLE IF NOT EXISTS public.mistake_bank (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    question_id TEXT NOT NULL,
    wrong_count INTEGER NOT NULL DEFAULT 1,
    last_user_answer VARCHAR(10),
    is_resolved BOOLEAN NOT NULL DEFAULT false,
    mistake_reason VARCHAR(50),
    last_attempt_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    resolved_at TIMESTAMPTZ,
    notes TEXT,
    question JSONB,
    CONSTRAINT unique_user_question_mistake UNIQUE (user_id, question_id)
);

-- 5. FLASHCARD DECKS
CREATE TABLE IF NOT EXISTS public.flashcard_decks (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(100),
    description TEXT,
    regulation_ref VARCHAR(150),
    total_cards INTEGER NOT NULL DEFAULT 0,
    mastery_percentage NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    is_public BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. FLASHCARDS
CREATE TABLE IF NOT EXISTS public.flashcards (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    deck_id TEXT NOT NULL REFERENCES public.flashcard_decks(id) ON DELETE CASCADE,
    front_text TEXT NOT NULL,
    back_text TEXT NOT NULL,
    explanation TEXT,
    category VARCHAR(100),
    mastery_level INTEGER NOT NULL DEFAULT 0,
    interval_days INTEGER NOT NULL DEFAULT 1,
    ease_factor NUMERIC(4,2) NOT NULL DEFAULT 2.50,
    repetitions INTEGER NOT NULL DEFAULT 0,
    last_reviewed_at TIMESTAMPTZ,
    next_review_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 7. LEADERBOARD ENTRIES
CREATE TABLE IF NOT EXISTS public.leaderboard_entries (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    user_name VARCHAR(120) NOT NULL,
    user_avatar VARCHAR(16),
    user_role VARCHAR(20) NOT NULL DEFAULT 'PESERTA',
    package_id TEXT,
    package_title VARCHAR(255),
    category VARCHAR(50) DEFAULT 'SKD',
    score_twk INTEGER NOT NULL DEFAULT 0,
    score_tiu INTEGER NOT NULL DEFAULT 0,
    score_tkp INTEGER NOT NULL DEFAULT 0,
    total_score INTEGER NOT NULL DEFAULT 0,
    is_passed BOOLEAN NOT NULL DEFAULT false,
    time_spent_seconds INTEGER NOT NULL DEFAULT 0,
    completed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. DUEL MULTIPLAYER ROOMS
CREATE TABLE IF NOT EXISTS public.duel_rooms (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    room_code VARCHAR(20) NOT NULL UNIQUE,
    category VARCHAR(50) NOT NULL DEFAULT 'MIX',
    package_title VARCHAR(255) DEFAULT 'Acak Campuran',
    question_count INTEGER NOT NULL DEFAULT 5,
    time_per_round INTEGER NOT NULL DEFAULT 18,
    status VARCHAR(50) NOT NULL DEFAULT 'WAITING',
    host_player JSONB NOT NULL DEFAULT '{}'::jsonb,
    guest_player JSONB,
    match_payload JSONB,
    events JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 9. INDEXES
CREATE INDEX IF NOT EXISTS idx_question_packages_user_id ON public.question_packages(user_id);
CREATE INDEX IF NOT EXISTS idx_questions_package_id ON public.questions(package_id);
CREATE INDEX IF NOT EXISTS idx_questions_category ON public.questions(category);
CREATE INDEX IF NOT EXISTS idx_exam_results_user_completed ON public.exam_results(user_id, completed_at DESC);
CREATE INDEX IF NOT EXISTS idx_mistake_bank_user_resolved ON public.mistake_bank(user_id, is_resolved);
CREATE INDEX IF NOT EXISTS idx_flashcard_decks_user_id ON public.flashcard_decks(user_id);
CREATE INDEX IF NOT EXISTS idx_flashcards_deck_id ON public.flashcards(deck_id);
CREATE INDEX IF NOT EXISTS idx_flashcards_next_review ON public.flashcards(next_review_at);
CREATE INDEX IF NOT EXISTS idx_leaderboard_score_time ON public.leaderboard_entries(total_score DESC, time_spent_seconds ASC);
CREATE INDEX IF NOT EXISTS idx_duel_rooms_code ON public.duel_rooms(room_code);

-- 10. DATA API GRANTS
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.question_packages, public.questions, public.leaderboard_entries, public.duel_rooms TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON
    public.question_packages,
    public.questions,
    public.exam_results,
    public.mistake_bank,
    public.flashcard_decks,
    public.flashcards,
    public.leaderboard_entries,
    public.duel_rooms
TO authenticated;

-- 11. ROW-LEVEL SECURITY (RLS)
ALTER TABLE public.question_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mistake_bank ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcard_decks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leaderboard_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.duel_rooms ENABLE ROW LEVEL SECURITY;

-- QUESTION PACKAGES POLICIES
DROP POLICY IF EXISTS "question_packages_select" ON public.question_packages;
CREATE POLICY "question_packages_select"
    ON public.question_packages FOR SELECT
    TO anon, authenticated
    USING (is_public = true OR (select auth.uid()) = user_id);

DROP POLICY IF EXISTS "question_packages_insert" ON public.question_packages;
CREATE POLICY "question_packages_insert"
    ON public.question_packages FOR INSERT
    TO authenticated
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "question_packages_update" ON public.question_packages;
CREATE POLICY "question_packages_update"
    ON public.question_packages FOR UPDATE
    TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "question_packages_delete" ON public.question_packages;
CREATE POLICY "question_packages_delete"
    ON public.question_packages FOR DELETE
    TO authenticated
    USING ((select auth.uid()) = user_id);

-- QUESTIONS POLICIES
DROP POLICY IF EXISTS "questions_select" ON public.questions;
CREATE POLICY "questions_select"
    ON public.questions FOR SELECT
    TO anon, authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.question_packages qp
            WHERE qp.id = questions.package_id
              AND (qp.is_public = true OR qp.user_id = (select auth.uid()))
        )
    );

DROP POLICY IF EXISTS "questions_insert" ON public.questions;
CREATE POLICY "questions_insert"
    ON public.questions FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.question_packages qp
            WHERE qp.id = questions.package_id
              AND qp.user_id = (select auth.uid())
        )
    );

DROP POLICY IF EXISTS "questions_update" ON public.questions;
CREATE POLICY "questions_update"
    ON public.questions FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.question_packages qp
            WHERE qp.id = questions.package_id
              AND qp.user_id = (select auth.uid())
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.question_packages qp
            WHERE qp.id = questions.package_id
              AND qp.user_id = (select auth.uid())
        )
    );

DROP POLICY IF EXISTS "questions_delete" ON public.questions;
CREATE POLICY "questions_delete"
    ON public.questions FOR DELETE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.question_packages qp
            WHERE qp.id = questions.package_id
              AND qp.user_id = (select auth.uid())
        )
    );

-- EXAM RESULTS POLICIES
DROP POLICY IF EXISTS "exam_results_select" ON public.exam_results;
CREATE POLICY "exam_results_select"
    ON public.exam_results FOR SELECT
    TO authenticated
    USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "exam_results_insert" ON public.exam_results;
CREATE POLICY "exam_results_insert"
    ON public.exam_results FOR INSERT
    TO authenticated
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "exam_results_update" ON public.exam_results;
CREATE POLICY "exam_results_update"
    ON public.exam_results FOR UPDATE
    TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "exam_results_delete" ON public.exam_results;
CREATE POLICY "exam_results_delete"
    ON public.exam_results FOR DELETE
    TO authenticated
    USING ((select auth.uid()) = user_id);

-- MISTAKE BANK POLICIES
DROP POLICY IF EXISTS "mistake_bank_select" ON public.mistake_bank;
CREATE POLICY "mistake_bank_select"
    ON public.mistake_bank FOR SELECT
    TO authenticated
    USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "mistake_bank_insert" ON public.mistake_bank;
CREATE POLICY "mistake_bank_insert"
    ON public.mistake_bank FOR INSERT
    TO authenticated
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "mistake_bank_update" ON public.mistake_bank;
CREATE POLICY "mistake_bank_update"
    ON public.mistake_bank FOR UPDATE
    TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "mistake_bank_delete" ON public.mistake_bank;
CREATE POLICY "mistake_bank_delete"
    ON public.mistake_bank FOR DELETE
    TO authenticated
    USING ((select auth.uid()) = user_id);

-- FLASHCARD DECKS POLICIES
DROP POLICY IF EXISTS "flashcard_decks_select" ON public.flashcard_decks;
CREATE POLICY "flashcard_decks_select"
    ON public.flashcard_decks FOR SELECT
    TO authenticated
    USING (is_public = true OR (select auth.uid()) = user_id);

DROP POLICY IF EXISTS "flashcard_decks_insert" ON public.flashcard_decks;
CREATE POLICY "flashcard_decks_insert"
    ON public.flashcard_decks FOR INSERT
    TO authenticated
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "flashcard_decks_update" ON public.flashcard_decks;
CREATE POLICY "flashcard_decks_update"
    ON public.flashcard_decks FOR UPDATE
    TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "flashcard_decks_delete" ON public.flashcard_decks;
CREATE POLICY "flashcard_decks_delete"
    ON public.flashcard_decks FOR DELETE
    TO authenticated
    USING ((select auth.uid()) = user_id);

-- FLASHCARDS POLICIES
DROP POLICY IF EXISTS "flashcards_select" ON public.flashcards;
CREATE POLICY "flashcards_select"
    ON public.flashcards FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.flashcard_decks fd
            WHERE fd.id = flashcards.deck_id
              AND (fd.is_public = true OR fd.user_id = (select auth.uid()))
        )
    );

DROP POLICY IF EXISTS "flashcards_insert" ON public.flashcards;
CREATE POLICY "flashcards_insert"
    ON public.flashcards FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.flashcard_decks fd
            WHERE fd.id = flashcards.deck_id
              AND fd.user_id = (select auth.uid())
        )
    );

DROP POLICY IF EXISTS "flashcards_update" ON public.flashcards;
CREATE POLICY "flashcards_update"
    ON public.flashcards FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.flashcard_decks fd
            WHERE fd.id = flashcards.deck_id
              AND fd.user_id = (select auth.uid())
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.flashcard_decks fd
            WHERE fd.id = flashcards.deck_id
              AND fd.user_id = (select auth.uid())
        )
    );

DROP POLICY IF EXISTS "flashcards_delete" ON public.flashcards;
CREATE POLICY "flashcards_delete"
    ON public.flashcards FOR DELETE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.flashcard_decks fd
            WHERE fd.id = flashcards.deck_id
              AND fd.user_id = (select auth.uid())
        )
    );

-- LEADERBOARD ENTRIES POLICIES
DROP POLICY IF EXISTS "leaderboard_select" ON public.leaderboard_entries;
CREATE POLICY "leaderboard_select"
    ON public.leaderboard_entries FOR SELECT
    TO anon, authenticated
    USING (true);

DROP POLICY IF EXISTS "leaderboard_insert" ON public.leaderboard_entries;
CREATE POLICY "leaderboard_insert"
    ON public.leaderboard_entries FOR INSERT
    TO authenticated
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "leaderboard_update" ON public.leaderboard_entries;
CREATE POLICY "leaderboard_update"
    ON public.leaderboard_entries FOR UPDATE
    TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "leaderboard_delete" ON public.leaderboard_entries;
CREATE POLICY "leaderboard_delete"
    ON public.leaderboard_entries FOR DELETE
    TO authenticated
    USING ((select auth.uid()) = user_id);

-- DUEL ROOMS POLICIES (Authenticated participants)
DROP POLICY IF EXISTS "duel_rooms_select" ON public.duel_rooms;
CREATE POLICY "duel_rooms_select"
    ON public.duel_rooms FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "duel_rooms_insert" ON public.duel_rooms;
CREATE POLICY "duel_rooms_insert"
    ON public.duel_rooms FOR INSERT
    TO authenticated
    WITH CHECK ((host_player->>'id') = ((select auth.uid())::text));

DROP POLICY IF EXISTS "duel_rooms_update" ON public.duel_rooms;
CREATE POLICY "duel_rooms_update"
    ON public.duel_rooms FOR UPDATE
    TO authenticated
    USING (
        (host_player->>'id') = ((select auth.uid())::text)
        OR (guest_player IS NOT NULL AND (guest_player->>'id') = ((select auth.uid())::text))
        OR (status = 'WAITING' AND guest_player IS NULL)
    )
    WITH CHECK (
        (host_player->>'id') = ((select auth.uid())::text)
        OR (guest_player IS NOT NULL AND (guest_player->>'id') = ((select auth.uid())::text))
    );

DROP POLICY IF EXISTS "duel_rooms_delete" ON public.duel_rooms;
CREATE POLICY "duel_rooms_delete"
    ON public.duel_rooms FOR DELETE
    TO authenticated
    USING ((host_player->>'id') = ((select auth.uid())::text));

-- 12. STORAGE BUCKET ('exam-assets')
INSERT INTO storage.buckets (id, name, public)
VALUES ('exam-assets', 'exam-assets', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "exam_assets_public_select" ON storage.objects;
CREATE POLICY "exam_assets_public_select"
    ON storage.objects FOR SELECT
    TO anon, authenticated
    USING (bucket_id = 'exam-assets');

DROP POLICY IF EXISTS "exam_assets_auth_insert" ON storage.objects;
CREATE POLICY "exam_assets_auth_insert"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (bucket_id = 'exam-assets');

DROP POLICY IF EXISTS "exam_assets_auth_update" ON storage.objects;
CREATE POLICY "exam_assets_auth_update"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (bucket_id = 'exam-assets' AND (select auth.uid()) = owner)
    WITH CHECK (bucket_id = 'exam-assets' AND (select auth.uid()) = owner);

DROP POLICY IF EXISTS "exam_assets_auth_delete" ON storage.objects;
CREATE POLICY "exam_assets_auth_delete"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (bucket_id = 'exam-assets' AND (select auth.uid()) = owner);
