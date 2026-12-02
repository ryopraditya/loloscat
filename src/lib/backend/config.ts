import { BackendConfig } from '../../types';
import { STORAGE_KEYS, safeGetItem, safeSetItem } from './storageAdapter';
import { supabaseConfig, isSupabaseReady, isTestEnvironment } from '../supabase';

export { isTestEnvironment };

export function getStoredConfig(): BackendConfig {
  const localConfig = safeGetItem(STORAGE_KEYS.CONFIG);
  if (localConfig) {
    try {
      const parsed = JSON.parse(localConfig);
      if (parsed && parsed.baseUrl && parsed.baseUrl.includes('supabase.co')) {
        return {
          ...parsed,
          isConnected: isSupabaseReady(),
          provider: isSupabaseReady() ? 'supabase' : 'local',
        };
      }
    } catch {
      // ignore invalid JSON
    }
  }

  return {
    baseUrl: supabaseConfig.url,
    publishableKey: supabaseConfig.publishableKey,
    bucketName: supabaseConfig.storageBucket,
    isConnected: isSupabaseReady(),
    provider: isSupabaseReady() ? 'supabase' : 'local',
  };
}

export function saveBackendConfig(config: Partial<BackendConfig>): BackendConfig {
  const current = getStoredConfig();
  const updated: BackendConfig = {
    ...current,
    ...config,
    isConnected: isSupabaseReady(),
    provider: isSupabaseReady() ? 'supabase' : 'local',
  };
  safeSetItem(STORAGE_KEYS.CONFIG, JSON.stringify(updated));
  return updated;
}

export function isRemoteConnected(): boolean {
  return isSupabaseReady();
}
