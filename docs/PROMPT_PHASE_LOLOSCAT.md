# LolosCAT — Master Execution Prompts by Phase

## Tujuan Dokumen

Dokumen ini adalah kumpulan prompt eksekusi bertahap untuk memperbaiki LolosCAT berdasarkan forensic audit terakhir.

Urutan wajib:
- PHASE 0 — P0 Critical Security & Rendering
- PHASE 1 — P1 Architecture & Core Stability
- PHASE 2 — P2 Product Quality & Workflow
- PHASE 3 — P3 Product Expansion
- PHASE 4 — Final Verification & Release Gate

Aturan global untuk semua fase:
1. Jangan menambah fitur di luar scope fase.
2. Jangan mengganti stack utama tanpa alasan teknis kuat.
3. Jangan menghapus fitur existing yang sudah bekerja.
4. Sebelum mengubah kode, audit implementasi existing dan temukan dependency/consumer terkait.
5. Setelah perubahan, jalankan typecheck, lint, unit test, build, dan test yang relevan.
6. Jangan menganggap UI selesai hanya karena screen berhasil dirender. Verifikasi alur end-to-end.
7. Jangan menggunakan mock/hardcode untuk menggantikan implementasi production.
8. Semua security-sensitive logic harus authoritative di backend.
9. Pertahankan data lama/migration compatibility.
10. Bila menemukan bug tambahan yang tidak termasuk fase aktif, dokumentasikan dan jangan memperluas scope kecuali blocker langsung.

---

# PHASE 0 — P0 CRITICAL BLOCKERS

## Prompt

Anda bertindak sebagai Principal Software Engineer + Security Engineer untuk LolosCAT.

Target fase ini bukan menambah fitur. Targetnya adalah membuat fondasi security dan rendering LolosCAT layak untuk production.

Audit baseline:
- KaTeX/Math rendering belum tersedia dan formula TIU dapat tampil sebagai raw LaTeX.
- `duel_rooms` dilaporkan memiliki RLS mutation terlalu terbuka.
- Admin role pernah ditentukan dari client-side email matching.
- Google login masih berupa simulasi/local flow.
- BYOK API key disimpan plaintext di localStorage.

Kerjakan hanya remediation P0 berikut.

### 1. Math Rendering
- Integrasikan renderer matematika yang cocok dengan stack existing.
- Render minimal:
  - inline math
  - display math
  - `\frac{}{}`
  - `\sqrt{}`
  - superscript/subscript
  - operator matematika umum
- Jangan merusak Markdown existing.
- Sanitasi output.
- Buat regression tests untuk formula matematika.
- Pastikan formula gagal parse tidak membuat seluruh question card crash.

Acceptance:
- Question TIU dengan pecahan/akar/pangkat tampil sebagai formula terformat.
- Tidak ada raw LaTeX pada jalur normal.
- Existing Markdown tetap bekerja.

### 2. `duel_rooms` RLS
- Audit seluruh policy `duel_rooms`.
- Hapus policy publik/mutasi broad seperti `USING (true)` yang memungkinkan pihak tidak berhak menghapus/mengubah room.
- Terapkan policy berbasis participant/owner/session identity.
- Pastikan host dapat melakukan operasi yang diperlukan terhadap room sendiri.
- Participant hanya dapat melakukan operasi sesuai state/session mereka.
- Uji anonymous/unauthorized mutation harus ditolak.

Acceptance:
- Unauthorized SELECT/INSERT/UPDATE/DELETE ditolak sesuai policy.
- Host dan participant legitimate tetap dapat bermain.
- Tidak ada regression pada PvP flow.

### 3. Backend-Authoritative Admin Role
- Hapus kepercayaan terhadap email string client-side untuk menentukan ADMIN.
- Admin role harus berasal dari source of truth backend/RBAC.
- Client hanya membaca role dari trusted session/JWT claim/backend response.
- Pastikan mock Google account tidak bisa memberikan privilege production.

Acceptance:
- User biasa tidak dapat menaikkan privilege dengan memodifikasi localStorage.
- Memilih email tertentu tidak otomatis memberikan admin.
- Semua privileged action memverifikasi role authoritative.

### 4. Authentication Reality Check
- Identifikasi seluruh fallback/mock auth yang masih dapat aktif di production.
- Pisahkan DEV mock dari production runtime.
- Jangan menghapus developer convenience; gate menggunakan explicit development-only configuration.
- Pastikan production tidak bisa login sebagai arbitrary local/mock identity.

Acceptance:
- Production authentication tidak bergantung pada mock localStorage.
- DEV mock tidak aktif pada production build.

### 5. BYOK Key Handling
- Jangan klaim localStorage aman.
- Evaluasi apakah key tetap perlu disimpan client-side.
- Pilihan utama: proxy AI request melalui backend/Edge Function sehingga secret tidak perlu dikirim berulang dari client.
- Jika BYOK memang harus client-side, minimalkan persistence dan beri clear security boundary.

Acceptance:
- Tidak ada secret backend/service-role key di client.
- Dokumentasikan residual risk untuk BYOK.

### Verification Gate
Sebelum menyatakan PHASE 0 selesai:
- typecheck PASS
- lint PASS
- unit tests PASS
- security regression tests PASS
- production build PASS
- smoke test login
- smoke test AI
- smoke test PvP room creation/join
- smoke test TIU math rendering

Jangan lanjut ke PHASE 1 sebelum semua P0 blocker dinyatakan PASS atau residual risk dicatat secara eksplisit.

---

# PHASE 1 — P1 ARCHITECTURE & CORE STABILITY

## Prompt

Sekarang fondasi P0 telah diperbaiki. Fokus fase ini adalah mengurangi technical debt dan membuat codebase aman untuk pengembangan lanjutan.

### 1. Refactor `insforge.ts`
Target awal terlalu monolitik.

Pecah berdasarkan domain:
- auth
- database/data access
- storage
- realtime
- shared API helpers

Aturan:
- behavior existing harus tetap sama.
- jangan membuat breaking API tanpa migration.
- page/component tidak boleh mengetahui detail low-level backend yang tidak perlu.

Acceptance:
- build tetap PASS.
- seluruh existing flow tetap PASS.
- domain module dapat dites secara terisolasi.

### 2. Modularize `DuelArena.tsx`
Pecah sekurangnya menjadi konsep:
- DuelLobby
- DuelGameView
- DuelPowerUps
- DuelReview
- hooks/services terkait state/network/timer jika diperlukan

Pisahkan:
- rendering
- networking
- game state
- timers
- power-up rules
- score calculation

Game logic jangan terikat React.

Acceptance:
- PvP behavior identik sebelum/sesudah refactor.
- tidak ada duplicate state source.
- no regression pada realtime sync.

### 3. State Management
Audit `AppContext`.

Jika memang terdapat render cascade besar, pecah state read dan action atau migrasikan bagian relevan ke sliced store.

Jangan melakukan migration total hanya demi preferensi arsitektur.

Acceptance:
- profiler menunjukkan update lebih lokal.
- behavior unchanged.
- tidak ada stale state.

### 4. Canvas Image Stitcher
Implement requirement PRD yang belum ada:
- upload 2 image/page fragments
- preview
- drag/reorder jika diperlukan
- stitch vertical
- optional gap/crop controls
- export image optimized
- usable pada mobile/desktop

Jangan membuat editor gambar kompleks.

Acceptance:
- 2 gambar dapat digabung menjadi 1 output.
- output usable untuk question assets.
- ukuran file dikendalikan.

### 5. Image Compression
Sebelum upload:
- resize/downscale sesuai kebutuhan.
- prefer WebP.
- jangan menyimpan gambar 4K mentah jika tidak diperlukan.
- retain readable text.

Acceptance:
- kualitas soal tetap terbaca.
- storage footprint turun signifikan.

### 6. Testing
Tambahkan:
- integration tests untuk auth → session → role.
- PvP room authorization tests.
- AI configuration tests.
- question rendering tests.
- exam flow smoke tests.
- Canvas Stitcher tests.

E2E sekurangnya harus mencakup:
1. login
2. import question
3. run CAT
4. submit result
5. mistake bank
6. flashcard
7. PvP lobby

---

# PHASE 2 — P2 PRODUCT QUALITY & WORKFLOW

## Prompt

Fokus: mengurangi friction user dan membuat workflow belajar LolosCAT lebih kuat tanpa menambah complexity yang tidak perlu.

### 1. Question Importer
Tambahkan:
- CSV import
- template CSV downloadable
- batch validation
- human-readable error report
- duplicate detection
- preview sebelum commit

Jangan mengorbankan existing JSON schema.

### 2. Mistake Bank Upgrade
Kembangkan mistake bank menjadi workflow:
- wrong question
- reason/category
- frequency
- last seen
- retry status
- one-click remedial

Tambahkan:
- “Belum dikuasai”
- “Sudah benar sekali”
- “Perlu diulang”

### 3. One-Click Add to Mistake Bank
Saat CAT:
- siswa dapat menandai soal untuk dipelajari lagi.
- marking tidak boleh mengubah scoring.
- marker disimpan bersama attempt.

### 4. AI Tutor Context
Hilangkan ketergantungan pada `packages[0]?.questions[0]`.

Buat context selection:
- current exam question
- mistake-bank question
- flashcard
- manually selected question

AI context harus terlihat oleh user.

### 5. Flashcard Upgrade
Pertahankan SM-2.

Pertimbangkan:
- cloze mode
- image cards
- keyboard shortcuts desktop
- due-today queue
- “hard streak”
- weak-card prioritization

Jangan mengganti algoritma existing hanya demi kosmetik.

### 6. Adaptive Remedial
Implement mesin remedial berbasis data existing.

Contoh input:
- accuracy
- response time
- category
- frequency of mistakes
- recent attempts

Output:
- weakness map
- 5–10 question remedial set
- retry recommendation

Jangan mengklaim diagnosis pedagogis. Gunakan istilah “weak area” atau “practice recommendation”.

### 7. Exam Readiness
Tambahkan metrik yang dapat dijelaskan:
- recent accuracy
- exam consistency
- average completion time
- repeated mistakes
- recent mock performance

Output satu readiness indicator yang transparan.

---

# PHASE 3 — P3 PRODUCT EXPANSION

## Prompt

Jangan menambah fitur hanya demi quantity. Semua fitur fase ini harus meningkatkan retention atau study outcome.

Prioritas:
1. Cloze flashcard.
2. Rich session analytics.
3. Topic accuracy trend.
4. Custom remedial drill.
5. Improved question analytics.
6. Optional classroom/PvP polish.

Analytics minimal:
- accuracy per category
- accuracy trend
- response time
- mistake recurrence
- attempted vs mastered
- flashcard retention

Jangan membangun:
- live voice chat
- video streaming
- complex school LMS
- clan/guild system
- unnecessary marketplace
- fitur sosial yang tidak berhubungan dengan study outcome.

---

# PHASE 4 — FINAL RELEASE GATE

## Prompt

Lakukan audit final READ-ONLY terhadap repository setelah seluruh fase selesai.

Buat checklist:

### Functional
- [ ] Authentication
- [ ] Authorization
- [ ] Admin RBAC
- [ ] CAT Engine
- [ ] Scoring
- [ ] Question Import
- [ ] Canvas Stitcher
- [ ] Flashcards
- [ ] Mistake Bank
- [ ] AI Tutor
- [ ] Backup/Restore
- [ ] PvP
- [ ] Leaderboard

### Security
- [ ] no client-side privilege escalation
- [ ] RLS verified
- [ ] no service-role secret in client
- [ ] BYOK residual risk documented
- [ ] question answers protected where appropriate
- [ ] input sanitization

### Quality
- [ ] unit tests
- [ ] integration tests
- [ ] E2E smoke tests
- [ ] typecheck
- [ ] lint
- [ ] production build
- [ ] mobile viewport
- [ ] desktop viewport
- [ ] offline recovery

### Product
- [ ] no mock production flow
- [ ] no hardcoded user IDs
- [ ] no hardcoded question context
- [ ] no unexplained dead buttons
- [ ] no orphan routes
- [ ] no TODO blocker

Output:
1. PASS/FAIL matrix
2. remaining P0/P1/P2/P3
3. residual security risks
4. architecture debt remaining
5. release recommendation

Release hanya boleh dinyatakan READY jika tidak ada P0 blocker.
