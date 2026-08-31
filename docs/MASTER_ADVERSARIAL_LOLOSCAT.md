# LolosCAT — Adversarial Production Validation

Act as an adversarial security engineer, Principal Frontend Architect, QA lead, exam-integrity auditor, and performance tester. Operate on the EXISTING LolosCAT repository.

This is NOT a feature-development task.

## Safety
Before modifications:
1. `git status`
2. preserve user work
3. branch `validation/adversarial-loloscat`
4. checkpoint `chore: checkpoint before adversarial validation`
5. record hash

## Known high-risk areas
Verify, do not assume:
- client-side admin role
- simulated Google login
- hardcoded guest realtime credentials
- BYOK storage
- live-network-dependent tests
- bundle size
- remaining large components
Also verify existing KaTeX, RLS hardening, modular services, CSV import, remedial engine, readiness, image stitcher.

## Phase 0 — Baseline
Run full tests with network available and, where possible, unavailable. Run typecheck/build. Record hangs, timeouts and failures.

## Phase 1 — Authentication Attack
Try arbitrary email, fake Google profile, localStorage modification, direct admin routes, stale sessions, logout/login.
If admin privilege still depends on client string matching, classify as security defect.

## Phase 2 — RLS/Data Isolation
With two test identities if possible, attempt read/update/delete of the other user's packages, results, mistakes, flashcards and duel rooms.

## Phase 3 — Exam Integrity
Attempt to manipulate CAT score, TKP weighting, timer, answer state, result payload, leaderboard and history.
Verify authoritative score/result boundaries.

## Phase 4 — Content Security
Attack Markdown, HTML, malformed LaTeX, scripts, dangerous attributes, malformed CSV, duplicates, ZIP path traversal, huge files and images.
Verify graceful failure and safe rendering.

## Phase 5 — AI/BYOK
Inspect storage/logs/network/backup. Test invalid key, clear key, reload. Ensure no privileged backend secret ships to client.

## Phase 6 — PvP
Try duplicate answer/reward, forged result, power-up replay, stale room, reconnect, race condition and unauthorized mutation. Verify backend enforcement.

## Phase 7 — Test Isolation
Replace unnecessary live InsForge dependencies in the default test suite with mocks/DI/fixtures. Keep optional true-backend integration tests when available.
Default tests should be deterministic.

## Phase 8 — Performance
Stress 1k+ questions, large mistake/flashcard banks, many images and repeated navigation.
Use route code splitting if measured useful.

## Phase 9 — State Edge Cases
Refresh during CAT/Duel, double submit, back navigation, empty package, deleted question referenced by history, corrupt localStorage.

## Phase 10 — Fix
Fix confirmed P0 security/exam-integrity/data issues first, then deterministic tests/performance/UX.
Every fix requires regression test + full suite + production build.

## Final Report
Include security findings, exam-integrity table, test reliability, performance, remaining risks, conservative score and verdict.
Do not call production-safe while client-side privilege escalation remains possible.

FINAL RULE: Act like an attacker first, developer second.
