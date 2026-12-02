# Plan Refactor & Cleanup LolosCAT (2.0)

Dokumen ini menyimpan rencana perubahan yang sudah disepakati untuk dikerjakan setelah transisi backend ke **Supabase** (sementara frontend hosting tetap memakai **Firebase Hosting**).

---

## 1. Hapus Total Semua Hubungan dengan InsForge
- Uninstall `@insforge/sdk` dan `@insforge/cli` dari `package.json`.
- Ganti chunk `insforge` di `vite.config.ts` menjadi chunk backend aktif (`supabase`).
- Hapus file/folder legacy InsForge: `.insforge/`, `insforge_schema.sql`, `seed_insforge.sql`, `create_duel_rooms.sql`, serta bersihkan referensi InsForge di `.env.example` dan `AGENTS.md`.
- Pindahkan `src/lib/insforge/` dan `src/lib/insforge.ts` menjadi `src/lib/backend/` (berbasis Supabase Auth, Postgres, Realtime, Storage + `localStorage` fallback).
- Hapus tipe `InsforgeConfig` serta form input URL/AnonKey InsForge di `src/pages/Settings.tsx`, `src/context/AuthContext.tsx`, `src/pages/ImageStitcher.tsx`, dan `src/pages/ImportQuestions.tsx`; ganti dengan status koneksi **Supabase** dan mode lokal/offline.

---

## 2. Perbaiki Login Google Asli + Mode Tamu ("Lewati")
- Hapus modal simulasi `src/components/GoogleAccountChooserModal.tsx`.
- Gunakan Google OAuth asli dari **Supabase Auth** (`supabase.auth.signInWithOAuth({ provider: 'google' })`) dan sinkronkan sesi via `supabase.auth.onAuthStateChange(...)` di `src/context/AuthContext.tsx`.
- Tambahkan tombol **"Lewati / Lanjutkan sebagai Tamu"** di `src/pages/Login.tsx` dan `src/components/AuthModal.tsx` agar pengguna dapat langsung memakai Dashboard, Try Out, Latihan, dan Duel tanpa wajib login.

---

## 3. Pastikan Logout 100% Bersih (Nol Sisa Riwayat Sebelumnya)
- Buat helper `clearAllUserSessionData()` untuk menghapus seluruh data sesi dan riwayat pengguna di `localStorage` dan `sessionStorage` saat logout (`loloscat_results`, `loloscat_mistakes`, `loloscat_decks`, `loloscat_packages`, `loloscat_leaderboard`, `loloscat_duel_stats`, `loloscat_duel_mmr`, `loloscat_completed_plan_tasks`, `loloscat_current_user`, `loloscat_registered_users`), sambil tetap menjaga preferensi tema UI.
- Sinkronkan `src/context/AppContext.tsx` terhadap perubahan `user`: saat logout (`user === null`), seluruh state React (`results`, `mistakes`, `decks`, `packages`, `activePackage`) langsung di-reset ke kosong (`[]` / `null`).
- Tambahkan unit test untuk memverifikasi bahwa setelah logout tidak ada data riwayat ujian, mistake bank, atau duel yang tersisa.

---

## 4. Perbaiki Fitur Duel Versus (`/duel`) yang Tidak Bisa Dibuka
Root cause yang sudah teridentifikasi:
1. **Crash render di `src/components/duel/DuelLobby.tsx` (baris 346):** `BOT_PROFILES` di `src/lib/duelEngine.ts` berbentuk **array**, tetapi diakses seperti object (`BOT_PROFILES[diff]`) sehingga melempar `TypeError` saat membaca `botInfo.avatar`. Perbaiki dengan `BOT_PROFILES.find((b) => b.difficulty === diff)`.
2. **Bank soal kosong di `src/pages/DuelArena.tsx` (baris 424):** `pickRandomQuestions(packages, ...)` belum terhubung ke bank soal JSON lokal. Sambungkan fallback ke `getAllLocalQuestions()`.
3. **Sinkronisasi room di `src/lib/duelRealtime.ts`:** Masih memakai InsForge Realtime & tabel `duel_rooms` InsForge. Migrasi ke **Supabase Realtime** (Broadcast / Postgres Changes pada `duel_rooms`) + `BroadcastChannel` lokal.

---

## 5. Buang Semua Emoji & Ganti dengan Ikon Vektor
Ganti seluruh emoji di 18 file `src/` dengan ikon **Material Symbols Outlined** atau badge geometris agar konsisten dengan tema Sky-Blue:
- `src/components/duel/DuelGameBoard.tsx`, `DuelLobby.tsx`, `DuelPowerUps.tsx`, `DuelResultsModal.tsx`
- `src/pages/DuelArena.tsx` (ganti `AVATAR_OPTIONS` emoji dengan pilihan ikon vektor + warna)
- `src/lib/duelEngine.ts`, `ai.ts`, `examReadiness.ts`, `longitudinalAnalysis.ts`, `personalIntelligence.ts`
- `src/pages/AITutor.tsx`, `Dashboard.tsx`, `ImageStitcher.tsx`, `Leaderboard.tsx`, `Settings.tsx`, `SimulasiCAT.tsx`
- `src/components/MarkdownRenderer.tsx`, serta test terkait (`src/__tests__/duelRealtime.test.ts`, `integration.test.ts`).

---

## 6. Buang SKB Arsiparis → Multi-Formasi SKB (Default: Statistisi Ahli Pertama BPS)
- Hapus `src/data/questions/skb_arsiparis.json` dan bersihkan seluruh referensi SKB Arsiparis / ANRI / UU No. 43 Tahun 2009 / kearsipan di `src/lib/syllabus.ts`, `ai.ts`, `duelEngine.ts`, `examReadiness.ts`, `jsonValidator.ts`, `localQuestionBank.ts`, `remedialEngine.ts`, `scoring.ts`, `src/types/index.ts`, halaman-halaman terkait (`AITutor.tsx`, `BankSoal.tsx`, `Dashboard.tsx`, `Flashcards.tsx`, `FlashcardStudy.tsx`, `ImportQuestions.tsx`, `Latihan.tsx`, `Leaderboard.tsx`, `Login.tsx`, `MistakeBank.tsx`, `SimulasiCAT.tsx`, `DuelLobby.tsx`), dan unit test terkait.
- Ubah kategori SKB agar mendukung banyak formasi dengan pemilih formasi (preset default **Statistisi Ahli Pertama — BPS**, plus formasi lain / SKB Umum / Custom JSON).
- Perbarui silabus dan bank soal starter `src/data/questions/` untuk **6 Klaster SKB Statistisi Ahli Pertama (BPS)** sesuai `Update2.0/blueprint_web_app_tryout_cpns_bps_2026.md`:
  1. `statistik_dasar`
  2. `persiapan_statistik`
  3. `pengumpulan_data`
  4. `pengolahan_data`
  5. `analisis_data`
  6. `diseminasi_regulasi` (UU No. 16 Tahun 1997 tentang Statistik, SSN, metadata, diseminasi)

---

## Checklist Verifikasi Nanti
- [ ] `npm run build` sukses (0 error TypeScript/Vite)
- [ ] `npm run test` seluruh unit test lolos (termasuk test logout bersih & duel)
- [ ] Scan 0 referensi InsForge, 0 referensi Arsiparis/ANRI, 0 emoji di `src/`
- [ ] Uji browser: Login Google, Lewati sebagai Tamu, Logout bersih, Duel Versus (`/duel`), dan Try Out SKB Statistisi BPS
- [ ] Deploy ke Firebase Hosting (`loloscat.web.app`) + push ke GitHub `main`
