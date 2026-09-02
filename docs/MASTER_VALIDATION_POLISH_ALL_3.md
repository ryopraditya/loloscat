# MASTER VALIDATION & POLISH ORCHESTRATOR — ALL 3 APPS

This is orchestration only. Never mix codebases.

ORDER
1. MariMain
2. Ruang Hitung
3. LolosCAT

APP-SPECIFIC SOURCE FILES
- MASTER_VALIDATION_POLISH_MARIMAIN.md
- MASTER_VALIDATION_POLISH_RUANG_HITUNG.md
- MASTER_VALIDATION_POLISH_LOLOSCAT.md

GLOBAL MISSION
Validate real-world reliability before another major feature expansion.

GLOBAL RULES
- No feature creep.
- Independent Git checkpoint per repository.
- Never destroy unrelated work/data.
- Test before and after each meaningful fix.
- Distinguish unit/integration from real browser/device/multi-device E2E.
- Never fabricate test results.
- Fix critical issues before proceeding.
- Preserve existing product loops and UX.
- Do not declare enterprise-grade solely from green unit tests.

EXECUTION
Complete MariMain validation and final gate.
Then complete Ruang Hitung validation and final gate.
Then complete LolosCAT validation and final gate.
Do not merge repositories or copy code blindly.

FINAL CONSOLIDATED REPORT
For each app include:
- scenarios tested
- issues found/fixed
- tests/build
- actual browser/device/E2E coverage
- remaining risks
- Git commits
- realistic readiness score

Then provide:
- top systemic issues across the three apps
- which app is most ready for real users
- which app needs the next engineering sprint most urgently
