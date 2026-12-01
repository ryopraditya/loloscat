import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getStorage, FirebaseStorage } from 'firebase/storage';
import { getAnalytics, isSupported as isAnalyticsSupported, Analytics } from 'firebase/analytics';

export function isTestEnvironment(): boolean {
  const proc = typeof globalThis !== 'undefined' ? (globalThis as { process?: { env?: Record<string, string | undefined> } }).process : undefined;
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

const env = (typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, string | undefined> }).env) || {};

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || 'AIzaSyAOoMnqTVRX306vtGpY6hNjmlwGhVtx4FA',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'cpns-ai-learning.firebaseapp.com',
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'cpns-ai-learning',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || 'cpns-ai-learning.firebasestorage.app',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '1037200858014',
  appId: env.VITE_FIREBASE_APP_ID || '1:1037200858014:web:22527dec2196b035a1548f',
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID || 'G-R4G5X6KTW0',
};

let firebaseApp: FirebaseApp | null = null;
let firebaseAuth: Auth | null = null;
let firestoreDb: Firestore | null = null;
let firebaseStorage: FirebaseStorage | null = null;
let firebaseAnalytics: Analytics | null = null;

if (!isTestEnvironment() && typeof window !== 'undefined' && firebaseConfig.apiKey && firebaseConfig.projectId) {
  try {
    firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    firebaseAuth = getAuth(firebaseApp);
    firestoreDb = getFirestore(firebaseApp);
    firebaseStorage = getStorage(firebaseApp);

    isAnalyticsSupported()
      .then((supported) => {
        if (supported && firebaseApp && firebaseConfig.measurementId) {
          firebaseAnalytics = getAnalytics(firebaseApp);
        }
      })
      .catch(() => {
        // Ignore analytics initialization errors in blocked/headless environments
      });
  } catch (err) {
    console.warn('Failed to initialize Firebase:', err);
  }
}

export { firebaseApp, firebaseAuth, firestoreDb, firebaseStorage, firebaseAnalytics };

export function isFirebaseReady(): boolean {
  return Boolean(firebaseApp && firestoreDb && firebaseAuth);
}

/**
 * Strips undefined values recursively so Firestore setDoc/updateDoc never rejects on undefined fields.
 */
export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const cleaned: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        cleaned[k] = stripUndefined(v);
      }
    }
    return cleaned as T;
  }
  return value;
}
