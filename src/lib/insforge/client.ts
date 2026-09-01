import { createClient } from '@insforge/sdk';
import { InsforgeConfig } from '../../types';
import { STORAGE_KEYS, safeGetItem, safeSetItem } from './storageAdapter';

// Initialize Insforge Config from LocalStorage or Environment Variables
export function getStoredConfig(): InsforgeConfig {
  const localConfig = safeGetItem(STORAGE_KEYS.CONFIG);
  if (localConfig) {
    try {
      return JSON.parse(localConfig);
    } catch {
      // ignore
    }
  }

  const baseUrl = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_INSFORGE_BASE_URL) || '';
  const anonKey = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_INSFORGE_ANON_KEY) || '';
  const bucketName = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_INSFORGE_STORAGE_BUCKET) || 'exam-assets';

  return {
    baseUrl,
    anonKey,
    bucketName,
    isConnected: Boolean(baseUrl && baseUrl.startsWith('http')),
  };
}

export function saveInsforgeConfig(config: Partial<InsforgeConfig>): InsforgeConfig {
  const current = getStoredConfig();
  const updated: InsforgeConfig = {
    ...current,
    ...config,
    isConnected: Boolean(config.baseUrl && config.baseUrl.startsWith('http')),
  };
  safeSetItem(STORAGE_KEYS.CONFIG, JSON.stringify(updated));
  reinitializeClient(updated);
  return updated;
}

// Helper to check if running in automated test environment
export function isTestEnvironment(): boolean {
  const proc = typeof globalThis !== 'undefined' ? (globalThis as any).process : undefined;
  if (proc && proc.env) {
    if (proc.env.NODE_ENV === 'test' || proc.env.VITEST || proc.env.TEST_MODE) {
      return !proc.env.TEST_LIVE_BACKEND;
    }
  }
  if (typeof import.meta !== 'undefined' && (import.meta as any).env?.MODE === 'test') {
    return !(import.meta as any).env?.VITE_TEST_LIVE_BACKEND;
  }
  return false;
}

// Global Insforge client instance
let insforgeClient: any = null;

export function createInsforgeInstance(config: InsforgeConfig) {
  if (isTestEnvironment()) {
    // In automated unit/integration test suites, run isolated from live remote network
    return null;
  }
  if (!config.baseUrl || !config.baseUrl.startsWith('http')) {
    return null;
  }
  try {
    return createClient({
      baseUrl: config.baseUrl,
      anonKey: config.anonKey || undefined,
    });
  } catch (err) {
    console.warn('Failed to initialize Insforge client:', err);
    return null;
  }
}

export function reinitializeClient(config: InsforgeConfig) {
  insforgeClient = createInsforgeInstance(config);
}

// Initial client creation
insforgeClient = createInsforgeInstance(getStoredConfig());

export function getClient() {
  return insforgeClient;
}

// Helper to check if remote Insforge is ready
export function isRemoteConnected(): boolean {
  return Boolean(insforgeClient && getStoredConfig().isConnected);
}

/**
 * Ensures that the InsForge SDK client has a valid session token for Realtime WebSocket.
 * If user is not logged in via backend Auth, performs a lightweight guest auth so
 * the WebSocket handshake succeeds seamlessly without requiring manual login.
 */
export async function ensureInsforgeRealtimeToken(): Promise<boolean> {
  const client = getClient();
  if (!client || !client.auth) return false;

  try {
    // Check if token already present
    if (client.tokenManager && client.tokenManager.getAccessToken()) {
      return true;
    }

    // Try background guest login so WebSocket gets a valid JWT token
    const guestEmail = 'guest.duel@loloscat.app';
    const guestPass = 'LolosCAT_Guest_Pass123!';

    const signInRes = await client.auth.signInWithPassword({
      email: guestEmail,
      password: guestPass,
    });

    if (signInRes?.data?.accessToken) {
      return true;
    }

    // If account doesn't exist yet, sign up
    const signUpRes = await client.auth.signUp({
      email: guestEmail,
      password: guestPass,
      name: 'Guest Player',
    });

    if (signUpRes?.data?.accessToken) {
      return true;
    }
  } catch (err) {
    console.debug('Background guest realtime token note:', err);
  }
  return false;
}
