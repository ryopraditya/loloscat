import { InsforgeConfig } from '../../types';
import { STORAGE_KEYS, safeGetItem, safeSetItem } from './storageAdapter';
import { supabaseConfig, isSupabaseReady, isTestEnvironment } from '../supabase';

export { isTestEnvironment };

export function getStoredConfig(): InsforgeConfig {
  const localConfig = safeGetItem(STORAGE_KEYS.CONFIG);
  if (localConfig) {
    try {
      const parsed = JSON.parse(localConfig);
      if (parsed && parsed.baseUrl && !parsed.baseUrl.includes('insforge.app') && !parsed.baseUrl.includes('firebaseapp.com')) {
        return parsed;
      }
    } catch {
      // ignore invalid JSON
    }
  }

  return {
    baseUrl: supabaseConfig.url,
    anonKey: supabaseConfig.publishableKey,
    bucketName: supabaseConfig.storageBucket,
    isConnected: isSupabaseReady(),
  };
}

export function saveInsforgeConfig(config: Partial<InsforgeConfig>): InsforgeConfig {
  const current = getStoredConfig();
  const nextUrl = config.baseUrl || current.baseUrl;
  const updated: InsforgeConfig = {
    ...current,
    ...config,
    isConnected: Boolean(nextUrl && nextUrl.startsWith('http')),
  };
  safeSetItem(STORAGE_KEYS.CONFIG, JSON.stringify(updated));
  return updated;
}

export function createInsforgeInstance(_config: InsforgeConfig) {
  return null;
}

export function reinitializeClient(_config: InsforgeConfig) {
  // Supabase client is initialized as a singleton in src/lib/supabase.ts
}

export function getClient(): any {
  // Legacy client disabled after Supabase migration
  return null;
}

export function isRemoteConnected(): boolean {
  return isSupabaseReady();
}

export async function ensureInsforgeRealtimeToken(): Promise<boolean> {
  return isSupabaseReady();
}
