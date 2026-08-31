/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_INSFORGE_BASE_URL: string;
  readonly VITE_INSFORGE_ANON_KEY: string;
  readonly VITE_INSFORGE_STORAGE_BUCKET: string;
  readonly VITE_GEMINI_API_KEY: string;
  readonly VITE_GROQ_API_KEY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
