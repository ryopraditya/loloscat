# MASTER FEATURE SPRINT 2 — ALL THREE APPS
## MariMain + Ruang Hitung + LolosCAT

This file is the orchestration roadmap.
DO NOT mix codebases.
Each repository must execute its own app-specific master sprint file.

ORDER:
1. MariMain — Teacher Insight 2.0
2. Ruang Hitung — Learning Loop 2.0
3. LolosCAT — Personal Study Intelligence

GLOBAL RULES:
- Each app gets independent Git checkpoints.
- Never copy implementation blindly between repositories.
- Never destroy unrelated work/data.
- Run app-specific tests/build after each phase.
- Never claim E2E/device/live-backend verification unless actually executed.
- No feature creep outside each app's sprint.
- Prefer deterministic, evidence-based intelligence.
- Preserve offline/local-first behavior where already established.
- Finish one app's sprint and final gate before moving to the next.

APP-SPECIFIC SOURCE OF TRUTH:
- MariMain: MASTER_FEATURE_SPRINT_2_MARIMAIN.md
- Ruang Hitung: MASTER_FEATURE_SPRINT_2_RUANG_HITUNG.md
- LolosCAT: MASTER_FEATURE_SPRINT_2_LOLOSCAT.md

Execute each file autonomously, sequentially, with no confirmation prompts.
At the end produce one consolidated report with:
- phase completion
- tests/builds
- major features
- security/data risks
- Git commits
- realistic readiness assessment per app.
