# MASTER FEATURE SPRINT — LOLOSCAT

## MODE EKSEKUSI
AUTONOMOUS + SEQUENTIAL + NON-INTERACTIVE. Jangan meminta konfirmasi antar fase. Gunakan PRD, design system, security baseline, dan codebase sebagai sumber utama.

## TUJUAN
Membuat LolosCAT semakin kuat sebagai platform latihan CPNS/CAT dengan user experience yang matang, analytics yang actionable, review loop yang efektif, dan performa yang baik tanpa mengorbankan security baseline.

## SECURITY BASELINE YANG TIDAK BOLEH TURUN
- Exam scoring harus direcompute dari canonical answer key.
- Student result payload tidak dipercaya mentah.
- RLS/owner scope tetap aktif.
- Jangan expose service-role/admin secrets ke client.
- Google login simulation tidak boleh diperlakukan sebagai production multi-tenant authentication.
- Client-side admin gating tetap dianggap residual risk, bukan "security solved".
- BYOK localStorage tetap dianggap sensitive residual risk.
- KaTeX/HTML/CSV input harus safe.

# PHASE 0 — BASELINE + SECURITY CHECKPOINT
1. Baca PRD, architecture, routes, auth, RLS docs, scoring engine.
2. Run all tests.
3. Run typecheck.
4. Run production build.
5. Record bundle sizes.
6. Git checkpoint.

# PHASE 1 — SMART STUDY DASHBOARD
Buat dashboard yang langsung mengarahkan user ke aksi.

Minimum:
- current study streak hanya jika data valid
- recent CAT score
- score trend
- accuracy
- average time/question jika valid
- topic weakness
- recommended next practice
- exam history

Jangan membuat synthetic metric.

# PHASE 2 — WEAKNESS ANALYZER + STUDY PLAN
Buat analyzer:
- weakest topics
- accuracy by topic
- time pressure areas
- recurring mistake patterns
- difficulty performance

Lalu beri study plan sederhana:
- Today
- This week
- Review
- Retake

Recommendation harus explainable dari histori nyata.

# PHASE 3 — MISTAKE BOOK 2.0
Sempurnakan:
- failed question capture
- reason/category of mistake bila user bisa menandai
- retry
- spaced review
- filter
- bulk review
- resolved state
- explanation

Jangan bocorkan answer key sebelum exam submission.

# PHASE 4 — CAT EXAM EXPERIENCE POLISH
Audit flow end-to-end:
- pre-exam setup
- question navigation
- mark for review
- timer
- answer state
- submit exam
- result

Tambah polish:
- keyboard shortcuts
- accessible focus
- timer visibility
- unsaved answer indicator bila relevan
- submit guard
- clear confirmation

Tidak boleh mengubah scoring integrity.

# PHASE 5 — CONTENT / PACKAGE DISCOVERY
Perbaiki discovery soal:
- topic
- subtopic
- difficulty
- year/source jika schema mendukung
- favorites
- recent
- search
- package progress

Jika ada duplicate content, gunakan normalized fingerprint untuk detection, bukan destructive merge otomatis.

# PHASE 6 — QUESTION QUALITY TOOLS
Untuk teacher/admin/internal workflow bila memang tersedia:
- malformed question detection
- missing answer explanation
- duplicate detection
- LaTeX validation
- image/reference validation
- invalid option/key validation

Jangan membuka admin tools kepada untrusted client hanya demi kemudahan.

# PHASE 7 — PERFORMANCE / BUNDLE POLISH
Target:
- maintain lazy loading
- avoid regressing main chunk
- route-level chunking
- cache predictable assets
- no unnecessary polling
- virtualization untuk long lists

Measure before/after, jangan klaim improvement tanpa data.

# PHASE 8 — SECURITY HARDENING WITH LOW PRODUCT RISK
Audit dan perbaiki yang feasible:
- auth spoof resistance
- admin role enforcement server-side jika backend capability mendukung
- RLS positive/negative tests
- direct API misuse
- client storage sensitive keys
- XSS/HTML/LaTeX
- CSV injection
- forged result
- PvP forged result
- rate/race behavior

Untuk admin multi-tenant production:
Jika arsitektur saat ini belum punya server-side trusted identity/role claim, JANGAN menyamarkan client gate sebagai secure. Implementasikan hanya jika backend supports it cleanly; jika tidak, dokumentasikan residual risk.

# PHASE 9 — REAL E2E
Wajib test:
- register/login flow bila real auth tersedia
- exam complete
- result persistence
- mistake capture
- retry
- package progress
- RLS cross-user negative cases
- forged score/result
- PvP integrity
- offline/personal-study mode bila fitur mendukung

Pisahkan unit/integration/browser/backend/security tests.

# PHASE 10 — ADVERSARIAL AUDIT
Serang:
- localStorage admin spoof
- token spoof/replay
- forged result
- owner ID substitution
- cross-user read/write
- XSS
- malicious LaTeX
- CSV formula injection
- duplicate submission
- timer abuse
- client manipulation
- bundle secret leakage
- BYOK exposure
- lazy chunk/auth boundary bugs

Fix high-value safe findings.

## ACCEPTANCE GATE
- all tests green
- typecheck green
- build green
- security tests green
- no answer-key leakage
- no cross-user data access under real backend auth/RLS
- no secret in client bundle
- no bundle-size regression beyond justified threshold
- critical CAT flow E2E verified
- residual risks explicitly reported

## ROLLBACK
Checkpoint first. Commit each stable phase. No force reset. No destructive schema/data migration without rollback/versioning.

## OUTPUT AKHIR
1. shipped features
2. tests and categories/counts
3. E2E/security results
4. build/bundle result
5. DB/API changes
6. security residual risks
7. performance measurements
8. deferred work
9. next highest-value sprint

STOP after scope completion. Do not invent extra features.
