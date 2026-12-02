import { createClient, SupabaseClient } from '@supabase/supabase-js';

export function isTestEnvironment(): boolean {
  const proc =
    typeof globalThis !== 'undefined'
      ? (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
      : undefined;
  if (proc && proc.env) {
    if (proc.env.NODE_ENV === 'test' || proc.env.VITEST || proc.env.TEST_MODE) {
      return !proc.env.TEST_LIVE_BACKEND;
    }
  }
  if (typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, unknown> }).env?.MODE === 'test') {
    return !(import.meta as { env?: Record<string, unknown> }).env?.VITE_TEST_LIVE_BACKEND;
  }
  return false;
}

function normalizeSupabaseUrl(rawUrl: string): string {
  return rawUrl
    .trim()
    .replace(/\/rest\/v1\/?$/i, '')
    .replace(/\/+$/, '');
}

const env =
  (typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, string | undefined> }).env) || {};

const RAW_SUPABASE_URL = env.VITE_SUPABASE_URL || 'https://cilkaplwocsyjhbotutc.supabase.co';
const SUPABASE_URL = normalizeSupabaseUrl(RAW_SUPABASE_URL);
const SUPABASE_PUBLISHABLE_KEY =
  env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_Eio4tIphoojNtcd_5cWljg_1LVaaAAh';
const SUPABASE_STORAGE_BUCKET = env.VITE_SUPABASE_STORAGE_BUCKET || 'exam-assets';

export const supabaseConfig = {
  url: SUPABASE_URL,
  publishableKey: SUPABASE_PUBLISHABLE_KEY,
  storageBucket: SUPABASE_STORAGE_BUCKET,
};

let supabase: SupabaseClient | null = null;

if (!isTestEnvironment() && SUPABASE_URL.startsWith('https://') && SUPABASE_PUBLISHABLE_KEY) {
  try {
    supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  } catch (err) {
    console.warn('Failed to initialize Supabase client:', err);
  }
}

export { supabase };

export function isSupabaseReady(): boolean {
  return Boolean(supabase);
}
