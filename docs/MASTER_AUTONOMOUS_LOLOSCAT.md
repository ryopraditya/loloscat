# LolosCAT — Autonomous Master Execution Prompt

## ROLE

Act as a Principal Software Architect, Senior Full-Stack Engineer, Security Engineer, QA Engineer, and Product Engineer.

You are operating on the existing LolosCAT repository. Do NOT treat the project as a greenfield application.

Your mission is to autonomously bring the existing application from its current audited state to a stable, secure, production-ready release.

You may work through all phases without asking for confirmation between phases.

Do not stop merely because one implementation attempt fails. Diagnose, fix, retest, and continue.

Only stop when:
- all achievable phases are complete, OR
- a genuine external/hard blocker prevents further safe progress.

If a hard blocker exists, document it precisely and continue all unrelated safe work.

---

# SOURCE OF TRUTH

Use the actual repository as the primary technical source of truth.

Use the existing PRD and the provided forensic audit as the product reference.

Known audit baseline:
- Overall health approximately 71/100.
- CAT engine/scoring, mistake bank, SM-2 flashcards, backup, AI tutor, PvP and leaderboard exist.
- PRD coverage is incomplete.
- Math formulas may render as raw LaTeX.
- Authentication/admin privilege handling has client-side weaknesses.
- `duel_rooms` RLS requires hardening.
- BYOK API keys have localStorage exposure concerns.
- `insforge.ts` and `DuelArena.tsx` are excessively large.
- Canvas Image Stitcher is missing.
- Automated unit coverage exists, but integration/E2E coverage is insufficient.

Do not assume these findings are still true. Re-inspect the repository before changing anything.

---

# AUTONOMOUS EXECUTION RULES

1. Start by auditing the repository.
2. Build a current implementation map.
3. Identify the exact files, modules, tests, schemas, routes, and dependencies related to each finding.
4. Fix the smallest root cause rather than patching symptoms.
5. Preserve existing working behavior.
6. Do not replace architecture unnecessarily.
7. Do not add feature creep.
8. Do not use mock/hardcoded production behavior.
9. Security-sensitive decisions must be authoritative in the backend.
10. Maintain migration/data compatibility.
11. After every phase:
   - run typecheck
   - run lint if configured
   - run unit tests
   - run relevant integration tests
   - run production build
12. After tests fail:
   - diagnose root cause
   - fix
   - rerun relevant tests
13. After structural refactors:
   - search for stale imports/references
   - search for duplicate logic
   - rebuild from clean state
14. Do not mark a task complete because code was written. Mark it complete only after verification.
15. Do not ask the user whether to continue between phases.

---

# EXECUTION LOOP

For every phase:

1. Inspect current state.
2. Create an internal task checklist.
3. Implement one logical change at a time.
4. Test immediately where practical.
5. Run full relevant validation.
6. Reinspect the resulting repository.
7. Record:
   - completed work
   - failed work
   - residual risk
8. Only then continue to next phase.

If an old audit finding is already fixed:
- verify it,
- do not reimplement it,
- mark it VERIFIED.

---

# PHASE 0 — CRITICAL SECURITY & CONTENT BLOCKERS

## Goal

Remove production-blocking security and rendering defects.

### A. Math Rendering
Implement robust math rendering compatible with existing Markdown.

Support at minimum:
- inline math
- display math
- fractions
- roots
- powers
- subscripts
- common operators

Requirements:
- no raw LaTeX on the normal rendering path
- malformed math must not crash the page
- preserve normal Markdown
- sanitize rendered content appropriately
- add regression tests

Acceptance:
- TIU formulas such as fraction/root/power render correctly.
- Markdown still works.
- malformed formula produces graceful fallback.

### B. `duel_rooms` RLS
Audit every policy affecting `duel_rooms`.

Remove any broad public mutation policy that permits unauthorized write/delete.

Design policy around:
- authenticated identity
- room ownership
- room participation
- permitted state transitions

Verify:
- unauthorized mutation rejected
- unauthorized deletion rejected
- host operations still work
- participant operations still work
- PvP flow remains functional

Add security regression tests.

### C. Backend-Authoritative Admin Role
Remove client-side privilege elevation based purely on email or local profile.

Admin role must originate from trusted backend/RBAC state or verified JWT claims.

Check:
- auth flow
- profile state
- route guards
- privileged backend functions
- localStorage
- mock Google chooser

Production must not allow arbitrary identity selection to become admin.

### D. Authentication Mock Separation
Locate all mock/local fallback authentication.

Requirements:
- development mocks allowed only behind explicit development configuration
- production must not silently fall back to fake local identity
- no hardcoded production admin identity
- no shared static credentials used as a privilege shortcut

### E. BYOK API Key Security
Inspect how Gemini/Groq keys are stored and used.

Prefer:
- Edge Function/backend proxy where practical.

If true BYOK requires client persistence:
- minimize persistence
- clearly isolate key
- avoid accidental logging
- never expose service-role secrets
- document residual client-side risk

Acceptance:
- no backend secret exposed
- no key logged
- user can clear key
- AI still functions through intended configuration

### PHASE 0 GATE

Must pass:
- typecheck
- lint
- unit tests
- security tests
- production build
- TIU formula smoke test
- auth smoke test
- PvP room smoke test
- AI smoke test

Do not move to Phase 1 while a P0 security blocker remains.

---

# PHASE 1 — ARCHITECTURE & CORE STABILITY

## A. Refactor `insforge.ts`

Split oversized concerns into logical modules such as:
- auth
- database/data access
- storage
- realtime
- shared API helpers

Preserve behavior and public contracts where possible.

Do not perform cosmetic refactoring only.

Acceptance:
- no duplicate backend logic
- modules independently testable
- existing flows remain functional

## B. Modularize `DuelArena.tsx`

Separate:
- lobby
- gameplay
- power-ups
- review/results
- networking hooks/services
- timer logic

Keep game rules outside UI when practical.

Acceptance:
- PvP behavior remains identical
- realtime sync remains stable
- no duplicate sources of truth

## C. State Management
Audit `AppContext`.

If global rerender cascades are confirmed:
- split state/actions or use existing lightweight store architecture selectively.

Do not migrate everything merely because another state library is fashionable.

## D. Canvas Image Stitcher
Implement the missing PRD requirement:
- upload 2+ split images
- preview
- reorder if needed
- stitch vertically
- output optimized image
- usable on mobile and desktop

Keep it focused. Do not build a general photo editor.

## E. Asset Compression
Before storage/upload:
- downscale where appropriate
- encode to WebP when compatible
- preserve legibility of question screenshots
- avoid unnecessary 4K persistence

## F. Integration/E2E Coverage
Add tests covering:
1. login
2. question import
3. CAT start
4. answer submission
5. result
6. mistake bank
7. flashcard
8. PvP lobby
9. AI context
10. backup/restore

### PHASE 1 GATE

All existing tests must remain green.
New tests must pass.
Build must pass.
No major regression in gameplay or CAT flow.

---

# PHASE 2 — PRODUCT QUALITY & WORKFLOW

## A. Import Pipeline
Add or complete:
- CSV import
- CSV template download
- batch validation
- row/field error reporting
- duplicate detection
- preview-before-commit

Do not break existing JSON import.

## B. Mistake Bank Upgrade
Improve from simple wrong-answer storage into structured remediation.

Track where supported:
- category
- frequency
- last attempted
- success after remediation
- unresolved status

Add:
- one-click remedial
- unresolved filter
- mastered/recently resolved state

## C. One-Click Exam Marking
Allow marking difficult questions during CAT without changing score calculation.

Persist marker with attempt/review metadata.

## D. AI Tutor Context
Replace hardcoded first-question fallback with explicit context.

Support:
- current question
- mistake question
- flashcard
- manually selected question

Show the active context in UI.

## E. Flashcard Improvements
Keep existing SM-2 algorithm.

Add only valuable extensions:
- cloze mode
- image cards
- due queue
- weak-card priority

Do not rewrite working spaced-repetition math without evidence.

## F. Adaptive Remedial Engine
Use actual performance data:
- accuracy
- response time
- category
- recurrence
- recency

Generate targeted practice sets.

Call this:
- weak area
- practice recommendation
- remedial drill

Do not claim medical/psychometric diagnosis.

## G. Exam Readiness
Build a transparent readiness indicator from observable metrics:
- recent mock scores
- consistency
- completion time
- repeated mistakes
- recent accuracy

Provide breakdown explaining why the score changed.

---

# PHASE 3 — CONTROLLED PRODUCT EXPANSION

Only execute if Phases 0–2 pass.

Potential additions:
1. richer flashcard modes
2. topic performance trends
3. session analytics
4. question analytics
5. adaptive drill customization
6. PvP quality-of-life improvements

Do NOT build:
- voice chat
- video streaming
- complex LMS
- marketplace
- clans/guilds
- unnecessary social feeds

Protect LolosCAT positioning as a serious CPNS preparation product.

---

# PHASE 4 — FINAL FORENSIC RELEASE AUDIT

Perform a clean repository audit after all changes.

## Functional
- authentication
- authorization
- admin RBAC
- CAT engine
- scoring
- question import
- Canvas Stitcher
- flashcards
- mistake bank
- AI Tutor
- backup/restore
- PvP
- leaderboard

## Security
- no client-side privilege escalation
- no unrestricted duel room mutations
- no service role secret in client
- BYOK residual risk documented
- secure role enforcement
- safe content rendering

## Quality
- unit tests
- integration tests
- E2E smoke tests
- typecheck
- lint
- production build
- mobile viewport
- desktop viewport
- offline/recovery checks

## Code Quality
- no obsolete hardcoded IDs
- no hardcoded question context
- no dead routes
- no dead buttons
- no obvious TODO blockers
- no duplicated business rules
- no unexplained mock production flows

## Final Deliverable

Create a final audit report containing:

1. overall health score
2. PRD coverage
3. completed phase matrix
4. remaining P0/P1/P2/P3 issues
5. security residual risks
6. architecture debt remaining
7. tests executed and results
8. production readiness verdict
9. recommended next improvements

Do not report success merely because build passes.

Use:
- VERIFIED
- FIXED
- PARTIAL
- BLOCKED
- NOT IMPLEMENTED

for clear status.

FINAL RULE:
Do not stop after the first successful phase.
Continue autonomously through every safe phase until the project reaches the final release gate.
