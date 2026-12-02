-- =========================================================================
-- LolosCAT — Supabase PostgreSQL Schema & Strict Admin Row-Level Security (RLS)
-- Project: https://cilkaplwocsyjhbotutc.supabase.co
-- Idempotent: aman dijalankan ulang di Supabase Dashboard -> SQL Editor.
-- =========================================================================

-- 0. PRIVATE ADMIN VERIFICATION FUNCTION
CREATE SCHEMA IF NOT EXISTS private;

CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'ryopraditya01@gmail.com'
    AND (
      coalesce((select auth.jwt()) -> 'app_metadata' ->> 'provider', '') = 'google'
      OR (coalesce((select auth.jwt()) -> 'app_metadata' -> 'providers', '[]'::jsonb) ? 'google')
    );
$$;

GRANT USAGE ON SCHEMA private TO anon, authenticated;
GRANT EXECUTE ON FUNCTION private.is_admin() TO anon, authenticated;

-- 1. QUESTION PACKAGES
CREATE TABLE IF NOT EXISTS public.question_packages (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL DEFAULT 'SKD',
    formation TEXT,
    description TEXT,
    total_questions INTEGER NOT NULL DEFAULT 0,
    time_limit_minutes INTEGER NOT NULL DEFAULT 100,
    passing_grade_twk INTEGER NOT NULL DEFAULT 65,
    passing_grade_tiu INTEGER NOT NULL DEFAULT 80,
    passing_grade_tkp INTEGER NOT NULL DEFAULT 166,
    is_public BOOLEAN NOT NULL DEFAULT true,
    is_featured BOOLEAN NOT NULL DEFAULT false,
    status VARCHAR(30) NOT NULL DEFAULT 'PUBLISHED',
    event_starts_at TIMESTAMPTZ,
    event_ends_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.question_packages
    ADD COLUMN IF NOT EXISTS formation TEXT,
    ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS status VARCHAR(30) NOT NULL DEFAULT 'PUBLISHED',
    ADD COLUMN IF NOT EXISTS event_starts_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS event_ends_at TIMESTAMPTZ;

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
    completed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    anticheat_verified BOOLEAN NOT NULL DEFAULT true,
    integrity_score INTEGER NOT NULL DEFAULT 100,
    tab_switch_count INTEGER NOT NULL DEFAULT 0,
    fullscreen_exit_count INTEGER NOT NULL DEFAULT 0,
    pause_count INTEGER NOT NULL DEFAULT 0
);

ALTER TABLE public.leaderboard_entries
    ADD COLUMN IF NOT EXISTS anticheat_verified BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS integrity_score INTEGER NOT NULL DEFAULT 100,
    ADD COLUMN IF NOT EXISTS tab_switch_count INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS fullscreen_exit_count INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS pause_count INTEGER NOT NULL DEFAULT 0;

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

-- 9. USER PROFILES (DIRECTORY & SUSPENSION)
CREATE TABLE IF NOT EXISTS public.user_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    full_name TEXT,
    auth_provider VARCHAR(30) NOT NULL DEFAULT 'email',
    role VARCHAR(20) NOT NULL DEFAULT 'PESERTA',
    selected_formation VARCHAR(80) DEFAULT 'statistisi_bps',
    is_suspended BOOLEAN NOT NULL DEFAULT false,
    suspended_reason TEXT,
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE OR REPLACE FUNCTION public.handle_sync_user_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_provider TEXT;
  v_is_google BOOLEAN;
  v_email TEXT;
  v_role TEXT;
  v_name TEXT;
BEGIN
  v_email := lower(coalesce(NEW.email, CASE WHEN coalesce(NEW.is_anonymous, false) THEN 'tamu@loloscat.local' ELSE '' END));
  v_provider := coalesce(NEW.raw_app_meta_data ->> 'provider', CASE WHEN coalesce(NEW.is_anonymous, false) THEN 'anonymous' ELSE 'email' END);
  v_is_google := v_provider = 'google' OR ((coalesce(NEW.raw_app_meta_data -> 'providers', '[]'::jsonb)) ? 'google');
  IF v_email = 'ryopraditya01@gmail.com' AND v_is_google THEN
    v_role := 'ADMIN';
  ELSE
    v_role := 'PESERTA';
  END IF;
  v_name := coalesce(
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'name',
    CASE WHEN coalesce(NEW.is_anonymous, false) THEN 'Tamu' ELSE split_part(v_email, '@', 1) END
  );

  INSERT INTO public.user_profiles (id, email, full_name, auth_provider, role, last_seen_at)
  VALUES (NEW.id, v_email, v_name, CASE WHEN v_is_google THEN 'google' ELSE v_provider END, v_role, timezone('utc'::text, now()))
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = coalesce(nullif(EXCLUDED.full_name, ''), public.user_profiles.full_name),
    auth_provider = EXCLUDED.auth_provider,
    role = EXCLUDED.role,
    last_seen_at = timezone('utc'::text, now());

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_sync_profile ON auth.users;
CREATE TRIGGER on_auth_user_sync_profile
    AFTER INSERT OR UPDATE ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_sync_user_profile();

-- 10. GLOBAL APP SETTINGS (PASSING GRADES, FEATURE FLAGS, MAINTENANCE, AI CONFIG)
CREATE TABLE IF NOT EXISTS public.app_settings (
    id TEXT PRIMARY KEY DEFAULT 'global',
    passing_grade_twk INTEGER NOT NULL DEFAULT 65,
    passing_grade_tiu INTEGER NOT NULL DEFAULT 80,
    passing_grade_tkp INTEGER NOT NULL DEFAULT 166,
    passing_grade_skb_pct INTEGER NOT NULL DEFAULT 65,
    default_skd_duration INTEGER NOT NULL DEFAULT 100,
    default_skb_duration INTEGER NOT NULL DEFAULT 90,
    maintenance_mode BOOLEAN NOT NULL DEFAULT false,
    maintenance_message TEXT NOT NULL DEFAULT 'Platform LolosCAT sedang menjalani pemeliharaan terjadwal. Silakan coba beberapa saat lagi.',
    feature_flags JSONB NOT NULL DEFAULT '{"guest_mode":true,"duel_arena":true,"ai_tutor":true,"public_leaderboard":true,"registration":true}'::jsonb,
    ai_global_config JSONB NOT NULL DEFAULT '{"defaultProvider":"gemini","defaultGeminiModel":"gemini-3.7-flash","defaultGroqModel":"qwen/qwen3.6-27b","systemPromptOverride":""}'::jsonb,
    active_season VARCHAR(60) NOT NULL DEFAULT 'Musim 2026-S1',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_by TEXT
);

INSERT INTO public.app_settings (id) VALUES ('global') ON CONFLICT (id) DO NOTHING;

-- 11. GLOBAL ANNOUNCEMENTS BANNER
CREATE TABLE IF NOT EXISTS public.announcements (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    title VARCHAR(180) NOT NULL,
    message TEXT NOT NULL,
    tone VARCHAR(20) NOT NULL DEFAULT 'info',
    cta_label VARCHAR(80),
    cta_url VARCHAR(255),
    is_active BOOLEAN NOT NULL DEFAULT true,
    starts_at TIMESTAMPTZ,
    ends_at TIMESTAMPTZ,
    created_by TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 12. DYNAMIC SKB FORMATIONS
CREATE TABLE IF NOT EXISTS public.skb_formations (
    id VARCHAR(80) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    agency VARCHAR(150) NOT NULL,
    exam_type VARCHAR(80) NOT NULL,
    description TEXT,
    default_duration_minutes INTEGER NOT NULL DEFAULT 90,
    clusters TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    is_default BOOLEAN NOT NULL DEFAULT false,
    is_active BOOLEAN NOT NULL DEFAULT true,
    sort_order INTEGER NOT NULL DEFAULT 10,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

INSERT INTO public.skb_formations (id, name, agency, exam_type, description, default_duration_minutes, clusters, is_default, is_active, sort_order)
VALUES
  ('statistisi_bps', 'Statistisi Ahli Pertama', 'Badan Pusat Statistik (BPS)', 'SKB_STATISTISI', 'Statistika dasar & probabilitas, desain survei & sampling, pengumpulan & pengolahan data, analisis inferensia, indikator makro BPS, serta UU No. 16 Tahun 1997 tentang Statistik.', 90, ARRAY['statistik_dasar','persiapan_statistik','pengumpulan_data','pengolahan_data','analisis_data','diseminasi_regulasi'], true, true, 1),
  ('pranata_komputer', 'Pranata Komputer Ahli Pertama', 'Instansi Pusat & Daerah', 'SKB_PRAKOM', 'Tata kelola TI, basis data, jaringan komputer, keamanan informasi, pengembangan sistem, dan SPBE.', 90, ARRAY['tata_kelola_ti','basis_data','jaringan_keamanan','pengembangan_sistem'], false, true, 2),
  ('analis_kebijakan', 'Analis Kebijakan Ahli Pertama', 'Kementerian & Lembaga', 'SKB_ANALIS_KEBIJAKAN', 'Formulasi, implementasi, evaluasi kebijakan publik, riset kebijakan, dan advokasi kebijakan berbasis bukti.', 90, ARRAY['formulasi_kebijakan','evaluasi_kebijakan','riset_publik'], false, true, 3),
  ('auditor', 'Auditor Ahli Pertama', 'APIP / Inspektorat / BPKP', 'SKB_AUDITOR', 'Standar Audit Intern Pemerintah Indonesia (SAIPI), SPIP, manajemen risiko, dan audit kepatuhan.', 90, ARRAY['audit_intern','spip_risiko','akuntabilitas_keuangan'], false, true, 4),
  ('skb_umum', 'SKB Umum / Custom Formasi', 'Lintas Instansi (Import JSON)', 'SKB_UMUM', 'Mode fleksibel untuk soal SKB hasil import JSON atau CSV dari formasi pilihan Anda.', 90, ARRAY['umum'], false, true, 5)
ON CONFLICT (id) DO NOTHING;

-- 13. QUESTION REPORTS INBOX
CREATE TABLE IF NOT EXISTS public.question_reports (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    question_id TEXT NOT NULL,
    package_id TEXT,
    question_preview TEXT,
    reporter_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    reporter_email TEXT,
    reporter_name TEXT,
    reason VARCHAR(50) NOT NULL DEFAULT 'KUNCI_SALAH',
    details TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
    admin_note TEXT,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 14. ADMIN AUDIT LOGS
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    admin_email TEXT NOT NULL,
    action VARCHAR(80) NOT NULL,
    target_type VARCHAR(60),
    target_id TEXT,
    summary TEXT NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 14B. PAUSED EXAM SESSIONS (PER-ACCOUNT RESUME)
CREATE TABLE IF NOT EXISTS public.exam_sessions (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    package_id TEXT,
    package_title VARCHAR(255),
    category VARCHAR(50) DEFAULT 'SKD',
    exam_mode VARCHAR(20) NOT NULL DEFAULT 'RANKED',
    session_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    answered_count INTEGER NOT NULL DEFAULT 0,
    total_questions INTEGER NOT NULL DEFAULT 0,
    time_left_seconds INTEGER NOT NULL DEFAULT 0,
    pause_count INTEGER NOT NULL DEFAULT 0,
    is_paused BOOLEAN NOT NULL DEFAULT true,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 15. INDEXES
CREATE INDEX IF NOT EXISTS idx_question_packages_user_id ON public.question_packages(user_id);
CREATE INDEX IF NOT EXISTS idx_question_packages_status ON public.question_packages(status, is_public);
CREATE INDEX IF NOT EXISTS idx_questions_package_id ON public.questions(package_id);
CREATE INDEX IF NOT EXISTS idx_questions_category ON public.questions(category);
CREATE INDEX IF NOT EXISTS idx_exam_results_user_completed ON public.exam_results(user_id, completed_at DESC);
CREATE INDEX IF NOT EXISTS idx_mistake_bank_user_resolved ON public.mistake_bank(user_id, is_resolved);
CREATE INDEX IF NOT EXISTS idx_flashcard_decks_user_id ON public.flashcard_decks(user_id);
CREATE INDEX IF NOT EXISTS idx_flashcards_deck_id ON public.flashcards(deck_id);
CREATE INDEX IF NOT EXISTS idx_flashcards_next_review ON public.flashcards(next_review_at);
CREATE INDEX IF NOT EXISTS idx_leaderboard_score_time ON public.leaderboard_entries(total_score DESC, time_spent_seconds ASC);
CREATE INDEX IF NOT EXISTS idx_duel_rooms_code ON public.duel_rooms(room_code);
CREATE INDEX IF NOT EXISTS idx_duel_rooms_status_updated ON public.duel_rooms(status, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_profiles_email ON public.user_profiles(email);
CREATE INDEX IF NOT EXISTS idx_announcements_active ON public.announcements(is_active, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_question_reports_status ON public.question_reports(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created ON public.admin_audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_exam_sessions_user_updated ON public.exam_sessions(user_id, updated_at DESC);

-- 16. DATA API GRANTS
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON
    public.question_packages,
    public.questions,
    public.leaderboard_entries,
    public.duel_rooms,
    public.app_settings,
    public.announcements,
    public.skb_formations
TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON
    public.question_packages,
    public.questions,
    public.exam_results,
    public.mistake_bank,
    public.flashcard_decks,
    public.flashcards,
    public.leaderboard_entries,
    public.duel_rooms,
    public.user_profiles,
    public.app_settings,
    public.announcements,
    public.skb_formations,
    public.question_reports,
    public.admin_audit_logs,
    public.exam_sessions
TO authenticated;

-- 17. ROW-LEVEL SECURITY (RLS)
ALTER TABLE public.question_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mistake_bank ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcard_decks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leaderboard_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.duel_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skb_formations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_sessions ENABLE ROW LEVEL SECURITY;

-- QUESTION PACKAGES POLICIES
DROP POLICY IF EXISTS "question_packages_select" ON public.question_packages;
CREATE POLICY "question_packages_select"
    ON public.question_packages FOR SELECT
    TO anon, authenticated
    USING ((is_public = true AND status = 'PUBLISHED') OR (select auth.uid()) = user_id OR (select private.is_admin()));

DROP POLICY IF EXISTS "question_packages_insert" ON public.question_packages;
CREATE POLICY "question_packages_insert"
    ON public.question_packages FOR INSERT
    TO authenticated
    WITH CHECK (
        (select private.is_admin())
        OR ((select auth.uid()) = user_id AND is_public = false)
    );

DROP POLICY IF EXISTS "question_packages_update" ON public.question_packages;
CREATE POLICY "question_packages_update"
    ON public.question_packages FOR UPDATE
    TO authenticated
    USING ((select private.is_admin()) OR (select auth.uid()) = user_id)
    WITH CHECK (
        (select private.is_admin())
        OR ((select auth.uid()) = user_id AND is_public = false)
    );

DROP POLICY IF EXISTS "question_packages_delete" ON public.question_packages;
CREATE POLICY "question_packages_delete"
    ON public.question_packages FOR DELETE
    TO authenticated
    USING ((select private.is_admin()) OR (select auth.uid()) = user_id);

-- QUESTIONS POLICIES
DROP POLICY IF EXISTS "questions_select" ON public.questions;
CREATE POLICY "questions_select"
    ON public.questions FOR SELECT
    TO anon, authenticated
    USING (
        (select private.is_admin())
        OR EXISTS (
            SELECT 1 FROM public.question_packages qp
            WHERE qp.id = questions.package_id
              AND ((qp.is_public = true AND qp.status = 'PUBLISHED') OR qp.user_id = (select auth.uid()))
        )
    );

DROP POLICY IF EXISTS "questions_insert" ON public.questions;
CREATE POLICY "questions_insert"
    ON public.questions FOR INSERT
    TO authenticated
    WITH CHECK (
        (select private.is_admin())
        OR EXISTS (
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
        (select private.is_admin())
        OR EXISTS (
            SELECT 1 FROM public.question_packages qp
            WHERE qp.id = questions.package_id
              AND qp.user_id = (select auth.uid())
        )
    )
    WITH CHECK (
        (select private.is_admin())
        OR EXISTS (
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
        (select private.is_admin())
        OR EXISTS (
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
    USING ((select private.is_admin()) OR (select auth.uid()) = user_id);

DROP POLICY IF EXISTS "exam_results_insert" ON public.exam_results;
CREATE POLICY "exam_results_insert"
    ON public.exam_results FOR INSERT
    TO authenticated
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "exam_results_update" ON public.exam_results;
CREATE POLICY "exam_results_update"
    ON public.exam_results FOR UPDATE
    TO authenticated
    USING ((select private.is_admin()) OR (select auth.uid()) = user_id)
    WITH CHECK ((select private.is_admin()) OR (select auth.uid()) = user_id);

DROP POLICY IF EXISTS "exam_results_delete" ON public.exam_results;
CREATE POLICY "exam_results_delete"
    ON public.exam_results FOR DELETE
    TO authenticated
    USING ((select private.is_admin()) OR (select auth.uid()) = user_id);

-- MISTAKE BANK POLICIES
DROP POLICY IF EXISTS "mistake_bank_select" ON public.mistake_bank;
CREATE POLICY "mistake_bank_select"
    ON public.mistake_bank FOR SELECT
    TO authenticated
    USING ((select private.is_admin()) OR (select auth.uid()) = user_id);

DROP POLICY IF EXISTS "mistake_bank_insert" ON public.mistake_bank;
CREATE POLICY "mistake_bank_insert"
    ON public.mistake_bank FOR INSERT
    TO authenticated
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "mistake_bank_update" ON public.mistake_bank;
CREATE POLICY "mistake_bank_update"
    ON public.mistake_bank FOR UPDATE
    TO authenticated
    USING ((select private.is_admin()) OR (select auth.uid()) = user_id)
    WITH CHECK ((select private.is_admin()) OR (select auth.uid()) = user_id);

DROP POLICY IF EXISTS "mistake_bank_delete" ON public.mistake_bank;
CREATE POLICY "mistake_bank_delete"
    ON public.mistake_bank FOR DELETE
    TO authenticated
    USING ((select private.is_admin()) OR (select auth.uid()) = user_id);

-- FLASHCARD DECKS POLICIES
DROP POLICY IF EXISTS "flashcard_decks_select" ON public.flashcard_decks;
CREATE POLICY "flashcard_decks_select"
    ON public.flashcard_decks FOR SELECT
    TO authenticated
    USING (is_public = true OR (select auth.uid()) = user_id OR (select private.is_admin()));

DROP POLICY IF EXISTS "flashcard_decks_insert" ON public.flashcard_decks;
CREATE POLICY "flashcard_decks_insert"
    ON public.flashcard_decks FOR INSERT
    TO authenticated
    WITH CHECK ((select private.is_admin()) OR ((select auth.uid()) = user_id AND is_public = false));

DROP POLICY IF EXISTS "flashcard_decks_update" ON public.flashcard_decks;
CREATE POLICY "flashcard_decks_update"
    ON public.flashcard_decks FOR UPDATE
    TO authenticated
    USING ((select private.is_admin()) OR (select auth.uid()) = user_id)
    WITH CHECK ((select private.is_admin()) OR ((select auth.uid()) = user_id AND is_public = false));

DROP POLICY IF EXISTS "flashcard_decks_delete" ON public.flashcard_decks;
CREATE POLICY "flashcard_decks_delete"
    ON public.flashcard_decks FOR DELETE
    TO authenticated
    USING ((select private.is_admin()) OR (select auth.uid()) = user_id);

-- FLASHCARDS POLICIES
DROP POLICY IF EXISTS "flashcards_select" ON public.flashcards;
CREATE POLICY "flashcards_select"
    ON public.flashcards FOR SELECT
    TO authenticated
    USING (
        (select private.is_admin())
        OR EXISTS (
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
        (select private.is_admin())
        OR EXISTS (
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
        (select private.is_admin())
        OR EXISTS (
            SELECT 1 FROM public.flashcard_decks fd
            WHERE fd.id = flashcards.deck_id
              AND fd.user_id = (select auth.uid())
        )
    )
    WITH CHECK (
        (select private.is_admin())
        OR EXISTS (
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
        (select private.is_admin())
        OR EXISTS (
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
    USING ((select private.is_admin()) OR (select auth.uid()) = user_id)
    WITH CHECK ((select private.is_admin()) OR (select auth.uid()) = user_id);

DROP POLICY IF EXISTS "leaderboard_delete" ON public.leaderboard_entries;
CREATE POLICY "leaderboard_delete"
    ON public.leaderboard_entries FOR DELETE
    TO authenticated
    USING ((select private.is_admin()) OR (select auth.uid()) = user_id);

-- DUEL ROOMS POLICIES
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
        (select private.is_admin())
        OR (host_player->>'id') = ((select auth.uid())::text)
        OR (guest_player IS NOT NULL AND (guest_player->>'id') = ((select auth.uid())::text))
        OR (status = 'WAITING' AND guest_player IS NULL)
    )
    WITH CHECK (
        (select private.is_admin())
        OR (host_player->>'id') = ((select auth.uid())::text)
        OR (guest_player IS NOT NULL AND (guest_player->>'id') = ((select auth.uid())::text))
    );

DROP POLICY IF EXISTS "duel_rooms_delete" ON public.duel_rooms;
CREATE POLICY "duel_rooms_delete"
    ON public.duel_rooms FOR DELETE
    TO authenticated
    USING ((select private.is_admin()) OR (host_player->>'id') = ((select auth.uid())::text));

-- USER PROFILES POLICIES
DROP POLICY IF EXISTS "user_profiles_select" ON public.user_profiles;
CREATE POLICY "user_profiles_select"
    ON public.user_profiles FOR SELECT
    TO authenticated
    USING ((select private.is_admin()) OR (select auth.uid()) = id);

DROP POLICY IF EXISTS "user_profiles_insert" ON public.user_profiles;
CREATE POLICY "user_profiles_insert"
    ON public.user_profiles FOR INSERT
    TO authenticated
    WITH CHECK (
        (select auth.uid()) = id
        AND is_suspended = false
        AND (role = 'PESERTA' OR (select private.is_admin()))
    );

DROP POLICY IF EXISTS "user_profiles_update" ON public.user_profiles;
CREATE POLICY "user_profiles_update"
    ON public.user_profiles FOR UPDATE
    TO authenticated
    USING ((select private.is_admin()) OR (select auth.uid()) = id)
    WITH CHECK (
        (select private.is_admin())
        OR (
            (select auth.uid()) = id
            AND is_suspended = false
            AND role = 'PESERTA'
        )
    );

DROP POLICY IF EXISTS "user_profiles_delete" ON public.user_profiles;
CREATE POLICY "user_profiles_delete"
    ON public.user_profiles FOR DELETE
    TO authenticated
    USING ((select private.is_admin()));

-- APP SETTINGS POLICIES
DROP POLICY IF EXISTS "app_settings_select" ON public.app_settings;
CREATE POLICY "app_settings_select"
    ON public.app_settings FOR SELECT
    TO anon, authenticated
    USING (true);

DROP POLICY IF EXISTS "app_settings_admin_write" ON public.app_settings;
CREATE POLICY "app_settings_admin_write"
    ON public.app_settings FOR ALL
    TO authenticated
    USING ((select private.is_admin()))
    WITH CHECK ((select private.is_admin()));

-- ANNOUNCEMENTS POLICIES
DROP POLICY IF EXISTS "announcements_select" ON public.announcements;
CREATE POLICY "announcements_select"
    ON public.announcements FOR SELECT
    TO anon, authenticated
    USING (is_active = true OR (select private.is_admin()));

DROP POLICY IF EXISTS "announcements_admin_write" ON public.announcements;
CREATE POLICY "announcements_admin_write"
    ON public.announcements FOR ALL
    TO authenticated
    USING ((select private.is_admin()))
    WITH CHECK ((select private.is_admin()));

-- SKB FORMATIONS POLICIES
DROP POLICY IF EXISTS "skb_formations_select" ON public.skb_formations;
CREATE POLICY "skb_formations_select"
    ON public.skb_formations FOR SELECT
    TO anon, authenticated
    USING (is_active = true OR (select private.is_admin()));

DROP POLICY IF EXISTS "skb_formations_admin_write" ON public.skb_formations;
CREATE POLICY "skb_formations_admin_write"
    ON public.skb_formations FOR ALL
    TO authenticated
    USING ((select private.is_admin()))
    WITH CHECK ((select private.is_admin()));

-- QUESTION REPORTS POLICIES
DROP POLICY IF EXISTS "question_reports_select" ON public.question_reports;
CREATE POLICY "question_reports_select"
    ON public.question_reports FOR SELECT
    TO authenticated
    USING ((select private.is_admin()) OR (select auth.uid()) = reporter_id);

DROP POLICY IF EXISTS "question_reports_insert" ON public.question_reports;
CREATE POLICY "question_reports_insert"
    ON public.question_reports FOR INSERT
    TO authenticated
    WITH CHECK ((select auth.uid()) = reporter_id);

DROP POLICY IF EXISTS "question_reports_admin_update" ON public.question_reports;
CREATE POLICY "question_reports_admin_update"
    ON public.question_reports FOR UPDATE
    TO authenticated
    USING ((select private.is_admin()))
    WITH CHECK ((select private.is_admin()));

DROP POLICY IF EXISTS "question_reports_admin_delete" ON public.question_reports;
CREATE POLICY "question_reports_admin_delete"
    ON public.question_reports FOR DELETE
    TO authenticated
    USING ((select private.is_admin()));

-- ADMIN AUDIT LOGS POLICIES
DROP POLICY IF EXISTS "admin_audit_logs_admin_only" ON public.admin_audit_logs;
CREATE POLICY "admin_audit_logs_admin_only"
    ON public.admin_audit_logs FOR ALL
    TO authenticated
    USING ((select private.is_admin()))
    WITH CHECK ((select private.is_admin()));

-- EXAM SESSIONS POLICIES (PER-ACCOUNT RESUME)
DROP POLICY IF EXISTS "exam_sessions_user_or_admin" ON public.exam_sessions;
CREATE POLICY "exam_sessions_user_or_admin"
    ON public.exam_sessions FOR ALL
    TO authenticated
    USING ((select private.is_admin()) OR (select auth.uid()) = user_id)
    WITH CHECK ((select private.is_admin()) OR (select auth.uid()) = user_id);

-- 18. STORAGE BUCKET ('exam-assets')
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
    USING (bucket_id = 'exam-assets' AND ((select auth.uid()) = owner OR (select private.is_admin())))
    WITH CHECK (bucket_id = 'exam-assets' AND ((select auth.uid()) = owner OR (select private.is_admin())));

DROP POLICY IF EXISTS "exam_assets_auth_delete" ON storage.objects;
CREATE POLICY "exam_assets_auth_delete"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (bucket_id = 'exam-assets' AND ((select auth.uid()) = owner OR (select private.is_admin())));
