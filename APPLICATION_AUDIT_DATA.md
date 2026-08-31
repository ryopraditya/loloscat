# APPLICATION DATA EXTRACTION — FULL AUDIT PACKAGE
**Project:** LolosCAT (Workspace Persiapan CPNS Formasi Arsiparis Ahli Pertama & Simulasi CAT Standar BKN)  
**Extraction Date:** 2026-08-19  
**Audit Target:** `d:\DEVELOPMENT\LolosCAT`  
**Purpose:** Comprehensive Technical, Architectural, Security, QA, and UX Audit Data Package for AI Principal Engineer & Security/QA Auditor Evaluation.

---

## 1. PROJECT OVERVIEW

### Core Summary
* **Application Name:** LolosCAT (`lolos-cat` in `package.json`)
* **Purpose:** Personal desktop-first study workspace designed for candidates preparing for the Indonesian CPNS (Civil Servant Selection) examination, specializing in the **Arsiparis Ahli Pertama** (First Expert Archivist) role and **SKD** (Seleksi Kompetensi Dasar: TWK, TIU, TKP). Built with a zero-cost architecture utilizing Insforge Free Tier (PostgreSQL BaaS, Auth, Storage) and BYOK (Bring-Your-Own-Key) LLM APIs (Google Gemini Free Tier / Groq Cloud).
* **Platform:** Web Application (Desktop-first responsive design, optimized for widescreen study/laptop simulation)
* **Framework:** React 18.3.1 with Vite 6.1.0
* **Programming Language:** TypeScript ~5.7.2 (JSX/TSX, ES2020 target)
* **Build System:** Vite 6.1.0 (`@vitejs/plugin-react` v4.3.4), `tsc`
* **Package Manager:** npm (`package.json`, `package-lock.json`)
* **Database:** Dual Architecture:
  1. *Remote Cloud:* PostgreSQL via Insforge BaaS (PostgREST SDK `@insforge/sdk` v1.5.2)
  2. *Client Fallback:* Browser `localStorage` (Offline-First synchronizing state)
* **Backend:** Insforge BaaS (Base URL: `https://ru9rqeak.ap-southeast.insforge.app`, PostgreSQL DB, Auth, Storage bucket `exam-assets`)
* **Authentication:** Insforge Auth (`@insforge/sdk`) + Client-Side Simulated Google Profile Onboarding + LocalStorage Offline Session.
* **APIs Used:**
  1. Insforge SDK PostgREST REST API
  2. Google Gemini Generative Language REST API (`https://generativelanguage.googleapis.com/v1beta/models/...`)
  3. Groq Cloud Chat Completions API (`https://api.groq.com/openai/v1/chat/completions`)
* **Third-Party Services:** Insforge Cloud, Google AI Studio (Gemini API), Groq Cloud API, Google Fonts CDN (IBM Plex Sans, DM Sans, JetBrains Mono, Material Symbols Outlined), TestSprite (MCP automated E2E testing).
* **State Management:** React Context API (`AuthContext`, `AppContext`, `ThemeContext`) persisted to `localStorage`.
* **Navigation System:** React Router DOM v6.28.2 (`BrowserRouter`, `Routes`, `Route`, `useNavigate`, `useLocation`, `NavLink`).
* **UI Framework & Styling:** Tailwind CSS v3.4.17 with PostCSS v8.5.2, `clsx` v2.1.1, `tailwind-merge` v3.0.1, `lucide-react` v0.475.0, Google Material Symbols Outlined.
* **Architecture Pattern:** Feature/Page-based Component Architecture + Dual-layer Data Repository (`lib/insforge.ts`) + BYOK AI Service (`lib/ai.ts`) + Syllabus Domain Model (`lib/syllabus.ts`) + Offline-first LocalStorage fallback.
* **Design System:** Custom Academic Light & Study Dark Design System defined via CSS custom properties in `src/index.css` and `tailwind.config.js`, with semantic learning state colors (`state-neutral`, `state-in-progress`, `state-mastered`, `state-review`, `state-mistake`).
* **Environment:** Development via Vite dev server (port 3000), Deployment target Vercel (`vercel.json` SPA rewrites).

### Technology Stack Table

| Area | Teknologi | Versi | Status |
| ---- | --------- | ----- | ------ |
| Frontend Core | React | 18.3.1 | Active / Implemented |
| DOM Renderer | React DOM | 18.3.1 | Active / Implemented |
| Language | TypeScript | 5.7.2 | Active / Strict Mode Off (`strict: false`) |
| Build Tool | Vite | 6.1.0 | Active / Implemented |
| Bundler Plugin | @vitejs/plugin-react | 4.3.4 | Active / Implemented |
| Routing | react-router-dom | 6.28.2 | Active / Implemented (13 routes) |
| Styling Core | Tailwind CSS | 3.4.17 | Active / Implemented |
| CSS Processing | PostCSS + Autoprefixer | 8.5.2 / 10.4.20 | Active / Implemented |
| Class Utilities | clsx + tailwind-merge | 2.1.1 / 3.0.1 | Active / Implemented |
| Icons | Google Material Symbols + lucide-react | Outlined / 0.475.0 | Active / Implemented |
| Typography CDN | Google Fonts (IBM Plex, DM Sans, JetBrains Mono) | Latest | Active / Implemented in `index.html` |
| Backend BaaS | Insforge (`@insforge/sdk`) | 1.5.2 | Active (Connected: `ru9rqeak.ap-southeast.insforge.app`) |
| Database Engine | PostgreSQL (via Insforge) | Postgres 15+ | Schema DDL created (`insforge_schema.sql`) & Seeded |
| Client Storage | Browser LocalStorage | HTML5 Standard | Active / Offline-First Layer |
| AI Integration | Google Gemini API (BYOK) | v1beta REST | Active (Gemini 3.7 Flash, 3.6, 2.5, 2.0) |
| AI Alternative | Groq Cloud API (BYOK) | OpenAI v1 compatible | Active (Qwen 3.6 27B, Llama 3.3 70B, MiniMax) |
| File Storage | Insforge Storage Bucket (`exam-assets`) | S3-compatible | Active / Implemented |
| E2E QA Testing | TestSprite MCP | Latest | Active (6 automated tests passed) |
| Deployment Config | Vercel | Single-Page App | Active (`vercel.json`) |

---

## 2. PROJECT STRUCTURE

### File Hierarchy

```text
d:\DEVELOPMENT\LolosCAT/
├── .agents/
│   └── skills/
│       ├── testsprite-onboard/
│       │   └── SKILL.md
│       └── testsprite-verify/
│           └── SKILL.md
├── .env                              # Active env configuration (contains keys)
├── .env.example                      # Example template for environment variables
├── .env.local                        # Local override env file
├── .gitignore                        # Git exclusion rules
├── .insforge/
│   └── project.json                  # Insforge project identifier and credentials
├── AGENTS.md                         # Agent workspace guide and backend specs
├── design.md                         # UI/UX design specifications (inspired by AYOCPNS)
├── dist/                             # Compiled production build output
├── index.html                        # HTML entry point, Google Fonts, Root div
├── insforge_schema.sql               # Full PostgreSQL DDL (6 tables, indexes, RLS)
├── node_modules/                     # Installed npm packages
├── package.json                      # Project dependencies and npm scripts
├── package-lock.json                 # Lockfile for exact dependency tree
├── postcss.config.js                 # PostCSS configuration for Tailwind
├── prd_lolosCAT.md                   # Product Requirements Document v1.0.0
├── ref_json/
│   └── drill_1.json                  # Sample 20-question comprehensive drill JSON
├── reference_ui/                     # Reference screenshots & HTML mockups
│   ├── ai_tutor_loloscat/
│   ├── dashboard_loloscat/
│   ├── flashcards_loloscat/
│   ├── image_stitcher_loloscat/
│   ├── import_questions_loloscat/
│   ├── loloscat_focus/
│   ├── mistake_bank_loloscat/
│   ├── simulasi_cat_loloscat/
│   └── study_uu_43_2009_loloscat/
├── seed_insforge.sql                 # SQL seed data for tables and initial questions
├── src/
│   ├── App.tsx                       # Root React component, Router, MainApp layout
│   ├── index.css                     # Base styling, color tokens (Light/Dark), tables
│   ├── main.tsx                      # Entry point mounting App to #root
│   ├── vite-env.d.ts                 # Vite client type definitions
│   ├── components/
│   │   ├── AuthModal.tsx             # Modal for Login, Register, Quick Google Sign-In
│   │   ├── MarkdownRenderer.tsx      # Custom Markdown & LaTeX symbol parser
│   │   └── layout/
│   │       ├── Header.tsx            # Top header (Role, Theme toggle, Profile menu)
│   │       └── Sidebar.tsx           # Fixed 260px navigation sidebar with dynamic badges
│   ├── context/
│   │   ├── AppContext.tsx            # Core application state, exam engine, CRUD operations
│   │   ├── AuthContext.tsx           # Authentication state, session check, Insforge config
│   │   └── ThemeContext.tsx          # Light/Dark/System theme provider & storage
│   ├── lib/
│   │   ├── ai.ts                     # BYOK AI integration (Gemini & Groq), multi-model fallback
│   │   ├── insforge.ts               # Insforge SDK client, DB queries, Storage upload, LocalStorage
│   │   ├── mockData.ts               # Initial seed data for packages, cards, mistakes, results
│   │   └── syllabus.ts               # Sang Tutor 4-Chapter 18-Subchapter syllabus tree
│   ├── pages/
│   │   ├── AITutor.tsx               # AI study assistant chat interface with prefill templates
│   │   ├── BankSoal.tsx              # Question & package management with role-based gating
│   │   ├── Dashboard.tsx             # Study dashboard, priorities, weak topics, metrics
│   │   ├── Flashcards.tsx            # Spaced repetition deck overview for SKB Arsiparis
│   │   ├── FlashcardStudy.tsx        # Interactive flashcard review & SM-2 difficulty rating
│   │   ├── ImageStitcher.tsx         # Canvas dual-image stitching & WebP upload tool
│   │   ├── ImportQuestions.tsx       # JSON validator, template downloader, package creator
│   │   ├── Latihan.tsx               # Structured learning module & sub-chapter progress
│   │   ├── Login.tsx                 # Full login page with Google simulation & onboarding modal
│   │   ├── MistakeBank.tsx           # Error repository, filtering, and remedial drill runner
│   │   ├── RiwayatUjian.tsx          # Historical CAT exam results and pass/fail summary
│   │   ├── Settings.tsx              # Theme mode, Insforge config, AI BYOK, JSON backup/restore
│   │   └── SimulasiCAT.tsx           # CAT exam simulator (110 min, scoring, grid nav, result modal)
│   └── types/
│       └── index.ts                  # Shared TypeScript interfaces & types
├── tailwind.config.js                # Tailwind theme extensions, custom color palette
├── testsprite_tests/                 # TestSprite test plans, execution reports, PRD JSON
│   ├── standard_prd.json
│   ├── testsprite_frontend_test_plan.json
│   ├── testsprite-mcp-test-report.html
│   ├── testsprite-mcp-test-report.md
│   └── tmp/
├── tsconfig.json                     # TypeScript compiler options
├── tsconfig.node.json                # TypeScript node environment configuration
└── vercel.json                       # Vercel deployment SPA rewrites
```

### Folder Roles and Functions
* `src/context/`: Manages global application state split across Authentication (`AuthContext`), Domain Data & CAT Exam Operations (`AppContext`), and Visual Theming (`ThemeContext`).
* `src/lib/`: Houses pure business logic, external SDK integrations (`insforge.ts`, `ai.ts`), static syllabus configuration (`syllabus.ts`), and baseline seed data (`mockData.ts`).
* `src/pages/`: Contains all 13 view components representing the application's screens.
* `src/components/layout/`: Holds the persistent global layout elements (`Sidebar` and `Header`).
* `src/types/`: Central type definitions contract ensuring type safety across DB entities, exam states, and AI configurations.
* `reference_ui/`: Static prototypes and design references used during initial UI alignment with AYOCPNS design specifications.
* `testsprite_tests/`: Automated end-to-end testing suite validating functional requirements (FR-001 through FR-009).

---

## 3. FEATURE INVENTORY

### Feature Verification Matrix

| Feature | Implemented | Partial | Planned Only | File/Location | Notes |
| ------- | :---------: | :-----: | :----------: | ------------- | ----- |
| **Core: CAT BKN Exam Engine** | [x] | [ ] | [ ] | `src/pages/SimulasiCAT.tsx`, `src/context/AppContext.tsx` | Complete 110-min countdown timer, TWK/TIU/TKP scoring formulas, passing grade logic, uncertain flag, 5-column number grid, submission modal, and evaluation verdict. |
| **Core: Sang Tutor Syllabus Pathway** | [x] | [ ] | [ ] | `src/pages/Latihan.tsx`, `src/lib/syllabus.ts` | 4 Chapters, 18 Sub-chapters with dynamic mastery states (`MASTERED`, `IN_PROGRESS`, `NEEDS_REVIEW`, `HAS_MISTAKES`, `UNSTARTED`), direct drill generation, and AI prompt prefilling. |
| **Core: SKB Arsiparis Flashcards** | [x] | [ ] | [ ] | `src/pages/Flashcards.tsx`, `src/pages/FlashcardStudy.tsx`, `src/lib/insforge.ts` | Spaced Repetition (SM-2 variant) with ratings (Sulit/Cukup/Mudah), interval calculation, next review timestamps, and mastery percentage bars. |
| **Core: Mistake Bank & Remedial** | [x] | [ ] | [ ] | `src/pages/MistakeBank.tsx`, `src/lib/insforge.ts` | Auto-ingests incorrect exam answers, wrong count increment, category filtering, search, interactive single-question remedial drill, and resolution tracking. |
| **Core: JSON Question Importer** | [x] | [ ] | [ ] | `src/pages/ImportQuestions.tsx` | Schema validation, warnings/errors detection, dynamic template JSON generation based on selected sub-chapter, direct persistence to DB and LocalStorage. |
| **Core: Canvas Image Stitcher** | [x] | [ ] | [ ] | `src/pages/ImageStitcher.tsx` | Dual-image canvas merger for multi-page book questions, vertical overlap slider, crop adjustment, WebP blob conversion, and upload to Insforge Storage (`exam-assets`). |
| **Core: BYOK AI Tutor Assistant** | [x] | [ ] | [ ] | `src/pages/AITutor.tsx`, `src/lib/ai.ts` | Google Gemini (3.7/3.6/2.5/2.0 Flash) and Groq Cloud (Qwen 3.6 27B, Llama 3.3, MiniMax) multi-model engine with prompt templates, exam context injection, and markdown rendering. |
| **Core: Bank Soal CRUD & Gating** | [x] | [ ] | [ ] | `src/pages/BankSoal.tsx` | Full package and question CRUD, option score editor (1-5 for TKP), discussion text viewer, with role-based access gating (Admin can view anytime, Peserta only after completing exam). |
| **Supporting: Riwayat Ujian** | [x] | [ ] | [ ] | `src/pages/RiwayatUjian.tsx` | Historical exam attempts table, scores per category, passing grade indicator, duration breakdown. |
| **Supporting: Theme Switcher** | [x] | [ ] | [ ] | `src/context/ThemeContext.tsx`, `src/index.css` | Academic Light, Study Dark, and OS System theme modes with CSS custom variables and live class switching on `document.documentElement`. |
| **Supporting: Backup & Restore (FR-009)** | [x] | [ ] | [ ] | `src/pages/Settings.tsx` | JSON export and import for all personal data (packages, results, mistake bank, flashcards). |
| **Supporting: Dual-layer Offline DB** | [x] | [ ] | [ ] | `src/lib/insforge.ts` | Seamless fallback from Insforge PostgREST to LocalStorage upon network disconnection or missing credentials. |
| **Authentication: Insforge Auth** | [x] | [ ] | [ ] | `src/context/AuthContext.tsx`, `src/lib/insforge.ts` | Email and password sign up and sign in via Insforge SDK auth client. |
| **Authentication: Google Profile Sim** | [x] | [ ] | [ ] | `src/pages/Login.tsx`, `src/components/AuthModal.tsx` | Simulated Google profile sign in with auto user onboarding, target score input, and registered user tracking in `localStorage`. |
| **Security: Role-Based Access Control** | [x] | [ ] | [ ] | `src/lib/insforge.ts`, `src/pages/BankSoal.tsx` | Client-side role resolution assigning `ADMIN` role to `ryopraditya1001@gmail.com` and `PESERTA` to all others. |
| **Experimental: Live OAuth2 Google** | [ ] | [ ] | [x] | N/A | Real Google OAuth2/OIDC redirect flow not yet integrated with Insforge OAuth; currently simulated client-side. |
| **Experimental: Cloze Test (Fill-Blank)**| [ ] | [ ] | [x] | `prd_lolosCAT.md` | Mentioned in PRD Scope under regulation learning, currently implemented solely as Spaced Repetition Q&A Flashcards. |

---

## 4. SCREEN INVENTORY

### Detailed Route & Screen Inventory

| Screen | Route | File | Purpose | Entry Point | State | API / DB | Status |
| ------ | ----- | ---- | ------- | ----------- | ----- | -------- | ------ |
| **Dashboard** | `/` | `src/pages/Dashboard.tsx` | Primary workspace dashboard showing progress, target score, weak areas, and quick actions | Default `/` | `packages`, `results`, `mistakes`, `decks` | `getQuestionPackages`, `getExamResults`, `getMistakeBank`, `getFlashcardDecks` | Active |
| **Modul Belajar** | `/latihan` | `src/pages/Latihan.tsx` | Structured syllabus navigation based on the Sang Tutor CPNS book | Sidebar / Dashboard | `packages`, `results`, `mistakes`, `activeTab`, `searchQuery` | Reads from `syllabus.ts` & compares with `packages`/`mistakes` | Active |
| **Simulasi CAT** | `/simulasi-cat` | `src/pages/SimulasiCAT.tsx` | Official CAT BKN exam simulation with 110-min countdown timer, option shuffling, and score modal | Sidebar / Dashboard / Latihan | `isStarted`, `timeLeft`, `userAnswers`, `uncertainAnswers`, `currentIndex`, `isFinished`, `examResult` | `saveExamResult`, `recordMistakes` | Active |
| **Mistake Bank** | `/mistake-bank` | `src/pages/MistakeBank.tsx` | Repository of incorrectly answered questions with interactive remedial drill runner | Sidebar / Exam Result Modal | `mistakes`, `filterCategory`, `searchQuery`, `activeDrillItem`, `drillFeedback` | `getMistakeBank`, `resolveMistakeItem` | Active |
| **Flashcards SKB** | `/flashcards` | `src/pages/Flashcards.tsx` | Overview of SKB Arsiparis regulation memory decks (UU 43/2009, ANRI NSPK) | Sidebar / Dashboard | `decks`, `totalCards`, `totalDue` | `getFlashcardDecks` | Active |
| **Flashcard Study** | `/flashcards/study/:deckId` | `src/pages/FlashcardStudy.tsx` | Interactive spaced repetition flashcard review interface | `/flashcards` "STUDY NOW" button | `currentIndex`, `isRevealed`, `studiedCount`, `isFinished` | `updateFlashcardRating` | Active |
| **Bank Soal** | `/bank-soal` | `src/pages/BankSoal.tsx` | Question package viewer and CRUD management with role gating | Sidebar | `selectedPkgId`, `editingPkg`, `pkgToDelete`, `editingQuestion`, `isAddingQuestion` | `updateQuestionPackage`, `deleteQuestionPackage`, `updateQuestion`, `deleteQuestion`, `createQuestion` | Active |
| **Import JSON** | `/import` | `src/pages/ImportQuestions.tsx` | JSON question validator, template generator, and package creator | Sidebar / Modul Belajar | `parsedQuestions`, `validationErrors`, `validationWarnings`, `selectedSubChapterId` | `saveQuestionPackageWithQuestions` | Active |
| **Image Stitcher**| `/stitcher` | `src/pages/ImageStitcher.tsx` | HTML5 Canvas tool for merging 2 scanned book page images and uploading to storage | Sidebar / Dashboard | `imageA`, `imageB`, `overlap`, `cropTop`, `cropBottom`, `uploadedUrl` | `uploadImageToStorage` (Insforge Storage) | Active |
| **AI Tutor** | `/ai-tutor` | `src/pages/AITutor.tsx` | BYOK AI chat assistant for exam explanation, rule dissection, and analogy building | Sidebar / Header / Latihan | `messages`, `inputPrompt`, `isLoading`, prefilled prompt via `location.state` | `askAITutor` (Gemini REST / Groq REST) | Active |
| **Riwayat Ujian** | `/riwayat-ujian` | `src/pages/RiwayatUjian.tsx` | History table of past CAT simulation attempts and pass/fail verdicts | Sidebar / Exam Result Modal | `results`, `packages` | `getExamResults` | Active |
| **Login / Auth** | `/login` | `src/pages/Login.tsx` | Dedicated authentication page with email/password and simulated Google profile modal | Header "Masuk" / Direct URL | `isRegister`, `email`, `password`, `name`, `showGoogleModal`, `googleStatusChecked` | `authSignIn`, `authSignUp`, `authSignInWithGoogleProfile` | Active |
| **Settings** | `/settings` | `src/pages/Settings.tsx` | Settings for visual theme, Insforge cloud credentials, AI API keys, and JSON backup/restore | Sidebar / Header | `theme`, `baseUrl`, `anonKey`, `aiProvider`, `geminiKey`, `groqKey` | `saveInsforgeConfig`, `saveAIConfig`, LocalStorage import/export | Active |

### Navigation Hierarchy & Route Structure
* **Initial Screen:** `/` (`Dashboard.tsx`).
* **Authentication Flow:** Accessible via `/login` or the `AuthModal` triggered from `Header.tsx`. Supports Email/Password signup and signin, or a simulated Google Quick Login modal. Successful login updates `AuthContext` and redirects to `/`.
* **Protected Routes vs Guest Routes:** The application does not hard-block guest users with route redirects. All routes remain navigable in guest/offline mode. Role-based restrictions are applied contextually (e.g. in `BankSoal.tsx`, non-admin users cannot edit packages or view discussion text before taking the exam).
* **Back Navigation:** Explicit back buttons are provided on `SimulasiCAT.tsx`, `FlashcardStudy.tsx`, and `ImportQuestions.tsx`. Browser back/forward navigation is supported via React Router.

---

## 5. USER FLOW

### 1. First-Time User Flow
```text
First Launch
  ↓
Dashboard (Populated with Seed Data: SKD Paket 1, 24 Flashcards UU 43/2009, Initial Mistakes)
  ↓
User Clicks "Masuk / Login" in Header or navigates to /login
  ↓
Chooses "Lanjutkan dengan Google" -> Enters email in modal
  ↓
System detects new email -> Prompts for Full Name and Target Score (Default: 550)
  ↓
Profile created in localStorage & registered users list -> Role assigned: "PESERTA"
  ↓
Redirected to Dashboard with personalized greeting
```

### 2. CAT Simulation Exam Flow
```text
User selects "Mulai Simulasi CAT" from Dashboard or Sidebar (/simulasi-cat)
  ↓
Pre-Exam Briefing Screen (Shows Time: 110 min, Passing Grade TWK: 65, TIU: 80, TKP: 166)
  ↓
User configures "Acak Urutan Pilihan (A-E)" & checks "Saya telah membaca tata tertib"
  ↓
Clicks "MULAI UJIAN SEKARANG" -> Timer countdown starts (110:00)
  ↓
Exam Session:
  ├─ Selects options (A, B, C, D, E)
  ├─ Marks questions as "Ragu-ragu" (turns yellow on grid)
  ├─ Navigates via "Sebelumnya", "Selanjutnya", or the 5-column Number Grid
  └─ Real-time counters update (Dijawab, Ragu, Sisa)
  ↓
User clicks "Selesai Ujian" (or timer expires at 00:00:00)
  ↓
Confirmation Modal (Displays count of answered, uncertain, and unanswered questions)
  ↓
User confirms "Ya, Kumpulkan Sekarang"
  ↓
Scoring Engine evaluates results:
  ├─ Calculates TWK, TIU, TKP scores and passing grade verdict
  ├─ Saves ExamResult to Insforge DB & LocalStorage
  └─ Automatically extracts wrong questions and upserts them to Mistake Bank
  ↓
Result Evaluation Modal pops up:
  ├─ Displays Total Score (e.g. 428 / 550) & Pass/Fail status
  ├─ Shows subtopic accuracy breakdown
  └─ Provides action: "Drill Mistake Bank" or "Lihat Riwayat"
```

### 3. Syllabus Learning & AI Consultation Flow
```text
User navigates to Modul Belajar (/latihan)
  ↓
Filters chapters by category (ALL, TWK, TIU, TKP, SKB) or searches topic
  ↓
Each sub-chapter displays a calculated status badge (Sudah Dikuasai, Perlu Diulang, Ada Kesalahan, etc.)
  ↓
Options per sub-chapter:
  ├─ "Drill": Generates a custom drill package and launches /simulasi-cat
  ├─ "Tanya AI": Navigates to /ai-tutor with prefilled prompt analyzing the sub-chapter
  └─ "Import": Navigates to /import with prefilled sub-chapter metadata
```

### 4. Spaced Repetition Flashcard Flow
```text
User opens Flashcards (/flashcards) -> Selects a deck (e.g. UU No. 43/2009)
  ↓
Navigates to /flashcards/study/:deckId
  ↓
Card displays front text (Question / Regulation article)
  ↓
User clicks "TAMPILKAN JAWABAN" -> Back text & explanation reveal
  ↓
User rates memory recall:
  ├─ "SULIT" -> Mastery level decrements, interval reset to 1 day, ease factor reduced
  ├─ "CUKUP" -> Interval multiplied by 1.5x
  └─ "MUDAH" -> Mastery level increments, interval multiplied by ease factor (+0.15 ease factor)
  ↓
Next card renders -> Deck mastery percentage updates automatically
  ↓
Session complete screen displays total reviewed cards and mastery percentage
```

### 5. Digitization & Image Stitching Flow
```text
User has a scanned book question split across 2 pages
  ↓
Navigates to Image Stitcher (/stitcher)
  ↓
Uploads Image A (Top cut) and Image B (Bottom cut)
  ↓
Adjusts "Vertical Overlap" and "Crop Sambungan" sliders -> Live Canvas updates
  ↓
Clicks "Simpan & Upload ke Insforge"
  ↓
Canvas converted to WebP blob -> Uploaded to Insforge Storage bucket `exam-assets`
  ↓
Returns public/storage image URL -> User copies URL
  ↓
Navigates to Import JSON (/import) or Bank Soal (/bank-soal) -> Pastes image URL into question data
```

---

## 6. DATABASE AUDIT

### Database Technology
* **Primary Cloud Engine:** PostgreSQL (hosted on Insforge BaaS, API base `https://ru9rqeak.ap-southeast.insforge.app`).
* **Local Caching Layer:** Browser `localStorage` with offline-first synchronization.

### Entity Relationship & Schema Dictionary

| Entity | Field | Type | Required | Default | Relation | Used By |
| ------ | ----- | ---- | :------: | ------- | -------- | ------- |
| `question_packages` | `id` | UUID | Yes | `uuid_generate_v4()` | Primary Key | `AppContext`, `SimulasiCAT`, `BankSoal`, `ImportQuestions` |
| | `user_id` | UUID | No | NULL | FK -> `auth.users(id)` ON DELETE CASCADE | RLS Isolation, Profile ownership |
| | `title` | VARCHAR(255) | Yes | - | - | Header, Sidebar, Dashboard, CAT |
| | `category` | VARCHAR(50) | Yes | `'SKD'` | Enum: `'SKD'`, `'SKB_ARSIPARIS'`, `'DRILL'` | Filter, Scoring rules |
| | `description` | TEXT | No | NULL | - | Package briefing, Bank Soal |
| | `total_questions` | INTEGER | No | `0` | - | Metrics, Grid sizing |
| | `time_limit_minutes` | INTEGER | No | `110` | - | CAT Timer initialization |
| | `passing_grade_twk` | INTEGER | No | `65` | - | Passing grade calculation |
| | `passing_grade_tiu` | INTEGER | No | `80` | - | Passing grade calculation |
| | `passing_grade_tkp` | INTEGER | No | `166` | - | Passing grade calculation |
| | `is_public` | BOOLEAN | No | `false` | - | RLS read access policy |
| | `created_at` | TIMESTAMPTZ | Yes | `now()` | - | Sorting order |
| | `updated_at` | TIMESTAMPTZ | Yes | `now()` | - | Audit trail |
| `questions` | `id` | UUID | Yes | `uuid_generate_v4()` | Primary Key | `SimulasiCAT`, `BankSoal`, `MistakeBank` |
| | `package_id` | UUID | Yes | - | FK -> `question_packages(id)` ON DELETE CASCADE | Package association |
| | `question_number` | INTEGER | No | NULL | - | Ordering in exam simulator |
| | `category` | VARCHAR(50) | Yes | `'TWK'` | Enum: `'TWK'`, `'TIU'`, `'TKP'`, `'SKB'` | Scoring rule selector |
| | `subtopic` | VARCHAR(100) | No | NULL | - | Syllabus matching, Weak area stats |
| | `text` | TEXT | Yes | - | - | Question rendering, AI Context |
| | `image_url` | TEXT | No | NULL | - | Question image display, Stitcher |
| | `options` | JSONB | Yes | `'[]'::jsonb` | Array of `{key, text, score?}` | CAT option radio list |
| | `correct_answer` | VARCHAR(10) | Yes | - | `'A'|'B'|'C'|'D'|'E'` | Scoring, Mistake check |
| | `discussion_text` | TEXT | No | NULL | - | Explanation rendering, AI Tutor |
| | `discussion_image_url` | TEXT | No | NULL | - | Explanation image display |
| | `tags` | TEXT[] | No | `ARRAY[]` | - | Tagging and categorization |
| | `created_at` | TIMESTAMPTZ | Yes | `now()` | - | Audit trail |
| `exam_results` | `id` | UUID | Yes | `uuid_generate_v4()` | Primary Key | `RiwayatUjian`, `Dashboard`, `AppContext` |
| | `user_id` | UUID | No | NULL | FK -> `auth.users(id)` ON DELETE CASCADE | User exam history |
| | `package_id` | UUID | No | NULL | FK -> `question_packages(id)` ON DELETE SET NULL | Exam package ref |
| | `package_title` | VARCHAR(255) | No | NULL | - | Display title in history |
| | `category` | VARCHAR(50) | No | `'SKD'` | - | Category classification |
| | `total_score` | INTEGER | Yes | - | - | Sum of TWK + TIU + TKP |
| | `score_twk` | INTEGER | No | `0` | - | TWK sub-score |
| | `score_tiu` | INTEGER | No | `0` | - | TIU sub-score |
| | `score_tkp` | INTEGER | No | `0` | - | TKP sub-score |
| | `is_passed` | BOOLEAN | No | `false` | - | Passing grade verdict |
| | `breakdown` | JSONB | Yes | `'{}'::jsonb` | Sub-scores & weak subtopics list | Evaluation modal, Dashboard |
| | `user_answers` | JSONB | Yes | `'{}'::jsonb` | Map `{ [q_id]: option_key }` | Review & mistake logging |
| | `time_spent_seconds` | INTEGER | Yes | `0` | - | Time spent metric |
| | `total_questions` | INTEGER | Yes | `110` | - | Accuracy calculation |
| | `correct_count` | INTEGER | Yes | `0` | - | Correct answers count |
| | `wrong_count` | INTEGER | Yes | `0` | - | Wrong answers count |
| | `completed_at` | TIMESTAMPTZ | Yes | `now()` | - | History timeline |
| `mistake_bank` | `id` | UUID | Yes | `uuid_generate_v4()` | Primary Key | `MistakeBank`, `Dashboard`, `Latihan` |
| | `user_id` | UUID | No | NULL | FK -> `auth.users(id)` ON DELETE CASCADE | User mistake list |
| | `question_id` | UUID | Yes | - | FK -> `questions(id)` ON DELETE CASCADE | Question ref |
| | `wrong_count` | INTEGER | Yes | `1` | - | Repeat mistake counter |
| | `last_user_answer` | VARCHAR(10) | No | NULL | - | Previous failed option |
| | `is_resolved` | BOOLEAN | Yes | `false` | - | Remedial status |
| | `last_attempt_at` | TIMESTAMPTZ | Yes | `now()` | - | Last mistake date |
| | `resolved_at` | TIMESTAMPTZ | No | NULL | - | Date marked resolved |
| | `notes` | TEXT | No | NULL | - | Remedial notes |
| `flashcard_decks` | `id` | UUID | Yes | `uuid_generate_v4()` | Primary Key | `Flashcards`, `Dashboard` |
| | `user_id` | UUID | No | NULL | FK -> `auth.users(id)` ON DELETE CASCADE | Deck ownership |
| | `title` | VARCHAR(255) | Yes | - | - | Deck card title |
| | `description` | TEXT | No | NULL | - | Deck description |
| | `regulation_ref` | VARCHAR(150) | No | NULL | - | Legal regulation tag |
| | `total_cards` | INTEGER | No | `0` | - | Card count metric |
| | `mastery_percentage`| NUMERIC(5,2) | No | `0.00` | - | Deck progress bar |
| | `created_at` | TIMESTAMPTZ | Yes | `now()` | - | Creation date |
| `flashcards` | `id` | UUID | Yes | `uuid_generate_v4()` | Primary Key | `FlashcardStudy`, `Flashcards` |
| | `deck_id` | UUID | Yes | - | FK -> `flashcard_decks(id)` ON DELETE CASCADE | Deck association |
| | `front_text` | TEXT | Yes | - | - | Question/article prompt |
| | `back_text` | TEXT | Yes | - | - | Answer definition |
| | `explanation` | TEXT | No | NULL | - | Context explanation |
| | `category` | VARCHAR(100) | No | `'Regulasi ANRI'` | - | Tag |
| | `mastery_level` | INTEGER | Yes | `0` | `0` to `5` | Retention level indicator |
| | `interval_days` | INTEGER | Yes | `1` | - | Spaced repetition interval |
| | `ease_factor` | NUMERIC(4,2) | Yes | `2.50` | - | SM-2 ease multiplier |
| | `repetitions` | INTEGER | Yes | `0` | - | Total review count |
| | `last_reviewed_at` | TIMESTAMPTZ | No | NULL | - | Last review date |
| | `next_review_at` | TIMESTAMPTZ | Yes | `now()` | - | Due date filter |
| | `created_at` | TIMESTAMPTZ | Yes | `now()` | - | Creation date |

### Database Constraints & Indexes
* **Unique Constraints:** `unique_user_question_mistake` on `mistake_bank(user_id, question_id)`.
* **Performance Indexes:**
  * `idx_questions_package_id` on `questions(package_id)`
  * `idx_questions_category` on `questions(category)`
  * `idx_exam_results_user_id` on `exam_results(user_id)`
  * `idx_mistake_bank_user_resolved` on `mistake_bank(user_id, is_resolved)`
  * `idx_flashcards_deck_id` on `flashcards(deck_id)`
  * `idx_flashcards_next_review` on `flashcards(next_review_at)`

---

## 7. BACKEND & API AUDIT

### Endpoint & Integration Inventory

| Service | Endpoint / Method | Purpose | Request Payload | Response Data | Authentication | Used By |
| ------- | ----------------- | ------- | --------------- | ------------- | -------------- | ------- |
| **Insforge Auth** | `client.auth.signUp` | Register user in Insforge | `{email, password, name}` | `{data: {user}, error}` | Public Anon Key | `AuthContext`, `AuthModal`, `Login` |
| **Insforge Auth** | `client.auth.signInWithPassword` | Authenticate user session | `{email, password}` | `{data: {user, session}, error}` | Public Anon Key | `AuthContext`, `AuthModal`, `Login` |
| **Insforge Auth** | `client.auth.signOut` | Invalidate user session | None | `{error}` | Bearer JWT | `AuthContext`, `Header` |
| **Insforge DB** | `from('question_packages').select('*')` | Fetch all packages | Query params (order by `created_at`) | `QuestionPackage[]` | Anon / Bearer JWT | `AppContext.refreshData` |
| **Insforge DB** | `from('questions').select('*')` | Fetch all question items | Query params (order by `question_number`) | `Question[]` | Anon / Bearer JWT | `AppContext.refreshData` |
| **Insforge DB** | `from('question_packages').insert([...])` | Create new package | Array of `QuestionPackage` objects | `InsertedPackage[]` | Anon / Bearer JWT | `saveQuestionPackageWithQuestions` |
| **Insforge DB** | `from('questions').insert([...])` | Batch insert questions | Array of `Question` objects | `InsertedQuestions[]` | Anon / Bearer JWT | `saveQuestionPackageWithQuestions` |
| **Insforge DB** | `from('exam_results').insert({...})` | Store exam score and answers | `ExamResult` object | `{data, error}` | Anon / Bearer JWT | `submitExam` |
| **Insforge DB** | `from('mistake_bank').upsert({...})` | Record wrong exam answers | `{question_id, last_user_answer, is_resolved, ...}` | `{data, error}` | Anon / Bearer JWT | `recordMistakes` |
| **Insforge Storage**| `client.storage.from(bucket).upload(path, file)` | Upload image to storage | File or Blob | `{data: {url, key}, error}` | Anon / Bearer JWT | `uploadImageToStorage` (ImageStitcher) |
| **Google Gemini** | `POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}` | Generate AI explanation & dissection | `{contents: [{role: 'user', parts: [{text}]}], generationConfig}` | `{candidates: [{content: {parts: [{text}]}}]}` | API Key in Query Param | `askAITutor` (`AITutor.tsx`) |
| **Groq Cloud** | `POST https://api.groq.com/openai/v1/chat/completions` | Alternate fast AI response | `{model, messages: [{role, content}], temperature, max_tokens}` | `{choices: [{message: {content}}]}` | `Bearer {apiKey}` Header | `askAITutor` (`AITutor.tsx`) |

### Secrets & Environment Variables Audit

```text
[REDACTED_SECRET_FOUND] in file: d:/DEVELOPMENT/LolosCAT/.env
  - Type: Insforge Anonymous API Key (VITE_INSFORGE_ANON_KEY)
  - Type: TestSprite Member API Key (TESTSPRITE_API_KEY)

[REDACTED_SECRET_FOUND] in file: d:/DEVELOPMENT/LolosCAT/.env.local
  - Type: Insforge Anonymous API Key (VITE_INSFORGE_ANON_KEY)
  - Type: TestSprite Member API Key (TESTSPRITE_API_KEY)

[REDACTED_SECRET_FOUND] in file: d:/DEVELOPMENT/LolosCAT/.insforge/project.json
  - Type: Insforge Project API Key (api_key)
```

* **Network Retry & Timeout Mechanism:**
  * Gemini API integration in `src/lib/ai.ts` includes an automated fallback model iteration loop across candidate models (`gemini-3.7-flash`, `gemini-3.6-flash`, `gemini-3.5-flash`, `gemini-2.5-flash`, `gemini-2.0-flash`, `gemini-2.0-flash-exp`). If HTTP 404 or quota errors occur, the loop automatically falls back to the next candidate model.
  * Groq Cloud integration similarly iterates across fallbacks (`qwen/qwen3.6-27b`, `llama-3.3-70b-versatile`, `llama-3.1-8b-instant`, `minimaxai/minimax-m2.7`).

---

## 8. AUTHENTICATION & AUTHORIZATION

### Authentication Audit Table

| Component | Implementation | Location | Security Status |
| --------- | -------------- | -------- | --------------- |
| **Email/Password Sign-Up** | `authSignUp` calling Insforge SDK with LocalStorage fallback | `src/lib/insforge.ts:140` | Standard / Functional with Offline Fallback |
| **Email/Password Sign-In** | `authSignIn` calling Insforge SDK with LocalStorage fallback | `src/lib/insforge.ts:183` | Standard / Functional with Offline Fallback |
| **Google Sign-In Simulation** | `authSignInWithGoogleProfile` writes directly to `localStorage` registered users list | `src/lib/insforge.ts:241`, `src/pages/Login.tsx:303` | **Insecure Simulation**: No actual Google OAuth2 token verification |
| **Active Session Check** | `checkActiveSession` reads `loloscat_current_user` from `localStorage` | `src/lib/insforge.ts:275` | Client-side persistent session |
| **Sign-Out** | `authSignOut` calls `client.auth.signOut` and clears `localStorage` user key | `src/lib/insforge.ts:287` | Standard |
| **Role Assignment** | `resolveUserRole` matches email against hardcoded `ADMIN_EMAIL` (`ryopraditya1001@gmail.com`) | `src/lib/insforge.ts:135` | **Client-Side Only**: Subject to client impersonation |
| **Discussion & CRUD Gating** | `BankSoal.tsx` checks `userRole === 'ADMIN' || hasCompletedExam` | `src/pages/BankSoal.tsx:28` | Client-side UI gating |

---

## 9. SECURITY AUDIT DATA

### Security Findings Matrix

| Severity | Finding | Location | Evidence | Potential Impact |
| :--- | :--- | :--- | :--- | :--- |
| **CRITICAL** | `.gitignore` does not exclude `.env` or `.env.local` files | `.gitignore:1-18` | `.gitignore` only excludes agent directories and `.insforge`, leaving `.env` and `.env.local` untracked by ignore rules | High risk of committing live Insforge API keys and TestSprite API keys to public source control |
| **CRITICAL** | Database RLS Policies contain `OR auth.uid() IS NULL` on all tables | `insforge_schema.sql:130-184` | `USING (is_public = true OR auth.uid() = user_id OR auth.uid() IS NULL);` | Anonymous callers without JWT tokens can perform queries and data modifications directly on the database if PostgREST endpoint is exposed |
| **HIGH** | Client-Only Role Authorization based on Hardcoded Admin Email | `src/lib/insforge.ts:133-138` | `export const ADMIN_EMAIL = 'ryopraditya1001@gmail.com';` `return email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase() ? 'ADMIN' : 'PESERTA';` | Any user can elevate their privileges to Administrator by entering this email in the Google sign-in modal or modifying `localStorage` |
| **HIGH** | Google Authentication is a Simulated Mock without OAuth2 Verification | `src/lib/insforge.ts:241-273`, `src/pages/Login.tsx:303` | Direct prompt for email string in modal, creating a synthetic user object without Google OIDC token exchange | False sense of OAuth security; allows arbitrary account creation and impersonation without password verification |
| **MEDIUM** | BYOK AI API Keys stored in Plaintext in Browser `localStorage` | `src/lib/ai.ts:40-79` | `localStorage.setItem('loloscat_ai_config', JSON.stringify(updated))` | Any potential Cross-Site Scripting (XSS) vulnerability or browser extension could extract Gemini and Groq API keys |
| **MEDIUM** | Hardcoded Administrator Email String Duplicated Across Codebase | `src/components/AuthModal.tsx:22`, `src/pages/Login.tsx:296` | Hardcoded email literals embedded in user-facing UI components | Exposes administrator identity and makes credential rotation fragile |
| **LOW** | TypeScript Strict Mode Disabled | `tsconfig.json:14` | `"strict": false` | Allows potential unchecked `null` or `undefined` runtime exceptions during exam submission and state mapping |
| **INFO** | Intentional Dual-Storage LocalStorage Fallback | `src/lib/insforge.ts:104-128` | Fallback to LocalStorage allows 100% offline study capability | Intentional design trade-off for zero-cost offline availability |

---

## 10. CODE ARCHITECTURE

### Actual Architecture Pattern
* **Architecture Style:** Page-centric React SPA with Service & Abstraction Layers, Context-driven State Orchestration, and Dual Data Targets (Insforge Cloud BaaS + LocalStorage Offline-first).

```text
                               ┌───────────────────────────┐
                               │   User Browser Viewport   │
                               └─────────────┬─────────────┘
                                             │
                                             ▼
                               ┌───────────────────────────┐
                               │     MainApp (Layout)      │
                               │  ┌─────────┐ ┌─────────┐  │
                               │  │ Sidebar │ │ Header  │  │
                               │  └─────────┘ └─────────┘  │
                               └─────────────┬─────────────┘
                                             │
                                             ▼
                               ┌───────────────────────────┐
                               │       Router Pages        │
                               │  (Dashboard, SimulasiCAT, │
                               │   Latihan, BankSoal, etc) │
                               └─────────────┬─────────────┘
                                             │
                                             ▼
                        ┌─────────────────────────────────────────┐
                        │              Context Layer              │
                        │ ┌─────────────┐ ┌─────────────────────┐ │
                        │ │ AuthContext │ │     AppContext      │ │
                        │ └─────────────┘ └─────────────────────┘ │
                        └─────────────┬───────────────────────────┘
                                      │
                                      ▼
                        ┌─────────────────────────────────────────┐
                        │          Service / Lib Layer            │
                        │ ┌───────────────┐ ┌───────────────────┐ │
                        │ │  insforge.ts  │ │       ai.ts       │ │
                        │ └───────┬───────┘ └─────────┬─────────┘ │
                        └─────────┼───────────────────┼───────────┘
                                  │                   │
                 ┌────────────────┴──────────────┐    │
                 ▼                               ▼    ▼
    ┌─────────────────────────┐      ┌─────────────────────────┐
    │     Insforge Cloud      │      │     External APIs       │
    │  - PostgreSQL DB        │      │  - Google Gemini REST   │
    │  - Storage Bucket       │      │  - Groq Cloud REST      │
    │  - Auth Service         │      │                         │
    └─────────────────────────┘      └─────────────────────────┘
                 ▲
                 │ (Fallback / Sync)
                 ▼
    ┌─────────────────────────┐
    │  Browser LocalStorage   │
    │  - Offline DB Mirror    │
    │  - AI BYOK Keys         │
    │  - Theme Settings       │
    └─────────────────────────┘
```

---

## 11. STATE MANAGEMENT

### State Owners and Consumers Matrix

| State Identifier | Owner | Technology | Scope | Persistence | Consumers |
| ---------------- | ----- | ---------- | ----- | ----------- | --------- |
| `user` | `AuthContext` | React `useState` | Global | `localStorage('loloscat_current_user')` | `Header`, `Sidebar`, `BankSoal`, `Settings`, `Login` |
| `insforgeConfig` | `AuthContext` | React `useState` | Global | `localStorage('loloscat_insforge_config')` | `Header`, `Sidebar`, `Settings`, `AuthModal` |
| `theme` / `resolvedTheme` | `ThemeContext` | React `useState` | Global | `localStorage('loloscat_theme_mode')` | `Header`, `Settings`, `document.documentElement` |
| `packages` | `AppContext` | React `useState` | Global | PostgreSQL + `localStorage('loloscat_packages')` | `Dashboard`, `Latihan`, `SimulasiCAT`, `BankSoal`, `Settings` |
| `results` | `AppContext` | React `useState` | Global | PostgreSQL + `localStorage('loloscat_results')` | `Dashboard`, `RiwayatUjian`, `BankSoal`, `Latihan` |
| `mistakes` | `AppContext` | React `useState` | Global | PostgreSQL + `localStorage('loloscat_mistakes')` | `Sidebar`, `Dashboard`, `MistakeBank`, `Latihan` |
| `decks` | `AppContext` | React `useState` | Global | `localStorage('loloscat_decks')` | `Sidebar`, `Dashboard`, `Flashcards`, `FlashcardStudy` |
| `activePackage` | `AppContext` | React `useState` | Global | In-Memory (Synced with packages) | `Header`, `Dashboard`, `SimulasiCAT` |
| `userRole` | `AppContext` | React `useState` | Global | `localStorage('loloscat_user_role')` | `Header`, `BankSoal` |
| `timeLeft` | `SimulasiCAT` | React `useState` | Local (Screen) | In-Memory (Reset on start) | `SimulasiCAT` Timer Display |
| `userAnswers` | `SimulasiCAT` | React `useState` | Local (Screen) | In-Memory (Passed to `submitExam`) | `SimulasiCAT` Radio Options, Grid Navigator |
| `uncertainAnswers` | `SimulasiCAT` | React `useState` | Local (Screen) | In-Memory (Passed to `submitExam`) | `SimulasiCAT` Ragu-ragu checkbox, Grid Navigator |
| `messages` | `AITutor` | React `useState` | Local (Screen) | In-Memory | `AITutor` Chat History |

---

## 12. UI/UX IMPLEMENTATION

### Design System Inventory
* **Color Palette (CSS Variables):**
  * *Academic Light Mode:* Surface `#F8F9FA`, Surface Bright `#FFFFFF`, On-Surface `#111827`, Primary `#0F172A`, Accent `#0D9488` (Teal), Accent Surface `#F0FDFA`.
  * *Study Dark Mode:* Surface `#0F1115` (Soft Charcoal), Surface Dim `#0A0C0E`, On-Surface `#F2F4F7`, Primary `#5DD6C0` (Mint Teal), Accent `#5DD6C0`.
  * *Semantic Learning States:*
    * `state-neutral`: `#6B7280` / `rgba(115, 123, 135, 0.18)`
    * `state-in-progress`: `#0D9488` / `rgba(93, 214, 192, 0.15)`
    * `state-mastered`: `#059669` / `rgba(52, 211, 153, 0.15)`
    * `state-review`: `#D97706` / `rgba(251, 191, 36, 0.15)`
    * `state-mistake`: `#DC2626` / `rgba(248, 113, 113, 0.15)`
* **Typography:**
  * Headings & Display: `IBM Plex Sans`, sans-serif
  * Body & General UI: `DM Sans`, sans-serif
  * Timers, Numerical Scores & Data: `JetBrains Mono`, monospace
* **Layout Structure:**
  * Fixed 260px Left Sidebar (`lg:ml-sidebar-width`)
  * Fixed 64px Top Header (`h-16`)
  * Max Content Width: `1200px` (`max-w-max-width-content`) with `24px` container padding
* **UI Inconsistencies Identified:**
  * Some cards in `MistakeBank.tsx` and `SimulasiCAT.tsx` mix hardcoded Tailwind classes (e.g. `bg-red-50`, `text-yellow-800`, `bg-white`) alongside semantic CSS variable tokens (e.g. `bg-surface-container-lowest`, `text-on-surface`).
  * `lucide-react` is installed in `package.json` but the codebase predominantly uses Google Material Symbols font ligatures via `<span className="material-symbols-outlined">...</span>`.

---

## 13. RESPONSIVE & PLATFORM SUPPORT

* **Desktop Form Factor:** Primary optimized experience (Widescreen 2-column dashboard, split exam layout with fixed right-hand 5-column question grid).
* **Tablet / Mobile Form Factor:**
  * Sidebar transitions into a slide-over mobile drawer triggered by the hamburger menu in `Header.tsx`.
  * In `SimulasiCAT.tsx`, the 320px fixed right control panel is hidden on mobile screens (`hidden md:flex`) and navigation relies on "Sebelumnya" / "Selanjutnya" footer buttons.
* **Layout Constraints & Risks:**
  * The question navigator grid in `SimulasiCAT.tsx` is completely inaccessible on viewports `<768px` (md breakpoint) because the right control zone is hidden without an alternative mobile drawer trigger for question jumping.

---

## 14. ERROR HANDLING

### Error Handling Audit

| Area | Error Type | Handling Mechanism | User Feedback | Status |
| ---- | ---------- | ------------------ | ------------- | ------ |
| **Authentication** | Sign in / Sign up failure | `try / catch` returning `{error: string}` | Rendered in error alert box inside modal / login card | Handled |
| **Insforge Database** | Network disconnect / PostgREST fail | `try / catch` logging `console.warn` and returning fallback data from `localStorage` | UI switches seamlessly to LocalStorage data | Handled (Graceful degradation) |
| **Insforge Storage** | Bucket upload failure | Catches error and generates a local browser Data URL / Object URL | Allows local image preview without breaking UI | Handled |
| **JSON Import** | Invalid JSON syntax / Missing keys | `JSON.parse` wrapped in `try/catch` + custom validation rules loop | Displays red validation error list & warning list | Handled |
| **AI Gemini API** | 404 Model Not Found / Rate limit | Iterates over 6 candidate fallback models in loop | Automatically recovers with next available model | Handled |
| **AI Groq API** | Model not found / Quota limit | Iterates over 4 fallback models in loop | Recovers with fallback model or displays error notice | Handled |
| **Missing Package Questions** | User selects empty package for CAT | Checked in `SimulasiCAT.tsx:142` | Displays dedicated empty state screen with button to Import JSON | Handled |

---

## 15. PERFORMANCE

### Performance Audit

| Issue | Location | Severity | Evidence |
| ----- | -------- | :------: | -------- |
| **Context Over-Re-renders** | `src/context/AppContext.tsx` | Medium | Single massive provider holding `packages`, `results`, `mistakes`, `decks`, and `userRole`. Any update (such as rating a flashcard) triggers re-renders across all subscribing components. |
| **Canvas WebP Compression** | `src/pages/ImageStitcher.tsx:96` | Low (Positive) | Converts merged canvas images to `image/webp` with 0.88 quality before upload, keeping storage footprint low. |
| **Asset Preconnects** | `index.html:8-9` | Low (Positive) | Google Fonts preconnect configured for fast typography load. |
| **No Virtualized Lists** | `src/pages/BankSoal.tsx`, `src/pages/MistakeBank.tsx` | Low | Standard array `.map()` without virtualization; performs well for <500 items but will lag if packages grow to thousands of questions. |

---

## 16. TESTING

### Testing Audit

| Test Type | Count | Coverage Area | Quality |
| --------- | :---: | ------------- | ------- |
| **TestSprite E2E Frontend Tests** | 6 | CAT Simulation (TC001), AI Tutor (TC002), Mistake Bank Remedial (TC004), Flashcards (TC005), JSON Import (TC006), Backup & Recovery (TC008) | **100% Pass** (Report in `testsprite-mcp-test-report.md`) |
| **Unit Tests (Vitest/Jest)** | 0 | None configured in `package.json` | Missing |
| **Component Widget Tests** | 0 | None configured | Missing |
| **Integration API Tests** | 0 | None configured | Missing |

* **Missing Critical Test Areas:**
  * Passing grade mathematical scoring calculations in `AppContext.submitExam` (unit tests for TWK/TIU/TKP threshold boundary conditions).
  * SM-2 algorithm calculations in `insforge.ts:updateFlashcardRating`.
  * Markdown parsing edge cases in `MarkdownRenderer.tsx`.

---

## 17. DEPENDENCIES

### Dependencies Audit Table

| Package | Version | Purpose | Used | Risk Assessment |
| ------- | ------- | ------- | :--: | --------------- |
| `@insforge/sdk` | ^1.5.2 | Client library for Insforge BaaS (DB, Auth, Storage) | Yes | Low risk / Core backend driver |
| `react` | ^18.3.1 | Core UI library | Yes | Standard |
| `react-dom` | ^18.3.1 | React DOM bindings | Yes | Standard |
| `react-router-dom` | ^6.28.2 | Client-side routing | Yes | Standard |
| `clsx` | ^2.1.1 | Conditional classnames utility | Yes | Standard |
| `tailwind-merge` | ^3.0.1 | Merging Tailwind CSS classes safely | Yes | Standard |
| `lucide-react` | ^0.475.0 | React icon component library | Minimal (Material Symbols favored) | Minor redundancy |
| `@insforge/cli` | ^0.2.8 | Insforge CLI development tool | Dev | Dev dependency |
| `@vitejs/plugin-react` | ^4.3.4 | Vite React plugin | Dev | Standard |
| `tailwindcss` | ^3.4.17 | CSS styling framework | Dev | Standard |
| `typescript` | ~5.7.2 | TypeScript language compiler | Dev | Standard |
| `vite` | ^6.1.0 | Frontend build tool and dev server | Dev | Standard |

---

## 18. CONFIGURATION

### Configuration Files Audit
* **`vite.config.ts`:** Configures React plugin, `@` path alias mapped to `./src`, server and preview port set to `3000`.
* **`tsconfig.json`:** ES2020 target, ESNext module, bundler resolution, JSX `react-jsx`. `strict: false`, `noUnusedLocals: false`.
* **`tailwind.config.js`:** Custom color variables, custom border radiuses, custom spacing (`sidebar-width: 260px`, `max-width-content: 1200px`), custom font families (`DM Sans`, `IBM Plex Sans`, `JetBrains Mono`).
* **`vercel.json`:** SPA rewrite rule routing `/(.*)` to `/index.html`.
* **`.insforge/project.json`:** Contains project ID `2a2ed726-82fc-4305-acf8-9f71d35aa3d1`, org ID, appkey `ru9rqeak`, region `ap-southeast`, oss host `https://ru9rqeak.ap-southeast.insforge.app`.

---

## 19. LOGGING & DEBUGGING

* **Console Outputs:** `src/lib/insforge.ts` and `src/lib/ai.ts` use `console.warn` and `console.error` for network fallbacks and model lookup warnings.
* **Sensitive Data in Logs:** No user passwords or full API keys are printed to the browser console.

---

## 20. ACCESSIBILITY

* **Semantic Elements:** Standard `<header>`, `<main>`, `<aside>`, `<nav>`, `<footer>`, `<button>`, `<table>` elements used throughout.
* **Theme Accessibility:** High-contrast light and dark themes with minimum 4.5:1 text-to-background contrast ratios for primary body text.
* **Touch Targets & Focus:** Buttons have explicit padding (`py-2 px-4` to `py-3 px-6`). Focus ring indicators present on inputs and select boxes.
* **Screen Reader / ARIA:** `aria-label="Ganti Tema"` present on the theme toggle button in `Header.tsx`.

---

## 21. INTERNATIONALIZATION

* **Primary Language:** Indonesian (`id-ID`).
* **Hardcoded Text:** All UI labels, explanations, syllabus descriptions, and exam rules are written directly in Indonesian.
* **Number & Date Formatting:** Uses Indonesian locale (`id-ID`) for date formatting (`toLocaleDateString('id-ID', ...)`).

---

## 22. BUILD & DEPLOYMENT

* **Build Script:** `npm run build` runs `tsc && vite build`.
* **Build Artifacts:** Outputs optimized production bundle to `dist/`.
* **Production Deployment:** Configured for Vercel with single-page routing rewrites in `vercel.json`.

---

## 23. CODE QUALITY

### Code Quality Findings

| Category | Location | Finding | Severity |
| -------- | -------- | ------- | :------: |
| **Large Component File** | `src/pages/BankSoal.tsx` | 902 lines (42.3 KB). Handles package list, question list, package CRUD modals, question CRUD modals, and option scoring in a single file. | Medium |
| **Large Component File** | `src/pages/SimulasiCAT.tsx` | 701 lines (34.7 KB). Handles briefing, timer, question viewer, navigation grid, submit modal, and score evaluation in a single file. | Medium |
| **Large Library File** | `src/lib/insforge.ts` | 833 lines (26.1 KB). Combines SDK initialization, Auth, Package CRUD, Exam results, Mistake Bank, Flashcards, and Storage upload. | Medium |
| **Loose TypeScript Strictness** | `tsconfig.json:14-16` | `strict: false`, `noUnusedLocals: false`, `noUnusedParameters: false`. | Low |

---

## 24. KNOWN BUGS / SUSPICIOUS IMPLEMENTATION

```text
[CONFIRMED BUG]
Location: .gitignore
Evidence: .gitignore does not include .env, .env.local, dist, or node_modules.
Impact: Live credentials and node_modules could be accidentally staged and committed to git.

[LIKELY BUG]
Location: src/pages/SimulasiCAT.tsx:439
Evidence: The right control zone containing the 5-column question grid is marked 'hidden md:flex' without an alternative mobile button/drawer to view the question list.
Impact: On mobile screens (<768px), users cannot jump directly to specific question numbers.

[POSSIBLE ISSUE]
Location: src/lib/insforge.ts:336-352
Evidence: getQuestionPackages merges remote Insforge packages with localStorage packages by checking if local packages have questions. If a remote package has identical title but different questions, questions might overwrite unexpectedly.
Impact: Potential state drift between cloud database and local storage.
```

---

## 25. TECHNICAL DEBT

* **Architecture Debt:** `AppContext.tsx` and `insforge.ts` handle multiple disparate domains (exams, flashcards, mistakes, packages, storage) in monolithic files rather than decomposed modular domain services.
* **Security Debt:** Simulated client-side Google login and client-only admin email authorization.
* **Testing Debt:** Zero automated unit test suite (Vitest) for scoring formulas and spaced repetition calculations.
* **UI Debt:** Monolithic page files (`BankSoal.tsx` and `SimulasiCAT.tsx`) with nested inline modal dialogs that should be broken down into discrete sub-components.

---

## 26. DOCUMENTATION VS REALITY

| Feature / Requirement | PRD / Design Spec | Actual Code Implementation | Reality Status |
| --------------------- | ----------------- | -------------------------- | :------------: |
| **CAT BKN Simulator** | 110 min, TWK/TIU/TKP formulas, timer, passing grade | Fully implemented with option randomizer, number grid, uncertain flag, and evaluation report | **Documented + Implemented** |
| **Sang Tutor Syllabus** | 4 Chapters, 18 Sub-chapters, pathway progress | Fully implemented in `syllabus.ts` and `Latihan.tsx` with dynamic status badges | **Documented + Implemented** |
| **Mistake Bank Remedial**| Auto-ingest wrong answers, remedial drill | Fully implemented in `MistakeBank.tsx` and `AppContext.submitExam` | **Documented + Implemented** |
| **SKB Flashcards** | Spaced Repetition for UU 43/2009 & ANRI | Fully implemented in `Flashcards.tsx` and `FlashcardStudy.tsx` with SM-2 ease/interval updates | **Documented + Implemented** |
| **Canvas Image Stitcher**| Merge 2 book cuts vertically, upload to storage | Fully implemented in `ImageStitcher.tsx` with WebP export and Insforge Storage upload | **Documented + Implemented** |
| **JSON Question Importer**| Upload JSON with schema validator | Fully implemented in `ImportQuestions.tsx` with dynamic template generator | **Documented + Implemented** |
| **BYOK AI Assistant** | Google Gemini & Groq Cloud integration | Fully implemented in `AITutor.tsx` and `ai.ts` with multi-model fallback list | **Documented + Implemented** |
| **Backup & Recovery (FR-009)**| JSON export and import for all personal data | Fully implemented in `Settings.tsx` | **Documented + Implemented** |
| **Cloze Test (Fill-in-the-blank)**| Mentioned in PRD Scope | Not implemented; flashcards exist only as Q&A flip cards | **Documented + Not Implemented** |
| **Live Google OAuth2** | Mentioned in PRD Security section | Implemented as client-side simulated modal, not real OAuth2 redirect flow | **Partially Implemented** |

---

## 27. FILES THAT MATTER MOST

| File | Importance | Reason | Category |
| ---- | :--------: | ------ | -------- |
| `src/context/AppContext.tsx` | **Critical** | Central hub for all app data, exam evaluation logic, mistake recording, and CRUD operations | State & Logic |
| `src/lib/insforge.ts` | **Critical** | Dual-layer backend client managing Insforge PostgREST queries, LocalStorage sync, auth, and storage uploads | Database & API |
| `src/pages/SimulasiCAT.tsx` | **Critical** | The core user activity screen: CAT BKN simulator with timer, question grid, and result verdict | Core Feature UI |
| `src/lib/ai.ts` | **High** | BYOK LLM engine handling Google Gemini and Groq API calls with candidate model fallbacks | AI Integration |
| `src/lib/syllabus.ts` | **High** | Complete domain syllabus model of the Sang Tutor CPNS book with 18 sub-chapters and prompts | Domain Data |
| `src/pages/Latihan.tsx` | **High** | Primary structured learning pathway connecting syllabus progress with drill generation and AI tutor | Core Feature UI |
| `src/pages/MistakeBank.tsx` | **High** | Remedial practice engine allowing targeted mastery of previously failed questions | Core Feature UI |
| `src/pages/BankSoal.tsx` | **High** | Question repository and authoring tool with role-based discussion visibility gating | Data Management |
| `src/pages/FlashcardStudy.tsx`| **High** | Spaced Repetition memorization engine for Indonesian archival regulations | Core Feature UI |
| `src/pages/ImportQuestions.tsx`| **Medium** | Digitization gateway allowing bulk import of questions from AI-generated JSON | Data Tools |
| `src/pages/ImageStitcher.tsx` | **Medium** | Canvas utility for stitching multi-page question cuts and uploading to Insforge Storage | Media Tools |
| `src/context/AuthContext.tsx` | **Medium** | Authentication state, user profile session, and Insforge cloud connection settings | Auth & State |
| `src/context/ThemeContext.tsx`| **Medium** | Academic Light and Study Dark theme manager | UI / Theme |
| `insforge_schema.sql` | **High** | Complete PostgreSQL DDL defining database tables, relationships, indexes, and RLS policies | Database DDL |
| `src/types/index.ts` | **High** | TypeScript type contracts for all entities and states | Architecture |

---

## 28. ACTUAL APPLICATION ARCHITECTURE DIAGRAM

```text
                               ┌─────────────────────────────┐
                               │            USER             │
                               └──────────────┬──────────────┘
                                              │
                                              ▼
                               ┌─────────────────────────────┐
                               │   React 18.3 UI (Vite SPA)  │
                               │  ┌───────────────────────┐  │
                               │  │   Sidebar Navigation  │  │
                               │  │   Header & Role Badge │  │
                               │  └───────────────────────┘  │
                               └──────────────┬──────────────┘
                                              │
                      ┌───────────────────────┴───────────────────────┐
                      ▼                                               ▼
        ┌───────────────────────────┐                   ┌───────────────────────────┐
        │       Study Screens       │                   │       Tool Screens        │
        │ - Dashboard               │                   │ - Bank Soal (CRUD)        │
        │ - Latihan (Syllabus)      │                   │ - Import JSON             │
        │ - Simulasi CAT (BKN)      │                   │ - Image Stitcher (Canvas) │
        │ - Mistake Bank (Remedial) │                   │ - AI Tutor (BYOK)         │
        │ - Flashcards (Spaced Rep) │                   │ - Settings & Backup       │
        └─────────────┬─────────────┘                   └─────────────┬─────────────┘
                      │                                               │
                      └───────────────────────┬───────────────────────┘
                                              │
                                              ▼
                               ┌─────────────────────────────┐
                               │        Context Layer        │
                               │  - AppContext (Core State)  │
                               │  - AuthContext (Session)    │
                               │  - ThemeContext (Night Mode)│
                               └──────────────┬──────────────┘
                                              │
                                              ▼
                               ┌─────────────────────────────┐
                               │     Service / Lib Layer     │
                               │  - insforge.ts (BaaS Sync)  │
                               │  - ai.ts (Gemini & Groq)    │
                               │  - syllabus.ts (Domain)     │
                               └──────────────┬──────────────┘
                                              │
                      ┌───────────────────────┴───────────────────────┐
                      │ (Primary)                                     │ (BYOK AI)
                      ▼                                               ▼
        ┌───────────────────────────┐                   ┌───────────────────────────┐
        │    Insforge BaaS Cloud    │                   │       LLM Gateways        │
        │ - PostgreSQL Database     │                   │ - Google Gemini v1beta    │
        │ - Storage (exam-assets)   │                   │ - Groq Cloud Completions  │
        │ - Auth Token Management   │                   └───────────────────────────┘
        └─────────────┬─────────────┘
                      │
                      │ (Fallback / Offline Mirror)
                      ▼
        ┌───────────────────────────┐
        │   Browser LocalStorage    │
        │ - loloscat_packages       │
        │ - loloscat_results        │
        │ - loloscat_mistakes       │
        │ - loloscat_decks          │
        │ - loloscat_current_user   │
        │ - loloscat_ai_config      │
        └───────────────────────────┘
```

---

## 29. OVERALL HEALTH SNAPSHOT

| Area | Score / 10 | Evidence |
| ---- | :--------: | -------- |
| **Architecture** | **8.5 / 10** | Clean separation of concerns with dual-layer offline-first storage fallback, dedicated service abstraction for AI, and comprehensive syllabus domain modeling. |
| **Code Quality** | **7.5 / 10** | TypeScript coverage across all domain entities, clean component layouts, zero build errors; however, `BankSoal.tsx` (902 lines) and `SimulasiCAT.tsx` (701 lines) are oversized and `strict: false` is set in tsconfig. |
| **Security** | **5.0 / 10** | Unrestricted `OR auth.uid() IS NULL` in database RLS policies, client-side role authorization via email string matching, missing `.env` exclusions in `.gitignore`, and simulated Google login. |
| **Performance** | **8.5 / 10** | Zero heavy UI frameworks, client-side WebP image compression, instant local state updates, fast Vite bundling, and lightweight Google Fonts integration. |
| **UI/UX** | **9.0 / 10** | Excellent alignment with modern Indonesian exam prep products (AYOCPNS inspired), academic light and study dark themes, high visual clarity during CAT simulations, clear learning status indicators. |
| **Testing** | **6.5 / 10** | 100% pass on 6 TestSprite automated E2E frontend scenarios (TC001-TC008), but lacking unit tests (Vitest) for mathematical scoring and Spaced Repetition algorithms. |
| **Maintainability** | **7.5 / 10** | Clear folder hierarchy, well-documented type interfaces, but would benefit from refactoring monolithic pages into smaller sub-components. |
| **Reliability** | **8.5 / 10** | Offline-first data persistence ensures users never lose study progress if network or Insforge connection drops; multi-model AI fallback ensures high uptime for AI tutor. |
| **Documentation** | **9.0 / 10** | Detailed PRD (`prd_lolosCAT.md`), UX design specification (`design.md`), SQL schema (`insforge_schema.sql`), and Agent guides (`AGENTS.md`). |

---

## 30. FINAL MACHINE-READABLE SUMMARY

```text
PROJECT: LolosCAT (CPNS Arsiparis Ahli Pertama Study Workspace)
PLATFORM: Web Application (Desktop-first Responsive SPA)
FRAMEWORK: React 18.3.1 (Vite 6.1.0, TypeScript 5.7.2, Tailwind CSS 3.4.17)
ARCHITECTURE: Page-Centric SPA + React Context Layer + Dual Storage (Insforge PostgreSQL BaaS + Offline-First LocalStorage) + BYOK Multi-Model AI Service

FEATURE_COUNT: 14
SCREEN_COUNT: 13
API_COUNT: 11
DATABASE_ENTITIES: 6
TEST_COUNT: 6 (TestSprite Automated E2E Scenarios)

CRITICAL_FINDINGS:
1. .gitignore does not exclude .env or .env.local, posing risk of accidental credential commits.
2. PostgreSQL RLS policies contain 'OR auth.uid() IS NULL' across all 6 tables, allowing unauthenticated read/write access.

HIGH_FINDINGS:
1. Administrator privilege is resolved via client-side email string matching ('ryopraditya1001@gmail.com') without backend validation.
2. Google Login is a client-side mock simulation without real OAuth2/OIDC token verification.

MEDIUM_FINDINGS:
1. BYOK AI API keys are stored unencrypted in browser localStorage ('loloscat_ai_config').
2. Monolithic page files: BankSoal.tsx (902 lines), SimulasiCAT.tsx (701 lines), insforge.ts (833 lines).
3. AppContext holds all global domains in a single provider, causing broad component re-renders.

LOW_FINDINGS:
1. Question navigator grid in SimulasiCAT is hidden on mobile viewports (<768px) with no alternative drawer toggle.
2. tsconfig.json has 'strict: false'.

MAJOR_RISKS:
1. Database authorization bypass via permissive RLS policies.
2. Accidental credential leakage from unignored environment files.
3. Overwriting state in dual-layer sync if cloud and local IDs drift.

INCOMPLETE_FEATURES:
1. Live Google OAuth2 OIDC redirect authentication (currently simulated).
2. Cloze test (fill-in-the-blank) mode for regulation memory (currently flashcards only).

TECHNICAL_DEBT:
1. Refactor monolithic pages (BankSoal, SimulasiCAT) into modular sub-components.
2. Implement backend-enforced role claims in Insforge Auth.
3. Add Vitest unit test suite for passing grade scoring formulas and Spaced Repetition math.
4. Update .gitignore to include .env, .env.local, dist, and node_modules.

MOST_IMPORTANT_FILES:
1. src/context/AppContext.tsx (Core State & Exam Engine)
2. src/lib/insforge.ts (Dual-layer Data Client & BaaS Sync)
3. src/pages/SimulasiCAT.tsx (CAT BKN Exam Simulator UI)
4. src/lib/ai.ts (BYOK AI Multi-Model Service)
5. src/lib/syllabus.ts (Sang Tutor Syllabus Domain Model)
6. src/pages/Latihan.tsx (Structured Learning Pathway UI)
7. src/pages/MistakeBank.tsx (Error Remedial Engine)
8. insforge_schema.sql (PostgreSQL DDL & Security Policies)

OVERALL_STATUS: MVP COMPLETE & FUNCTIONALLY VERIFIED (Requires Security & Architecture Hardening prior to multi-user production)
```
