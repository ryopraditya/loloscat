# AGENTS.md

## Backend & Hosting

This project (**LolosCAT**) uses **Supabase** (PostgreSQL, Auth, Realtime, Storage) with a local browser fallback (`localStorage`) + bundled local JSON question banks (`src/data/questions/`), and **Firebase Hosting** (`cpns-ai-learning`) for static frontend deployment.

- **Supabase Project URL:** `https://cilkaplwocsyjhbotutc.supabase.co`
- **Schema & RLS:** See [supabase_schema.sql](file:///d:/DEVELOPMENT/LolosCAT/supabase_schema.sql).
- **Credentials:** App code reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from `.env.local` (never hardcode or commit secret/service_role keys).
- **Frontend Hosting:** [firebase.json](file:///d:/DEVELOPMENT/LolosCAT/firebase.json) & [.firebaserc](file:///d:/DEVELOPMENT/LolosCAT/.firebaserc).
