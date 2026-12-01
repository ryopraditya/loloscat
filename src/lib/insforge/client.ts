import { InsforgeConfig } from '../../types';
import { STORAGE_KEYS, safeGetItem, safeSetItem } from './storageAdapter';
import { firebaseConfig, isFirebaseReady, isTestEnvironment } from '../firebase';

export { isTestEnvironment };

// Initialize Config from LocalStorage or Firebase Project Config
export function getStoredConfig(): InsforgeConfig {
  const localConfig = safeGetItem(STORAGE_KEYS.CONFIG);
  if (localConfig) {
    try {
      const parsed = JSON.parse(localConfig);
      if (parsed && parsed.baseUrl && !parsed.baseUrl.includes('insforge.app')) {
        return parsed;
      }
    } catch {
      // ignore invalid JSON
    }
  }

  return {
    baseUrl: `https://${firebaseConfig.authDomain}`,
    anonKey: `firebase-${firebaseConfig.projectId}`,
    bucketName: firebaseConfig.storageBucket,
    isConnected: isFirebaseReady(),
  };
}

export function saveInsforgeConfig(config: Partial<InsforgeConfig>): InsforgeConfig {
  const current = getStoredConfig();
  const updated: InsforgeConfig = {
    ...current,
    ...config,
    isConnected: Boolean((config.baseUrl || current.baseUrl) && (config.baseUrl || current.baseUrl).startsWith('http')),
  };
  safeSetItem(STORAGE_KEYS.CONFIG, JSON.stringify(updated));
  return updated;
}

export function createInsforgeInstance(_config: InsforgeConfig) {
  return null;
}

export function reinitializeClient(_config: InsforgeConfig) {
  // Firebase handles singleton initialization in src/lib/firebase.ts
}

export function getClient(): any {
  // Legacy InsForge client disabled after Firebase migration
  return null;
}

export function isRemoteConnected(): boolean {
  return isFirebaseReady();
}

export async function ensureInsforgeRealtimeToken(): Promise<boolean> {
  return isFirebaseReady();
}
