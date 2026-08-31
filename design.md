# LolosCAT — UI/UX Design Reference

## 0. Purpose

This document defines the UI/UX direction for **LolosCAT**.

The reference is inspired by the product experience and information architecture visible on **AYOCPNS (ayocpns.com)**, while LolosCAT remains its own product with its own brand identity, feature set, and desktop-first workflow.

The goal is explicitly **not** to make LolosCAT look like an AI-generated dashboard. The UI should feel like a real Indonesian exam-preparation product that has evolved around actual learner behavior.

Reference product characteristics observed from AYOCPNS:
- Learning content is organized around a clear study journey.
- Try Out / CAT simulation is treated as a core activity, not a secondary utility.
- Drilling is focused on weak subtopics instead of random question volume.
- Evaluation connects performance data to the next learning action.
- Progress, ranking, time spent, weak areas, and review are shown as practical learning signals.
- Different learning formats coexist: material, video, try out, drilling, evaluation, and planning.
- The visual language prioritizes usable product UI over decorative marketing UI.

Source reference: https://ayocpns.com/

---

# 1. Product UX Philosophy

LolosCAT should feel like:

> **A serious CPNS study workspace built by people who understand how candidates actually prepare for the exam.**

Not:
- a generic SaaS admin dashboard
- a generic AI dashboard
- a visual portfolio website
- a government legacy interface
- a collection of unrelated screens

Core UX loop:

**Learn → Practice → Make Mistakes → Diagnose Weakness → Drill → Simulate → Evaluate → Repeat**

Every major screen should help the user continue this loop.

The product should answer one question at all times:

> **"What should I study or practice next?"**

---

# 2. Primary Product Structure

Use a learning-oriented information architecture similar to the proven CPNS learning flow:

## HOME
- Dashboard
- Continue Learning
- Today's Priorities
- Recent Activity

## STUDY
- Materi
- Latihan Soal
- Drill Topik
- Mistake Bank
- Flashcards SKB

## EXAM
- Simulasi CAT
- Try Out
- Riwayat Ujian
- Hasil & Evaluasi

## CONTENT TOOLS
- Bank Soal
- Import JSON
- Image Stitcher

## ASSISTANT
- AI Tutor

## SYSTEM
- Backup / Export
- Settings

Do not expose every technical capability with equal visual importance.

The user's learning workflow must always take priority over administration.

---

# 3. Dashboard Direction

The dashboard should borrow the **action-oriented** philosophy of modern CPNS learning platforms.

AYOCPNS emphasizes learning progression, weak-area identification, drilling, evaluation, and study planning rather than only displaying aggregate statistics. LolosCAT should adopt the same UX principle while tailoring it to a personal workspace. 

## Dashboard hierarchy

### A. Greeting / context

Keep it compact.

Example:

**Selamat datang kembali**

Persiapan Arsiparis Ahli Pertama · Target SKD 550

Do not use exaggerated motivational copy.

### B. Continue Learning

This should be the first meaningful action.

Example:

CONTINUE LEARNING

**TWK — UUD 1945**
20 soal · 12 menit tersisa
Akurasi terakhir 68%

[ LANJUTKAN ]

### C. Today's priorities

Display 2–4 things that matter today.

Example:

TODAY
- 8 flashcards jatuh tempo
- 12 soal Mistake Bank belum selesai
- Drill TKP — Integritas
- 1 simulasi CAT belum dikerjakan minggu ini

### D. Progress toward target

Use a practical score card.

**SKD TARGET**

472 / 550

Progress indicator

Do not use a giant decorative circular gauge unless it conveys real information.

### E. Weak Areas

This is one of the most important dashboard modules.

Example:

WEAK AREAS

TWK — UUD 1945      61%   [ DRILL ]
TKP — Integritas     64%   [ DRILL ]
SKB — Retensi Arsip  69%   [ REVIEW ]

### F. Recent performance

Show score trend over time, similar to a study-report concept rather than a business analytics dashboard.

Use:
- recent score
- accuracy
- average time/question
- improvement

Avoid excessive charts.

---

# 4. Study-first Visual Hierarchy

The visual hierarchy should reflect the hierarchy of learning importance.

Priority 1:
- current learning action
- current question
- current flashcard
- current exam timer

Priority 2:
- progress
- weak topics
- score
- due reviews

Priority 3:
- history
- metadata
- system information

Do not allow low-priority metadata to visually compete with primary actions.

---

# 5. Learning Cards

Cards should behave like real product surfaces, not decorative containers.

Use cards for:
- a study task
- a learning module
- a result summary
- a weak topic
- a deck
- an exam package

Do NOT put every small piece of information into a separate card.

Preferred pattern:

Title
Short contextual information
Progress/status
One primary action

Avoid:
- card inside card inside card
- excessive radius
- oversized shadows
- floating glass effects

---

# 6. Drill Experience

AYOCPNS treats drilling as a purposeful method to attack weak areas. LolosCAT should adopt that same concept.

Drill screen should begin with:

**DRILL TOPIK**

Pilih bagian yang ingin diperbaiki.

Filters:
- Category
- Subtopic
- Difficulty
- Number of questions
- Time limit

Then show a contextual recommendation:

RECOMMENDED FOR YOU

TKP — Integritas
Previous accuracy: 64%
Recommended: 20 questions

[ MULAI DRILL ]

The user should feel that the system is helping them improve a weakness, not merely generating a random quiz.

---

# 7. Mistake Bank UX

Mistake Bank should be positioned as a learning feature, not a database.

Top summary:

**MISTAKE BANK**
42 soal belum dikuasai

Then identify:

MOST FREQUENT MISTAKES

1. UUD 1945 — 8 mistakes
2. Integritas — 6 mistakes
3. Arsip Dinamis — 5 mistakes

Primary CTA:

[ START REMEDIAL ]

Secondary:

[ REVIEW ALL ]

The product should automatically connect mistakes to the recommended next drill.

---

# 8. CAT / Try Out Experience

The CAT experience should borrow the practical, exam-centered interaction philosophy of CPNS platforms like AYOCPNS:
- clear timer
- clear passing-grade context
- familiar navigation
- direct question answering
- clear result after completion

The CAT screen should be more functional than decorative.

## Layout

Desktop three-zone composition:

LEFT / MAIN
- Question
- Image or passage
- Answer options

RIGHT
- Countdown timer
- Question navigator
- Answer state legend

BOTTOM
- Previous
- Mark uncertain
- Next

Do not introduce animations that slow down navigation.

Target feeling:

**"I am inside an exam system."**

---

# 9. Question Navigator States

Use a restrained state language.

Unanswered:
- neutral surface
- neutral border

Answered:
- primary brand color

Marked uncertain:
- muted gold

Current:
- strongest contrast
- clear border or active indicator

Do not use a rainbow of colors.

The state should be understandable in under one second.

---

# 10. Results Experience

Results should not stop at displaying a score.

AYOCPNS emphasizes evaluation, weak-topic identification, time performance, and progress. LolosCAT should implement the same conceptual loop at a personal level. 

Result structure:

## SCORE

428 / target 550

## BREAKDOWN

TWK
110 · 73%

TIU
125 · 82%

TKP
193 · 77%

## PERFORMANCE

Average time/question
Accuracy
Questions answered
Mistakes

## TOP WEAK AREAS

1. TWK — UUD 1945
2. TKP — Integritas
3. TIU — Figural

## NEXT ACTION

[ DRILL WEAK TOPICS ]

[ REVIEW MISTAKES ]

[ TRY AGAIN ]

Do not make the result screen a dead end.

---

# 11. Flashcards / SKB Arsiparis

The flashcard module should use the same focused learning behavior found in modern study products.

Deck list:

**UU 43/2009**
38 cards · 7 due today · 72% mastery

[ STUDY NOW ]

Study mode:

QUESTION

Apa yang dimaksud dengan arsip dinamis?

[ TAMPILKAN JAWABAN ]

After reveal:

[ SULIT ] [ CUKUP ] [ MUDAH ]

The UI should be calm and focused.

Avoid gamification that is unrelated to actual memory improvement.

---

# 12. Planning UX

AYOCPNS includes a planner concept with board, table, and calendar views, task priorities, progress, and overdue items. LolosCAT does not need to copy the breadth of that planner, but the UX principle is valuable. 

Use a lightweight personal study plan:

TODAY

□ Review TWK — Pancasila
□ Drill TIU — Deret Angka
□ 20 Flashcards SKB
□ 1 CAT Simulation

Status examples:
- Today
- Upcoming
- Completed
- Overdue

Avoid turning LolosCAT into a full project-management application.

The planner exists to support exam preparation.

---

# 13. Import JSON UX

Technical functionality should remain, but the experience should look like a product feature rather than a developer tool.

Workflow:

01 Upload
↓
02 Validate
↓
03 Preview
↓
04 Import

Validation summary:

✓ 110 questions detected
✓ Answer keys valid
✓ Schema valid
⚠ 4 questions contain images

Primary action only when validation succeeds.

---

# 14. Image Stitcher UX

This is a specialized utility and should remain visually practical.

Workflow:

SOURCE A
+
SOURCE B
↓
PREVIEW
↓
ADJUST
↓
SAVE

Main screen should visually prioritize the stitched result.

Controls should be compact and understandable.

Do not turn the component into a full graphic design editor.

---

# 15. AI Tutor UX

The AI Tutor should feel like a study assistant, not a developer configuration screen.

Primary interface:

AI TUTOR

Question context

[ Jelaskan soal ]
[ Analisis opsi ]
[ Buat analogi ]
[ Ringkas regulasi ]

API provider and API key configuration should live in Settings.

The user should not see API infrastructure as the main experience.

---

# 16. Navigation Philosophy

Use a persistent desktop sidebar.

Recommended grouping:

STUDY
Dashboard
Latihan Soal
Drill Topik
Mistake Bank
Flashcards

EXAM
Simulasi CAT
Riwayat Ujian

CONTENT
Bank Soal
Import JSON
Image Stitcher

TOOLS
AI Tutor
Backup
Settings

The active navigation item must be unmistakable but restrained.

Do not overuse icons. Use icons as recognition aids, not decoration.

---

# 17. Typography

Keep a product-like typographic system.

Recommended:

Headings:
IBM Plex Sans

Body:
DM Sans

Numeric / Exam data:
JetBrains Mono

Principles:
- compact headings
- highly readable body text
- strong numeric hierarchy
- avoid enormous hero typography inside the application

Use large typography for important numbers such as score or countdown, not for every page title.

---

# 18. Color System

Maintain the existing LolosCAT identity but make its use more functional.

Primary:
Deep navy

Secondary:
White / light neutral gray

Accent:
Muted gold

Danger:
Restrained red

Success:
Restrained green

The interface should remain mostly neutral.

Accent colors should communicate status or hierarchy rather than decorate the page.

---

# 19. Border / Radius / Shadow Rules

Preferred:
- 1px borders
- subtle surface separation
- small or medium corner radius
- minimal shadows

Avoid:
- giant rounded cards
- 20px+ radius everywhere
- floating cards with heavy shadows
- glassmorphism
- gradients

The resulting UI should resemble a mature web application, not a concept mockup.

---

# 20. Tables

Tables are appropriate for:
- Question Bank
- Mistake Bank
- Exam History
- Backup History

Use dense but readable rows.

Every table must provide:
- clear column hierarchy
- readable status
- obvious row action
- filtering or search when needed

Avoid excessive pill-shaped UI inside tables.

---

# 21. Empty States

Empty states should teach the next action.

Bad:

"No data."

Good:

**Belum ada mistake**

Kerjakan latihan untuk mulai membangun Mistake Bank.

[ MULAI LATIHAN ]

Every meaningful empty state should have one clear next action.

---

# 22. Loading / Error / Success States

Use realistic application feedback.

Loading:
- skeleton where possible
- avoid full-screen spinners for simple requests

Success:
- concise confirmation
- explain what happened

Error:
- human-readable reason
- recovery action

Example:

"Import gagal karena 4 soal tidak memiliki answer key."

[ LIHAT DETAIL ]

---

# 23. Real Product Feel

This is a major requirement.

Do not make every screen perfectly symmetrical.

Real products have:
- different information densities
- practical tables
- compact controls
- contextual actions
- useful whitespace
- repeated patterns
- real states
- realistic numbers
- clear edge cases

The goal is to simulate a mature product, not a design-system showcase.

Use realistic Indonesian CPNS content terminology throughout the interface.

Examples:
- Try Out
- Drill
- Pembahasan
- Mistake Bank
- Passing Grade
- Waktu Pengerjaan
- Soal Belum Dijawab
- Ragu-ragu
- Topik Lemah
- Review Ulang
- Flashcards
- SKB Arsiparis

---

# 24. Responsive Strategy

LolosCAT is desktop-first.

Primary target:
1280px–1920px laptop/desktop screens.

Secondary:
1024px tablet-sized browser width.

Do not optimize the exam simulator for mobile first.

When viewport shrinks:
- reduce spacing
- collapse secondary panels where appropriate
- preserve question readability
- preserve timer visibility
- preserve question navigator usability

The CAT screen must remain functional at all times.

---

# 25. Anti-AI Design Rules

This section is mandatory.

Do NOT:
- create excessive dashboard cards
- use gradients just because they look modern
- use purple/blue AI-style backgrounds
- use giant decorative icons
- use floating glass panels
- use excessive rounded pills
- put a chart on every page
- make every module look identical
- use giant headings with little actual content
- overuse animated counters
- add decorative illustrations without product value
- make every button look like a CTA
- turn simple tables into card grids

Prefer:
- dense practical information
- meaningful hierarchy
- clear actions
- restrained color
- real-world product conventions
- familiar CPNS learning patterns
- functional repetition
- purposeful whitespace

---

# 26. Stitch Implementation Instructions

When generating or refining LolosCAT in Stitch:

1. Preserve the current LolosCAT branding.
2. Preserve existing feature architecture.
3. Preserve the desktop-first CAT simulator structure.
4. Refine hierarchy instead of replacing everything.
5. Use AYOCPNS as a UX reference for learning flow and product behavior, not as a visual clone.
6. Introduce stronger "next action" patterns.
7. Connect scores to weak areas and weak areas to drilling.
8. Connect mistakes to remedial practice.
9. Connect flashcard due items to daily study priorities.
10. Keep technical features visually secondary to learning outcomes.
11. Make every page feel like it belongs to one mature application.
12. Prefer realistic product UI over spectacular concept UI.

---

# 27. Final Product Personality

LolosCAT should feel:

**Practical**

**Focused**

**Serious**

**Trustworthy**

**Efficient**

**Study-oriented**

The user should open LolosCAT and immediately understand:

1. Where I am.
2. How prepared I am.
3. What I should study now.
4. What I am weak at.
5. What I should do next.

That is the core UX benchmark for every future screen.
