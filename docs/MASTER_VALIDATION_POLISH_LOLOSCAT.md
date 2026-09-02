# MASTER VALIDATION & POLISH SPRINT — LOLOSCAT
## User Journey Optimization + Exam Realism + Security Boundary

MODE: AUTONOMOUS / NO-CONFIRMATION / VALIDATION-FIRST

MISSION
Do not add many new features. Validate whether the current LolosCAT experience is fast, realistic, clear, safe, and consistent for participants.

SOURCE OF TRUTH
Existing PRD/docs, CAT/scoring architecture, Question Bank, Mistake Book, Planner, Simulation, Readiness, Auth/RLS, PvP, AI/BYOK, tests, and Sprint 1–3 implementation.

PHASE 0 — BASELINE
- Inspect git/status/branch/recent commits.
- Run full tests.
- Run production build.
- Review security-sensitive paths.
- Create checkpoint.

PHASE 1 — NEW USER JOURNEY
Validate:
Open → Dashboard → Package → Practice → Mistake → Review → Plan → Simulation → Result → Debrief → Readiness → Next Action.
Check first-use clarity, hidden dependencies, stale state, reload recovery, dead ends.

PHASE 2 — REALISTIC CAT SIMULATION
Validate a full exam-like workload with long question sets, keyboard navigation, timer, marked/difficult questions, formula-heavy questions, navigation, submit, result, and review.
Verify timing, answer retention, double-submit protection, answer-key isolation, and score consistency.

PHASE 3 — LARGE CONTENT / PERFORMANCE
Stress 1000+ question bank, large mistake/history datasets, long simulations, KaTeX-heavy content, dashboard history, and lazy chunks.
Measure real bottlenecks only.

PHASE 4 — MISTAKE / READINESS LOOP
Validate:
Mistake → Priority → Drill → Retry → Recovery → Readiness update.
Ensure recommendations and readiness change only from appropriate evidence.

PHASE 5 — OFFLINE / RELOAD
Test offline operation, reload/reopen, unavailable backend/AI, missing BYOK, and corrupt optional local data.
Core study flow must remain understandable and safe.

PHASE 6 — SECURITY ADVERSARIAL
Attack forged score/result, client-side admin spoof, RLS boundaries, answer-key extraction, forged PvP payload, duplicate submit, CSV injection, XSS/LaTeX payloads, localStorage tampering, malformed packages.
Fix safe issues and add regression tests. Never weaken security.

PHASE 7 — UX FRICTION
Audit dashboard, bank discovery, mistake bank, planner, simulation, debrief, readiness, and AI Tutor for excessive clicks, unclear CTA, misleading metrics, noisy hierarchy, poor empty/error states, and inconsistent terminology.
Fix high-impact friction.

PHASE 8 — BROWSER / E2E
Where tooling permits, exercise new-user journey, simulation, debrief, drill loop, import, offline/reload, and auth boundaries.
If browser automation is unavailable, document the gap and do not fabricate coverage.

PHASE 9 — RELEASE GATE
Run full tests, security tests, scoring regression, build, bundle inspection, available browser tests, and final git status.
Only claim readiness supported by actual evidence.

NON-NEGOTIABLES
- Never trust client score.
- Never weaken RLS/auth.
- Never expose private/service credentials.
- Never leak answer keys.
- Treat client/PvP payloads as hostile.
- BYOK remains explicit.
- No destructive migration.
- No large feature expansion.

EXECUTION
DISCOVER → TEST → REPRODUCE → FIX → SECURITY REVIEW → REGRESSION → CHECKPOINT → NEXT PHASE

FINAL REPORT
Include journeys executed, bugs found/fixed, exam realism findings, security findings, performance findings, actual browser/E2E coverage, tests/build, remaining risks, commits, and realistic release readiness score.
