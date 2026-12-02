-- =========================================================================
-- LolosCAT — Part 2: RLS Policies & Storage Bucket (Jalankan SETELAH Part 1)
-- =========================================================================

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

