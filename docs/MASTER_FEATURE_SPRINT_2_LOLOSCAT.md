# MASTER FEATURE SPRINT 2 — LOLOSCAT
## Personal Study Intelligence + Mistake Intelligence + Readiness

MODE: AUTONOMOUS / SEQUENTIAL / NO-CONFIRMATION

## MISSION
Upgrade LolosCAT from feature-rich CAT preparation into a personalized preparation system:
LATIHAN → DIAGNOSIS → MISTAKE LOOP → STUDY PLAN → SIMULASI → READINESS → NEXT ACTION.

Use existing PRD, architecture, CAT engine, scoring, auth, RLS, PvP, AI, question bank, and existing tests as source of truth.

## PHASE ORDER

### Phase 0 — Baseline & Security Checkpoint
- Inspect branch/status/recent commits.
- Run full tests/build.
- Check current security-sensitive code paths.
- Create checkpoint.
- Record baseline.

### Phase 1 — Personal Study Intelligence
Build evidence-based study summary:
- readiness by subtest
- accuracy trend
- speed vs benchmark
- recent consistency
- weak subtopics
- mistake categories
- progress trend
- suggested next action
Rules:
- deterministic where possible
- explain why every recommendation exists
- never invent confidence/readiness values without evidence

### Phase 2 — Mistake Intelligence
Turn Mistake Book into a learning loop:
- repeated mistake detection
- cause trends
- unresolved vs improving mistakes
- priority score
- targeted retry
- concept review recommendation
- spacing/review signal
Preserve blind-answer mode and key isolation.

### Phase 3 — Adaptive Study Plan 2.0
Improve planner:
- daily/weekly targets
- adaptive workload
- weak-topic balancing
- review cadence
- practice vs simulation allocation
- completion tracking
Do not generate impossible schedules or fake progress.

### Phase 4 — Readiness Dashboard
Build transparent exam-readiness view:
- per-subtest readiness
- passing-grade distance
- weak areas
- speed readiness
- consistency
- recent simulation evidence
- clear “what to do next”
Never market prediction as certainty.
Label evidence limitations.

### Phase 5 — Simulation CAT 2.0
Polish realistic CAT experience:
- keyboard navigation
- timer warnings
- question navigation
- marked/difficult states
- anti-double-submit
- formula rendering
- result review
- performance breakdown
Maintain scoring integrity and answer-key isolation.

### Phase 6 — Question Quality Pipeline
Expand content QA:
- malformed items
- missing explanations
- duplicate/similar items
- invalid LaTeX
- invalid scoring metadata
- suspicious answer patterns
- import validation
Add teacher/admin-friendly remediation without weakening package integrity.

### Phase 7 — Security & SaaS Boundary Review
Re-audit:
- client-side trust assumptions
- admin gating
- RLS
- score recomputation
- PvP payload trust
- BYOK storage
- secret exposure
- localStorage usage
Do not solve security by weakening functionality.
If a security issue remains, document it clearly and add compensating controls when safe.

### Phase 8 — Real-World Validation
Test realistic journeys:
- new learner → study dashboard → drill → mistakes → retry
- study plan → practice → progress update
- full simulation → scoring → review
- package import → QA → duplicate detection
- offline/local operation
- backend online/offline boundaries
Use browser E2E/device tests when actually available.

### Phase 9 — Final Gate
Run:
- all tests
- build
- security regression
- CAT scoring regression
- RLS tests where environment permits
- final production bundle inspection
- git status
- final adversarial review
Create final checkpoint.

## SECURITY NON-NEGOTIABLES
- Never trust client-provided score.
- Never expose answer keys/explanations before allowed state.
- Never place service-role/private credentials in frontend.
- Never weaken RLS to make a feature work.
- Treat PvP payloads as hostile.
- Never claim live-backend verification if only mocked/local tests ran.
- BYOK behavior must remain explicit and understandable.
- Do not silently broaden admin privileges.

## EXECUTION LOOP
DISCOVER → IMPLEMENT → TEST → SECURITY REVIEW → FIX → REGRESSION → CHECKPOINT → NEXT PHASE

No confirmation requests.
Continue automatically until completion or an unavoidable technical blocker.

## FINAL REPORT
Include:
- phase status
- features added
- analytics/readiness logic
- security changes
- tests/build results
- browser/E2E verification actually performed
- residual risks
- external dependencies
- commits/checkpoints
- realistic readiness score
