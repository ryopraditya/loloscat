-- =========================================================================
-- LolosCAT - PostgreSQL Database Schema for Insforge
-- Sesuai spesifikasi prd_lolosCAT.md (Arsiparis Ahli Pertama CPNS Prep)
-- =========================================================================

-- 1. Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. QUESTION PACKAGES TABLE
-- Menyimpan metadata paket soal latihan dan simulasi (SKD, SKB, dll.)
CREATE TABLE IF NOT EXISTS public.question_packages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL DEFAULT 'SKD', -- 'SKD', 'SKB_ARSIPARIS', 'DRILL'
    description TEXT,
    total_questions INTEGER DEFAULT 0,
    time_limit_minutes INTEGER DEFAULT 110,
    passing_grade_twk INTEGER DEFAULT 65,
    passing_grade_tiu INTEGER DEFAULT 80,
    passing_grade_tkp INTEGER DEFAULT 166,
    is_public BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. QUESTIONS TABLE
-- Menyimpan butir soal, opsi (JSONB), kunci, dan pembahasan bergambar
CREATE TABLE IF NOT EXISTS public.questions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    package_id UUID REFERENCES public.question_packages(id) ON DELETE CASCADE,
    question_number INTEGER,
    category VARCHAR(50) NOT NULL DEFAULT 'TWK', -- 'TWK', 'TIU', 'TKP', 'SKB'
    subtopic VARCHAR(100), -- 'UUD 1945', 'Integritas', 'Deret Angka', 'Arsip Dinamis', dll.
    text TEXT NOT NULL,
    image_url TEXT,
    options JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of { key: 'A', text: '...', score: 5/0 }
    correct_answer VARCHAR(10) NOT NULL, -- 'A', 'B', 'C', 'D', 'E' (or high score key for TKP)
    discussion_text TEXT,
    discussion_image_url TEXT,
    tags TEXT[] DEFAULT ARRAY[]::TEXT[],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. EXAM RESULTS TABLE
-- Menyimpan riwayat pengerjaan simulasi CAT dan rincian skor
CREATE TABLE IF NOT EXISTS public.exam_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    package_id UUID REFERENCES public.question_packages(id) ON DELETE SET NULL,
    package_title VARCHAR(255),
    category VARCHAR(50) DEFAULT 'SKD',
    total_score INTEGER NOT NULL,
    score_twk INTEGER DEFAULT 0,
    score_tiu INTEGER DEFAULT 0,
    score_tkp INTEGER DEFAULT 0,
    is_passed BOOLEAN DEFAULT false,
    breakdown JSONB NOT NULL DEFAULT '{}'::jsonb, -- Detail per nomor & subtopik
    user_answers JSONB NOT NULL DEFAULT '{}'::jsonb, -- Map { [question_id]: answer_key }
    time_spent_seconds INTEGER NOT NULL DEFAULT 0,
    total_questions INTEGER NOT NULL DEFAULT 110,
    correct_count INTEGER NOT NULL DEFAULT 0,
    wrong_count INTEGER NOT NULL DEFAULT 0,
    completed_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. MISTAKE BANK TABLE
-- Mengelompokkan soal salah secara otomatis untuk drilling remedial
CREATE TABLE IF NOT EXISTS public.mistake_bank (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    question_id UUID REFERENCES public.questions(id) ON DELETE CASCADE,
    wrong_count INTEGER NOT NULL DEFAULT 1,
    last_user_answer VARCHAR(10),
    is_resolved BOOLEAN NOT NULL DEFAULT false,
    last_attempt_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    resolved_at TIMESTAMP WITH TIME ZONE,
    notes TEXT,
    CONSTRAINT unique_user_question_mistake UNIQUE (user_id, question_id)
);

-- 6. FLASHCARD DECKS TABLE (SKB Arsiparis & Regulasi Kearsipan)
CREATE TABLE IF NOT EXISTS public.flashcard_decks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    regulation_ref VARCHAR(150), -- e.g., 'UU No. 43/2009', 'Perka ANRI No. 6/2019'
    total_cards INTEGER DEFAULT 0,
    mastery_percentage NUMERIC(5,2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 7. FLASHCARDS TABLE
-- Kartu hafalan berbasis Spaced Repetition (SM-2 / Interval)
CREATE TABLE IF NOT EXISTS public.flashcards (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    deck_id UUID REFERENCES public.flashcard_decks(id) ON DELETE CASCADE,
    front_text TEXT NOT NULL,
    back_text TEXT NOT NULL,
    explanation TEXT,
    category VARCHAR(100) DEFAULT 'Regulasi ANRI',
    mastery_level INTEGER NOT NULL DEFAULT 0, -- 0 to 5
    interval_days INTEGER NOT NULL DEFAULT 1,
    ease_factor NUMERIC(4,2) NOT NULL DEFAULT 2.50,
    repetitions INTEGER NOT NULL DEFAULT 0,
    last_reviewed_at TIMESTAMP WITH TIME ZONE,
    next_review_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 8. DUEL MULTIPLAYER ROOMS TABLE
CREATE TABLE IF NOT EXISTS public.duel_rooms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_code VARCHAR(20) NOT NULL UNIQUE,
    category VARCHAR(50) NOT NULL DEFAULT 'MIX',
    package_title VARCHAR(255) DEFAULT 'Acak Campuran',
    question_count INTEGER DEFAULT 5,
    time_per_round INTEGER DEFAULT 18,
    status VARCHAR(50) NOT NULL DEFAULT 'WAITING', -- 'WAITING', 'READY', 'IN_GAME', 'FINISHED', 'ABANDONED'
    host_player JSONB NOT NULL DEFAULT '{}'::jsonb,
    guest_player JSONB,
    match_payload JSONB,
    events JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 9. INDEXES FOR HIGH QUERY PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_duel_rooms_code ON public.duel_rooms(room_code);
CREATE INDEX IF NOT EXISTS idx_questions_package_id ON public.questions(package_id);
CREATE INDEX IF NOT EXISTS idx_questions_category ON public.questions(category);
CREATE INDEX IF NOT EXISTS idx_exam_results_user_id ON public.exam_results(user_id);
CREATE INDEX IF NOT EXISTS idx_mistake_bank_user_resolved ON public.mistake_bank(user_id, is_resolved);
CREATE INDEX IF NOT EXISTS idx_flashcards_deck_id ON public.flashcards(deck_id);
CREATE INDEX IF NOT EXISTS idx_flashcards_next_review ON public.flashcards(next_review_at);

-- 10. ROW-LEVEL SECURITY (RLS) POLICIES
-- Memastikan isolasi data antar pengguna
ALTER TABLE public.question_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mistake_bank ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcard_decks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.duel_rooms ENABLE ROW LEVEL SECURITY;

-- Duel Rooms Hardened RLS
DROP POLICY IF EXISTS "Public can select duel_rooms" ON public.duel_rooms;
DROP POLICY IF EXISTS "Users can view duel rooms" ON public.duel_rooms;
CREATE POLICY "Users can view duel rooms" ON public.duel_rooms FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public can insert duel_rooms" ON public.duel_rooms;
DROP POLICY IF EXISTS "Hosts can create duel rooms" ON public.duel_rooms;
CREATE POLICY "Hosts can create duel rooms" ON public.duel_rooms FOR INSERT WITH CHECK (
    (auth.uid() IS NOT NULL AND (host_player->>'id')::text = auth.uid()::text)
    OR
    (auth.uid() IS NULL AND host_player IS NOT NULL AND host_player ? 'id' AND host_player ? 'name')
);

DROP POLICY IF EXISTS "Public can update duel_rooms" ON public.duel_rooms;
DROP POLICY IF EXISTS "Participants can update duel rooms" ON public.duel_rooms;
CREATE POLICY "Participants can update duel rooms" ON public.duel_rooms FOR UPDATE USING (
    (host_player->>'id' = COALESCE(auth.uid()::text, host_player->>'id'))
    OR (guest_player IS NOT NULL AND guest_player->>'id' = COALESCE(auth.uid()::text, guest_player->>'id'))
    OR (status = 'WAITING' AND (guest_player IS NULL OR guest_player = '{}'::jsonb))
) WITH CHECK (
    host_player->>'id' = duel_rooms.host_player->>'id'
);

DROP POLICY IF EXISTS "Public can delete duel_rooms" ON public.duel_rooms;
DROP POLICY IF EXISTS "Hosts can delete duel rooms" ON public.duel_rooms;
CREATE POLICY "Hosts can delete duel rooms" ON public.duel_rooms FOR DELETE USING (
    host_player->>'id' = COALESCE(auth.uid()::text, host_player->>'id')
);

-- Question Packages RLS
CREATE POLICY "Users can view public or own question packages" 
    ON public.question_packages FOR SELECT 
    USING (is_public = true OR auth.uid() = user_id);

CREATE POLICY "Users can insert own question packages" 
    ON public.question_packages FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own question packages" 
    ON public.question_packages FOR UPDATE 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own question packages" 
    ON public.question_packages FOR DELETE 
    USING (auth.uid() = user_id);

-- Questions RLS
CREATE POLICY "Users can view questions of accessible packages" 
    ON public.questions FOR SELECT 
    USING (EXISTS (
        SELECT 1 FROM public.question_packages qp 
        WHERE qp.id = questions.package_id 
        AND (qp.is_public = true OR qp.user_id = auth.uid())
    ));

CREATE POLICY "Users can manage questions of their packages" 
    ON public.questions FOR ALL 
    USING (EXISTS (
        SELECT 1 FROM public.question_packages qp 
        WHERE qp.id = questions.package_id 
        AND qp.user_id = auth.uid()
    ));

-- Exam Results RLS
CREATE POLICY "Users can manage own exam results" 
    ON public.exam_results FOR ALL 
    USING (auth.uid() = user_id);

-- Mistake Bank RLS
CREATE POLICY "Users can manage own mistake bank items" 
    ON public.mistake_bank FOR ALL 
    USING (auth.uid() = user_id);

-- Flashcards RLS
CREATE POLICY "Users can manage own flashcard decks" 
    ON public.flashcard_decks FOR ALL 
    USING (auth.uid() = user_id);

-- Flashcards items RLS
CREATE POLICY "Users can manage own flashcards" 
    ON public.flashcards FOR ALL 
    USING (EXISTS (
        SELECT 1 FROM public.flashcard_decks fd 
        WHERE fd.id = flashcards.deck_id 
        AND fd.user_id = auth.uid()
    ));

-- 10. STORAGE BUCKET CONFIGURATION (Insforge Storage)
-- BUCKET NAME: 'exam-assets' (Public Read, Authenticated Write)
-- In Insforge Console / Dashboard, create bucket 'exam-assets' with public access enabled.
