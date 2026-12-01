# PROJECT_AUDIT.md — LolosCAT

> Audit dibuat dari pembacaan source code saja (tanpa melihat data produksi/DB live).
> Tujuan: bahan revisi total UI/UX. Tanggal audit: 2026-10-29.

---

## 1. Ringkasan Produk

**LolosCAT** adalah aplikasi web *personal study workspace* untuk persiapan ujian CPNS formasi **Arsiparis Ahli Pertama (SKD + SKB)**, khususnya ujian CAT BKN. Berbasis PRD (`prd_lolosCAT.md`), produk ini dibangun dengan arsitektur zero-cost (Insforge Free Tier + LLM API free tier BYOK).

**Pengguna:** personal/single-user oriented (persona: guru matematika yang bertransisi ke formasi arsiparis). Ada 2 role: `PESERTA` dan `ADMIN` (role menampilkan menu tersembunyi, mis. Import Soal). Nama formasi & target skor ("472/550", "Formasi Arsiparis Ahli Pertama") di-hardcode di `src/components/layout/Header.tsx`.

**Fitur utama:**
- **Simulasi CAT BKN** — ujian 110 soal (TWK/TIU/TKP) berjendela waktu 110 menit, flag "ragu-ragu", debrief pasca ujian.
- **Modul Latihan** — latihan per sub-bab mengikuti silabus buku "Sang Tutor" (`src/lib/syllabus.ts`).
- **Mistake Bank** — bank soal salah otomatis dari hasil ujian, dengan alasan kesalahan (misread, concept gap, dll) dan drill langsung.
- **Flashcards SKB** — SRS (SM-2) untuk regulasi kearsipan (UU 43/2009, pedoman ANRI).
- **AI Bedah Soal** — chat tutor AI BYOK (Gemini/Groq, API key user sendiri).
- **Duel Arena 1v1** — kuis PvP vs bot atau realtime room dengan power-up.
- **Leaderboard**, **Riwayat Ujian**, **Bank Soal & Paket** (CRUD + audit kualitas soal), **Import Soal** (JSON/CSV, admin), **Image Stitcher** (gabung potongan gambar soal + upload ke storage), **Backup/Restore JSON** di Settings.
- **Dashboard** — rencana belajar adaptif, exam readiness, streak, analitik akurasi & waktu.

---

## 2. Tech Stack

| Aspek | Nilai |
|---|---|
| Framework | React 18.3.1 + TypeScript ~5.7.2 |
| Build tool | Vite 6.1.0 (dev server port 3000), `tsc` untuk type-check saat build |
| Routing | react-router-dom 6.28.2 ( BrowserRouter, code-splitting via `React.lazy`) |
| Styling | Tailwind CSS 3.4.17 + PostCSS + Autoprefixer; dark mode `class` |
| State | React Context API saja (3 provider: `AuthContext`, `AppContext`, `ThemeContext`) — tidak ada Redux/Zustand/React Query |
| Backend | **Insforge** (`@insforge/sdk` ^1.5.2): Postgres + Auth + Storage + Realtime (project external, base URL & anon key dari env) |
| AI | Gemini / Groq langsung via fetch dengan API key user (BYOK), diatur di `src/lib/ai.ts` |
| Rendering konten | KaTeX 0.18.4 (LaTeX) via `MarkdownRenderer` |
| Ikon | Google Material Symbols Outlined (web font, span `.material-symbols-outlined`); `lucide-react` ada di package.json & manualChunks tapi **tidak dipakai di src** (tidak ditemukan import) |
| Utilitas | `clsx`, `tailwind-merge` (tailwind-merge juga tak terlihat terpakai di src) |
| Tests | Vitest 4.1.11 + Testing Library + jsdom (23 file test di `src/__tests__`) |
| Deploy | Vercel (`vercel.json` rewrites SPA), `dist/` build output |

**Platform target:** Web, desktop-first (laptop). Layout responsive (sidebar drawer di mobile), tapi seluruh UX dirancang untuk layar lebar. Tidak ada mobile/desktop app.

**Data layer khusus:** semua `src/lib/insforge/*` punya pola "cloud + fallback localStorage" (`storageAdapter.ts`); app tetap jalan offline dengan `INITIAL_*` mock seed dari `src/lib/mockData.ts`.

---

## 3. Struktur Folder

```
LolosCAT/
├── index.html               # Entry HTML (Google Fonts + Material Symbols)
├── tailwind.config.js       # Token mapping ke CSS variable
├── vite.config.ts           # Alias '@' → src, manualChunks
├── src/
│   ├── App.tsx              # Router + layout shell (Sidebar + Header)
│   ├── index.css            # Token desain (2 tema: light/dark) + class komponen dasar
│   ├── main.tsx
│   ├── components/
│   │   ├── AuthModal.tsx / GoogleAccountChooserModal.tsx
│   │   ├── MarkdownRenderer.tsx
│   │   ├── PostExamDebrief.tsx
│   │   ├── duel/            # DuelLobby, DuelGameBoard, DuelPowerUps, DuelResultsModal
│   │   └── layout/          # Sidebar, Header (shell navigasi)
│   ├── context/             # AuthContext, AppContext, ThemeContext
│   ├── lib/
│   │   ├── ai.ts            # Konfigurasi & pemanggilan Gemini/Groq
│   │   ├── syllabus.ts      # Silabus Sang Tutor ( struktur bab → sub-bab)
│   │   ├── scoring.ts, spacedRepetition.ts, remedialEngine.ts, adaptivePlanner.ts,
│   │   │   examReadiness.ts, mistakeIntelligence.ts, personalIntelligence.ts,
│   │   │   readinessEngine2.ts, longitudinalAnalysis.ts   # "otak" analitik (pure TS)
│   │   ├── duelEngine.ts, duelRealtime.ts
│   │   ├── csvImporter.ts, jsonValidator.ts, questionQuality.ts, backup.ts,
│   │   │   imageCompression.ts, contentDiscovery.ts, mockData.ts
│   │   └── insforge/        # Data access layer per entitas (auth, packages, examResults,
│   │                        #  mistakes, flashcards, leaderboard, storage) + client.ts
│   ├── pages/               # 15 halaman (100–1100 baris per file)
│   ├── types/index.ts       # Semua tipe domain
│   └── __tests__/           # 23 test Vitest
├── docs/                    # PRD, design decision, sprint notes, UI/UX audit lama, UI redesign brief
├── ref_json/                # Data soal JSON (seeder / sumber import)
├── reference_ui/            # Referensi visual mockup (folder bertema per layar)
├── testsprite_tests/        # Test plan & report TestSprite
├── insforge_schema.sql      # Definisi tabel + RLS
├── seed_insforge.sql, create_duel_rooms.sql
├── design.md, prd_lolosCAT.md, UI_UX_DESIGN_SYSTEM_REFERENCE.md, APPLICATION_AUDIT_DATA.md
└── .env / .env.local / .env.example   # (isi tidak dibaca; hanya nama variabel yang dicatat)
```

Folder penting: `src/lib` (logika domain non-UI, porsi terbesar kode), `src/pages` (semua UI per halaman — file besar, sedikit pemecahan), `src/components` (sangat sedikit komponen reusable), `src/lib/insforge` (semua akses DB lokal/cloud).

**Env variable yang dipakai (hanya nama):** `VITE_INSFORGE_BASE_URL`, `VITE_INSFORGE_ANON_KEY`, `VITE_INSFORGE_STORAGE_BUCKET`, `VITE_GEMINI_API_KEY`, `VITE_GROQ_API_KEY` (lihat `.env.example`).

---

## 4. Daftar Layar/Halaman

Diurutkan dari yang paling sering dipakai (dashboard/jantung app dulu).

| Nama layar | Path file | Fungsi | Komponen utama | Data yang ditampilkan |
|---|---|---|---|---|
| Dashboard | `src/pages/Dashboard.tsx` (570 bls) | Ringkasan belajar harian + rencana adaptif | Sidebar/Header shell; kartu-kartu inline (tanpa komponen kartu reusable) | Streak, exam readiness, akurasi & avg waktu, rencana belajar perhari (intensity: FOCUS/BALANCED), daftar paket |
| Simulasi CAT | `src/pages/SimulasiCAT.tsx` (718 bls) | Ujian penuh 110 soal ber-timer | `MarkdownRenderer`, `PostExamDebrief`, sidebar navigasi soal inline | Soal + opsi (A–E), timer, flag ragu-ragu, bookmark, breakdown skor, debrief |
| Modul Latihan | `src/pages/Latihan.tsx` (460 bls) | Drill per sub-bab silabus Sang Tutor | Daftar bab/sub-bab inline | Progress %, status belajar (MASTERED/IN_PROGRESS/…), jumlah soal & mistake per sub-bab |
| Mistake Bank | `src/pages/MistakeBank.tsx` (935 bls) | Kelola soal salah + drill remedial | `MarkdownRenderer` | List mistake, alasan kesalahan, catatan user, statistik per subtopik, drill mode |
| Flashcards | `src/pages/Flashcards.tsx` (114 bls) | Daftar deck flashcard + status due | Kartu deck inline | Deck (judul, kategori, mastery %, jumlah kartu jatuh tempo) |
| Flashcard Study | `src/pages/FlashcardStudy.tsx` (265 bls) | Belajar kartu flip + rating SM-2 | `MarkdownRenderer` | Kartu sisi depan/belakang, tombol rating (Sulit/Sedang/Mudah), pintasan keyboard |
| Bank Soal & Paket | `src/pages/BankSoal.tsx` (1070 bls) | CRUD paket & soal, QA audit soal | `MarkdownRenderer` | Packages, pertanyaan per paket, QA lint (duplikat, LaTeX, dsb.), rekomendasi paket |
| Riwayat & Evaluasi | `src/pages/RiwayatUjian.tsx` (378 bls) | Riwayat hasil ujian + analitik | Kartu hasil inline | skor TWK/TIU/TKP, lulus/gagal, waktu, breakdown |
| Leaderboard | `src/pages/Leaderboard.tsx` (555 bls) | Papan peringkat hasil ujian | Tabel inline, tab kategori | Rank, nama user, avatar emoji, skor per komponen, status lulus |
| AI Bedah Soal | `src/pages/AITutor.tsx` (379 bls) | Chat tutor AI per soal | `MarkdownRenderer` | Chat history, konteks soal aktif, hint provider (BYOK status) |
| Duel Arena | `src/pages/DuelArena.tsx` (574 bls) | Kuis 1v1 (bot / room realtime) | `DuelLobby`, `DuelGameBoard`, `DuelPowerUps`, `DuelResultsModal` | Room code, soal per babak, skor live, power-up, MMR |
| Import Soal (ADMIN) | `src/pages/ImportQuestions.tsx` (645 bls) | Import JSON/CSV dari buku | Tab JSON/CSV, validasi inline | Validasi error per baris, preview paket |
| Image Stitcher | `src/pages/ImageStitcher.tsx` (514 bls) | Pangkas/gabung potongan gambar soal | Canvas UI inline | Preview stitched, kualitas kompres, tombol upload ke Storage |
| Settings | `src/pages/Settings.tsx` (553 bls) | Koneksi Insforge, AI keys, tema, backup | Form inline | Status koneksi, model AI, backup/restore JSON, danger zone |
| Login | `src/pages/Login.tsx` (253 bls) | Login email/pass + Google | `AuthModal`/`GoogleAccountChooserModal` | Form auth, mode registration, pesan error |

---

## 5. Navigasi & Flow Pengguna

**Layout utama** (`src/App.tsx`): Sidebar tetap 260px (4 grup nav) + Header 64px + konten. Di mobile, sidebar jadi drawer dengan backdrop.

**Alur utama (buka app → tugas inti ujian simulasi):**
1. Buka `/` → `AuthProvider.checkActiveSession()` (loading screen spinner), `AppProvider.refreshData()` ambil 4 koleksi (packages, results, mistakes, decks) dari cloud/localStorage.
2. Dashboard menampilkan rencana belajar; user klik **"Mulai Simulasi"** (atau dari Latihan pilih sub-bab → generate paket remedial 15 soal → langsung navigasi ke `/simulasi-cat`).
3. `SimulasiCAT` mengambil `activePackage` dari context (payload runtime, bukan URL param) — artinya refresh halaman akan kehilangan konteks ujian yang sedang berjalan. Revisi UI sebaiknya menambahkan deep-link (id paket di URL).
4. User mengerjakan soal; bisa flag ragu-ragu, bookmark (label "Sulit"), navigasi nomor soal di sidebar kanan, hasil disimpan state lokal.
5. Submit → `AppContext.submitExam()` → `calculateExamScore()` → simpan `ExamResult` cloud/local → `recordMistakes()` untuk soal salah → tampilkan `PostExamDebrief`.
6. Setelah debrief, biasanya salah satu: ke Mistake Bank (bahas soal salah), ke Dashboard (lihat analytics baru), atau ke Riwayat Ujian.

**Alur sekunder:**
- **Drill kesalahan:** Dashboard "Mulai Drill Remedial" → generate paket dari `weak_subtopics` → `/simulasi-cat`.
- **Flashcard:** Dashboard/Sidebar badge "N due" → `/flashcards` → pilih deck → `/flashcards/study/:deckId` → rating → SM-2 update pertumbuhan (optimistic).
- **Duel:** `/duel` → pilih BOT atau buat ROOM (kode) → lobby (reveal rival, siapkan) → board per ronde → hasil modal → MMR/save stats.
- **Admin:** Login sebagai ADMIN → sidebar menampilkan `/import` → import JSON/CSV → paket muncul di Bank Soal → bisa dijadikan simulasi.
- **First-run:** offline/local mode tanpa login; login (email/Google) di `/login` untuk sinkronisasi cloud.

**Daftar route** (`src/App.tsx`, semua lazy kecuali Dashboard):
`/` (Dashboard=catch-all `*`), `/latihan`, `/simulasi-cat`, `/mistake-bank`, `/flashcards`, `/flashcards/study/:deckId`, `/bank-soal`, `/riwayat-ujian`, `/leaderboard`, `/ai-tutor`, `/duel`, `/import` (admin), `/stitcher`, `/settings`, `/login`.

**Relasi antar layar (trigger navigasi):**
- Dashboard → SimulasiCAT, Latihan, MistakeBank, BankSoal, Flashcards, AI Tutor.
- Latihan → SimulasiCAT (launch drill).
- SimulasiCAT → PostExamDebrief → MistakeBank/Dashboard.
- MistakeBank → drill inline ke SimulasiCAT untuk soal serupa.
- BankSoal → SimulasiCAT (set activePackage), ImportQuestions (admin).
- Header → Settings, AI Tutor, Login/user dropdown.
- Sidebar → semua route utama; footer status koneksi → Settings.

---

## 6. Komponen UI Reusable

Terdapat **sangat sedikit** komponen reusable — kebanyakan UI ditulis inline di tiap page.

| Komponen | Path | Props penting | Dipakai di |
|---|---|---|---|
| `Sidebar` | `src/components/layout/Sidebar.tsx` | `isOpen`, `onClose` | App shell semua layar |
| `Header` | `src/components/layout/Header.tsx` | `onToggleMobileMenu`, `title` (opsional), `badge` | App shell; `title`/`badge` tidak pernah diisi dari `App.tsx` |
| `AuthModal` | `src/components/AuthModal.tsx` | `onClose` | Header (di-render saat `showAuthModal`, tapi state ini tak pernah di-set ke true — perlu dicek saat redesign). Google SVG icon hardcoded di dalamnya |
| `GoogleAccountChooserModal` | `src/components/GoogleAccountChooserModal.tsx` | (list akun dummy / seleksi) | Login page. Logo Google SVG **duplikat** dengan yang di AuthModal |
| `MarkdownRenderer` | `src/components/MarkdownRenderer.tsx` | markdown text (props) | SimulasiCAT, MistakeBank, BankSoal, FlashcardStudy, AITutor, ImportQuestions |
| `PostExamDebrief` | `src/components/PostExamDebrief.tsx` | ExamResult, callbacks | SimulasiCAT |
| `DuelLobby` / `DuelGameBoard` / `DuelPowerUps` / `DuelResultsModal` | `src/components/duel/*` | duel state, callbacks | DuelArena |

**Duplikasi / mirip-mirip:**
- Logo Google SVG (4 path brand) di-copy dua kali: `src/components/AuthModal.tsx` line ~106 dan `src/components/GoogleAccountChooserModal.tsx` line ~95.
- Kartu/kotak bertumpuk (class `card-academic`, btn group, header section) dibuat manual dan diulang hampir identik di semua pages tanpa komponen kart reusable.
- Styling tombol: ada class komponen `.btn-primary/.btn-secondary/.btn-ghost` di `src/index.css`, tapi banyak page masih menulis button utilities inline (mis. `px-4 py-2 bg-status-danger text-white ... rounded-xl` diulang di `RiwayatUjian.tsx` lines 330, 382; `SimulasiCAT.tsx` lines 695, 761).
- Badge chips & warna status belajar dibuat manual di beberapa tempat dengan varian warna berbeda (amber/rose/emerald) alih-alih pakai token `state-*`.

---

## 7. Sistem Desain Saat Ini

### Token (map di `src/index.css` + `tailwind.config.js`)
Semua warna utama adalah **CSS_variable + token Tailwind**, dua tema tersedia (`:root` light "Academic Light", `.dark` "Study Dark"):

| Token | Light | Dark | Keterangan |
|---|---|---|---|
| `surface` | `#F8F9FA` | `#0F1115` | background utama |
| `surface-bright` / `surface-container-lowest` | `#FFFFFF` | `#171A20` | kartu |
| `surface-container` | `#E9ECEF` | `#1D2128` | hover / chip |
| `on-surface` | `#0F172A` | `#F2F4F7` | teks utama |
| `on-surface-variant` | `#334155` | `#CBD5E1` | teks sekunder |
| `muted-text` | `#94A3B8` | `#64748B` | teks paling redup |
| `surface-border` | `#E2E8F0` | `#2A3038` | border |
| `primary` | `#0F172A` | `#5DD6C0` | tombol utama |
| `accent` | `#0D9488` | `#5DD6C0` | aksen teal |
| Learning state: `state-neutral / in-progress / mastered / review / mistake` | `#64748B / #0D9488 / #059669 / #D97706 / #DC2626` (+ `-bg` masing-masing) | versi ringan dark | "status belajar" |
| `status-success / danger / warning` | `#10B981 / #EF4444 / #F59E0B` (hardcode di tailwind.config) | sama | sukses/bahaya |

### Tipografi
- **DM Sans** = font body/sans default, **IBM Plex Sans** = heading (`font-display*`,`font-headline*`), **JetBrains Mono** = angka/timer/badge (`font-data-mono`, `font-timer-lg`). Loaded via Google Fonts di `index.html`.
- Ukuran teks mayoritas pakai arbitrary: `text-[10px]`, `text-[11px]`, `text-xs` (12), `text-sm`, `text-[13px]`, `font-data-mono text-2xl` untuk angka besar. Umumnya sangat kecil (10–13px di nav/badge/label) — perlu cek kembali saat redesign.
- Heading letter-spacing `-0.015em`; label caps: uppercase + `tracking-widest` + text-[10px].

### Spacing, radius, shadow
- Spacing: pakai util Tailwind standar (4px base); custom token di config: `sidebar-width 260px`, `container-padding 24px`, `max-width-content 1200px`, `gutter 16px`.
- Radius: `sm 6px`, default/md `10px`, `lg 14px`, `xl 18px`, `2xl 20px`, `full`.
- Shadow: `subtle`, `tactile-sm/tactile/tactile-dark/tactile-pressed` (gaya tombol "press down" menggeser translate-y saat active), plus `shadow-lg` dropdown.

### Pemusatan desain
- **Sudah terpusat**: warna dasar alfabet di `index.css` (CSS vars, dark-mode otomatis), radius/shadow/font di `tailwind.config.js`, class komponen dasar `.card-academic`, `.btn-primary/.btn-secondary/.btn-ghost`, `.badge-academic`, `.table-util` di `index.css`.
- **Belum terpusat**: (a) banyak warna Tailwind raw dipakai langsung di pages — `text-purple-600`,`bg-purple-500`, `bg-emerald-50`, `bg-amber-50/100`, `bg-rose-*`, `bg-green-*`, `bg-red-*`, `bg-blue-*` tersebar di ~8 page (SimulasiCAT, Settings, ImageStitcher, RiwayatUjian, FlashcardStudy, Flashcards, dsb.); (b) state kelas "error" (`text-error`, `bg-error-container`, `on-error-container`) dipakai di `src/components/layout/Header.tsx:180` dan `src/components/AuthModal.tsx:139` tetapi **token `error` tidak ada di theme → class mati** (warna tidak muncul).

### Ikon
- Seluruhnya pakai **Google Material Symbols Outlined** (web font, span dengan `ligatures` nama ikon, mis. `<span class="material-symbols-outlined">timer</span>`).
- Emoji juga dipakai untuk avatar di Leaderboard ("trophy" dsb.).
- `lucide-react` terpasang dan di-chunk tapi **tidak ditemukan import** di src — dependensi mati.

---

## 8. Struktur Data

Semua tipe didefinisi di `src/types/index.ts`. Sumber data: **Insforge cloud (Postgres, tabel `public.*` dengan RLS) ATAU localStorage dengan `storageAdapter.ts`**; mock seed dari `src/lib/mockData.ts` sebagai fallback / first-run. Skema DB ada di `insforge_schema.sql`.

| Entitas | Field utama | Sumber |
|---|---|---|
| `Question` | id, package_id, question_number, category (`TWK/TIU/TKP/SKB`), subtopic, text, image_url?, options[] (`{key,text,score}`; score 0–5), correct_answer, discussion_text, discussion_image_url?, tags[] | DB `questions`, JSON importer, localStorage |
| `QuestionPackage` | id, user_id?, title, category (`SKD/SKB_ARSIPARIS/DRILL/CUSTOM/TRYOUT/TWK/TIU/TKP`), description?, total_questions, time_limit_minutes (default 110), passing_grade_twk (65) / tiu (80) / tkp (166), is_public?, questions? | DB `question_packages` |
| `ExamResult` | id, user_id?, package_id, package_title, category, total_score, score_twk/tiu/tkp, is_passed, breakdown `{twk_correct, weak_subtopics, ...}`, user_answers `Record<qid, key>`, uncertain_answers `Record<qid, bool>`, time_spent_seconds, correct/wrong_count, completed_at | DB `exam_results`; disimpan otomatis saat submit |
| `MistakeItem` | id, question_id, wrong_count, last_user_answer?, is_resolved, mistake_reason (`MISREAD/CONCEPT_GAP/TIME_PRESSURE/CALCULATION_ERROR/CARELESS/OTHER`), notes?, question? (joined) | DB `mistake_bank` |
| `FlashcardDeck` / `Flashcard` | deck: title, category, mastery_percentage; card: front/back_text, explanation?, mastery_level 0–5, interval_days, ease_factor, repetitions, next_review_at (SM-2) | DB `flashcard_decks` & `flashcards` |
| `UserProfile` | id, email, name?, role (`PESERTA/ADMIN`), target_score? | Insforge auth users + local |
| `LeaderboardEntry` | user_name, user_avatar (emoji), package_title, category, skor 3 komponen, is_passed, time_spent_seconds, completed_at, rank? | Dihitung dari `exam_results` + internal tabel leaderboard (lihat `lib/insforge/leaderboard.ts`) |
| `DuelRoom` / `DuelState` | room_code, category (`MIX`), question_count, time_per_round (18s), status (`WAITING/IN_GAME/FINISHED/ABANDONED`), host_player/guest_player JSONB, match_payload, events[]; runtime: player1/2 ({score, streak, powerUps, isBot, mmr}), rounds[], winner | DB `duel_rooms` (realtime + polling 750ms, `lib/duelRealtime.ts`) + BroadcastChannel fallback untuk bot |
| `InsforgeConfig` / `AIConfig` | baseUrl, anonKey, bucketName, isConnected / provider, gemini/groq apiKey, model | localStorage (`loloscat_*` keys) — tidak di DB |

**Contoh data nyata (dari `seed_insforge.sql`, publik & non-pribadi):**
1. Paket: `"Simulasi SKD CPNS 2024 - Paket 1 (Standar BKN)"` — kategori `SKD`, 110 soal, 110 menit, passing grade 65/80/166, `is_public=true`.
2. Soal TWK #1: "Perhatikan pernyataan berikut mengenai kedudukan Pancasila sebagai sumber dari segala sumber hukum negara…" options A–E dengan `score` (jawaban B = 5), pembahasan menautkan Pasal 2 UU No. 12 Tahun 2011, tags `["Pancasila","UU 12/2011","Tata Urutan Peraturan"]`.
3. Soal TWK #2: "Dalam sistem ketatanegaraan Indonesia pasca amandemen UUD 1945, Mahkamah Konstitusi (MK) memiliki kewenangan menguji undang-undang terhadap UUD…", jawaban A = sifat putusan MK (`erga omnes`), skor 5/0/0/0/0.

---

## 9. State Penting per Layar

| Layar | Loading | Empty | Error |
|---|---|---|---|
| Dashboard | ✅ (via isLoading dari App shell) | ❌ belum ada pesan "belum ada data" untuk kartu statistik/plan (tampil kosong/0) | ❌ `refreshData` error hanya `console.error` (`context/AppContext.tsx`) |
| SimulasiCAT | ✅ via App shell (atau tampil "paket belum dipilih") | ✅ "Belum Ada Soal pada Paket Terpilih" (SimulasiCAT.tsx:241) | minimal |
| Latihan | ✅ via context isLoading | ✅ "Belum Ada Soal" per sub-bab | tidak ditampilkan |
| MistakeBank | ✅ (drillFeedback states) | belum ditemukan pesan empty state khusus | tidak ada |
| Flashcards | ✅ (via isLoading context) | tidak ada | tidak ada |
| FlashcardStudy | ✅ (via isLoading context) | tidak ada | tidak ada |
| BankSoal | ✅ | ✅ "Belum Ada Paket Soal Tersimpan" | audit QA |
| Riwayat Ujian | ✅ (via isLoading context) | tidak ada | console.error only |
| Leaderboard | ✅ isLoading | tidak ada | console.error only |
| AI Tutor | ✅ isLoading | ✅ (screenshot prompt awal di chat kosong) | error API inline (status provider/config) |
| Duel Arena | ✅ (loading room/round) | ✅ | ⚠️ lemah — sebagian besar error hanya `console.error` (`DuelArena.tsx`, `lib/duelRealtime.ts`) |
| ImportQuestions | ✅ upload/parse | ✅ | ✅ validasi per-baris |
| ImageStitcher | ✅ isUploading | ✅ | partial |
| Settings | — | — | ✅ backupStatus success/error |
| Login | ✅ | — | ✅ errorMsg |

 Kesimpulan: Loading OK di kebanyakan layar; **empty state dan error handling masih lemah di banyak layar** — MistakeBank, Flashcards, FlashcardStudy, RiwayatUjian, Leaderboard tidak memiliki empty state pembantu. Ini area prioritas redesign.

---

## 10. Masalah UI/UX yang Terlihat dari Kode

1. **Token design system dipakai tapi tidak konsisten** — warna Tailwind raw (`purple`, `emerald`, `rose`, `amber`, `green`, `blue`, `red-50/500/700/800`) ditemukan banyak di ~8 page (`src/pages/SimulasiCAT.tsx`, `Settings.tsx`, `ImageStitcher.tsx`, `RiwayatUjian.tsx`, `FlashcardStudy.tsx`, `Flashcards.tsx`, `MistakeBank.tsx`). Bukan satu theme token; setiap halaman punya variasi "merah gagal" berbeda sehingga dark mode jadi tidak seragam.
2. **Class mati (undefined props)** — `text-error`, `bg-error-container`, `text-on-error-container`, `border-error/20` digunakan di `src/components/layout/Header.tsx:180` dan `src/components/AuthModal.tsx:139`, tapi token `error` tidak ada di tailwind.config → styling tidak muncul.
3. **Props Header tidak terpakai** — `title` dan `badge` didefinisikan di `src/components/layout/Header.tsx` tapi selalu `undefined` dari `App.tsx`; header selalu menampilkan hardcoded "TARGET SKD 472/550 · Formasi Arsiparis Ahli Pertama" di semua layar (mengganggu konteks halaman).
4. **Hardcoded target & persona** — target "472/550" dan formasi di Header (`Header.tsx:50-52`), "110 Soal" di Sidebar (`Sidebar.tsx:149`), placeholder persona lain.
5. **Hierarki primary vs accent hilang di dark mode** — di tema dark, `--color-primary` = `#5DD6C0` dan `--color-accent` = `#5DD6C0` (nilai sama, lihat `src/index.css:55-57`), sehingga tombol utama dan aksen kehilangan pembeda; di light mode primary hitam pekat vs accent teal justru kontras kuat. Perlu dikonsolidasikan saat redesign.
6. **Kontras & ukuran tap target berpotensi tidak memenuhi aksesibilitas** — teks 10–11px dengan warna `muted-text` (#64748B / #94A3B8 light) di atas surface (`src/components/layout/Sidebar.tsx` label "Study Workspace · CPNS", footer koneksi); icon button kecil (`p-1`, `text-[16px]`) di Header/Sidebar di bawah 44px target mobil.
7. **Font size sangat kecil di area rutin** — `text-[10px]`/`text-[11px]` dipakai di nav, badge, chip, dan debrief (`Sidebar.tsx`, `PostExamDebrief.tsx`). Untuk aplikasi belajar berdurasi panjang, toleransi tipografi rendah.
8. **Tindakan destruktif tidak punya pattern konfirmasi reusable** — `clearAllResultsAndLeaderboard`, `clearDuelHistory`, hapus result/entry ada di `Settings.tsx`, `RiwayatUjian.tsx`, `Leaderboard.tsx` masing-masing dengan implementasi modal berbeda; tidak ada komponen ConfirmDialog.
9. **Accessibility dropdown & fokus keyboard** — dropdown user (`Header.tsx:140-186`) tanpa `aria-expanded`, tanpa penanganan Escape/outside-click; hanya theme toggle yang punya `aria-label` di row tombol ikon header; tidak ada skip-link. (Catatan: NavLink react-router v6 otomatis set `aria-current`, tapi sisanya manual.)
10. **Komponen halaman monolitik & padat** — `BankSoal.tsx` 1070, `MistakeBank.tsx` 935, `SimulasiCAT.tsx` 718, `ImportQuestions.tsx` 645 baris: header/tab/form/tabel/modal semuanya dalam satu file, menandakan info density tinggi dan potensi layar terlalu ramai.
11. **Empty states tidak ditemukan** di beberapa layar: `MistakeBank.tsx` → tidak ada pesan kosong untuk list utama; `RiwayatUjian.tsx`, `Leaderboard.tsx`, `Flashcards.tsx`, `FlashcardStudy.tsx` — tidak ada design "0 items" yang memandu onboarding.
12. **Feedback error API hilang ke console** — banyak `console.error` di `Leaderboard.tsx`, `RiwayatUjian.tsx`, dan `AppContext.tsx` (`refreshData` hanya log, UI tidak diberi tahu); tidak ada toast/error banner global reusable. AI Tutor dan Settings punya error inline tapi patternnya lokal-per-layar.
13. **Duel realtime: realtime socket + polling DB 750ms (`lib/duelRealtime.ts`)** — saat koneksi lambat/hilang, UI duel bisa macet tanpa indikator status koneksi/koneksi ulang di layar. Lobby juga perlu handling timeout untuk guest yang tidak pernah join.
14. **Avatar & identitas user minimalis** — avatar inisial satu huruf di `Header.tsx:122`, tanpa upload foto; Leaderboard pakai emoji hardcoded sebagai avatar (`LeaderboardEntry.user_avatar`).
15. **Responsivitas & keyboard** — layout mengandalkan sidebar fixed 260px dengan drawer mobile (`App.tsx`, `Sidebar.tsx`); konten di bawah `lg` perlu dicek ulang; tidak ada skip-link; focus-visible states belum konsisten.

16. **Tanpa komponen reusable `Modal`, `Button`, `Card`, `List`, `PageHeader`, `EmptyState`** — pattern seperti "section kartu putih + padding 24px + heading + grid" dibuat manual berulang di hampir setiap page (mis. struktur dashboard vs bank-soal vs riwayat vs leaderboard). Menyatukan ini ke design system (Button/Card/Modal/EmptyState) akan mempercepat redesign.

---

## 11. Batasan Teknis

1. **Logika skoring (`src/lib/scoring.ts`, jangan diubah):** TWK/TIU/SKB = 5 poin per soal benar; TKP = skor opsi 1–5 (jawaban kosong 0); `totalScore` = jumlah 4 komponen. Kelulusan SKD memakai passing grade TWK ≥ 65, TIU ≥ 80, TKP ≥ 166 yang dibandingkan terhadap bobot 5-poin (bukan skala resmi BKN 550). Ini kontrak bisnis yang tersimpan di DB — jangan diubah saat redesign UI.
2. **Schema DB & RLS:** tabel, kolom, dan kebijakan di `insforge_schema.sql` + `create_duel_rooms.sql`; `duel_rooms.host_player/guest_player` JSONB dinamis; `duelRealtime.ts` memakai realtime channel + polling 750ms — UI duel baru tetap harus memenuhi kontrak event ini.
3. **Data layer harus selalu jalan offline** — `lib/insforge/storageAdapter.ts` menjaga fallback localStorage dengan fallback in-memory, dan `lib/mockData.ts` (INITIAL_*) sebagai seed pertama kali. UI baru tetap harus mendukung mode "local / belum tersinkron cloud" (indikator di footer Sidebar).
4. **BYOK AI flow:** `lib/ai.ts` mengelola API key user via Settings (localStorage). API key TIDAK boleh dikirim ke DB; jangan ubah UI agar menaruh key tempat lain tanpa encryption.
5. **Role ADMIN/PESERTA** disimpan via `getUserRole()` local + auth users role (`PESERTA/ADMIN`); menu `/import` hanya tampil untuk admin. Jangan bocorkan fungsi import ke route lain.
6. **Code splitting** — `App.tsx` memakai `React.lazy` per route dan `vite.config.ts` punya `manualChunks` (vendor/insforge/katex/icons). Jika komponen berat baru dibuat, pertimbangkan tetap lazy agar tiap chunk tidak melebihi warning limit 600 kB.
7. **Auth provider flow** melibatkan modal picker akun Google dan redirect admin email (`ADMIN_EMAIL` di `lib/insforge`) — flow profile pertama kali sign-in perlu dijaga saat redesign halaman Login.
8. **Silabus Sang Tutor (`src/lib/syllabus.ts`)** — struktur chapter/subchapter dipakai Latihan, Import, dan remedial engine; konsisten antara import & Latihan matching tergantung nama sub-topik, jangan ganti tanpa re-verifikasi mapping.
9. **Font & ikon dari CDN** — Google Fonts (DM Sans, IBM Plex Sans, JetBrains Mono) dan Material Symbols Outlined via `index.html` dengan `preconnect`. Seluruh ikon app bergantung pada font ini; ikon jatuh seperti yang loaded di offline stub-notebook emasket.
10. **Testing** — 23 file test di `src/__tests__` menguji logika domain (scoring, SM-2, adapter storage, dsb.), bukan visual. Jalankan `vitest run` setelah refactor besar; refaktor UI jangan mengubah signature function yang di-test.

---

## 12. Cara Menjalankan

```bash
# Install
npm install

# Dev (port 3000; server.open: false, jadi tidak auto-buka browser)
npm run dev

# Type-check + build untuk produksi (output: dist/)
npm run build       # = "tsc && vite build"

# Preview build lokal
npm run preview

# Test unit (Vitest)
npm run test        # vitest run
npm run test:watch  # vitest
```

**Konfigurasi runtime (di luar kode):**
- Env: `VITE_INSFORGE_BASE_URL`, `VITE_INSFORGE_ANON_KEY`, `VITE_INSFORGE_STORAGE_BUCKET` di `.env.local` (atau diatur via UI Settings, tersimpan localStorage).
- Skema database: apply `insforge_schema.sql` (lalu `create_duel_rooms.sql` untuk multiplayer), seed dengan `seed_insforge.sql`.
- AI: Gemini/Groq key via halaman Settings (BYOK) atau `VITE_GEMINI_API_KEY` / `VITE_GROQ_API_KEY`.
- Deploy: Vercel dengan SPA rewrites (`vercel.json`).
- Backend Insforge CLI tersedia via `@insforge/cli` (devDependency).

---

## Lampiran: hal yang tidak bisa dipastikan dari kode saja
- Desain visual aktual di perangkat (screenshot per layar, kondisi di dark mode nyata, dan flow yang terlihat) — audit ini hanya dari JSX/CSS.
- `reference_ui/` dan `docs/UI_REDESIGN_BRIEF.md` / `docs/UI_UX_AUDIT.md` berisi referensi UI lama yang belum dieksplorasi penuh dalam audit ini.
- Data produksi pengguna di cloud Insforge (yang direview hanya seed SQL dan mock data) — kritik empty state berbasis asumsi data awal kosong.
- Rincian jadwal/prioritas: menyilangkan fitur mana paling sering dipakai (urutan di tabel layar) adalah estimasi, bukan data analytics.
