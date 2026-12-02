// Local storage keys
export const STORAGE_KEYS = {
  CONFIG: 'loloscat_backend_config',
  PACKAGES: 'loloscat_packages',
  QUESTIONS: 'loloscat_questions',
  RESULTS: 'loloscat_results',
  MISTAKES: 'loloscat_mistakes',
  DECKS: 'loloscat_decks',
  FLASHCARDS: 'loloscat_flashcards',
  USER: 'loloscat_current_user',
  LEADERBOARD: 'loloscat_leaderboard',
  DUEL_STATS: 'loloscat_duel_stats',
};

const USER_SESSION_KEYS = [
  STORAGE_KEYS.USER,
  STORAGE_KEYS.RESULTS,
  STORAGE_KEYS.MISTAKES,
  STORAGE_KEYS.DECKS,
  STORAGE_KEYS.PACKAGES,
  STORAGE_KEYS.QUESTIONS,
  STORAGE_KEYS.FLASHCARDS,
  STORAGE_KEYS.LEADERBOARD,
  STORAGE_KEYS.DUEL_STATS,
  'loloscat_duel_mmr',
  'loloscat_completed_plan_tasks',
  'loloscat_registered_users',
  'loloscat_selected_formation',
];

const memoryStore = new Map<string, string>();

export function safeGetItem(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const val = window.localStorage.getItem(key);
      if (val !== null) return val;
    }
  } catch {}
  return memoryStore.get(key) || null;
}

export function safeSetItem(key: string, value: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
  } catch {}
  memoryStore.set(key, value);
}

export function safeRemoveItem(key: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
  } catch {}
  memoryStore.delete(key);
}

export function safeClearStorage(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.clear();
    }
  } catch {}
  memoryStore.clear();
}

/**
 * Completely wipes all user session data, exam history, mistakes, flashcards,
 * duel MMR/bus state, and cached packages on logout (keeping only UI theme mode).
 */
export function clearAllUserSessionData(): void {
  for (const key of USER_SESSION_KEYS) {
    safeRemoveItem(key);
  }

  // Clear dynamic duel room bus keys in localStorage and memoryStore
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (
          k &&
          (k.startsWith('loloscat_duel_bus_') ||
            k.startsWith('loloscat_paused_session_') ||
            k.startsWith('sb-'))
        ) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => window.localStorage.removeItem(k));
    }
  } catch {}

  for (const k of Array.from(memoryStore.keys())) {
    if (k.startsWith('loloscat_duel_bus_') || k.startsWith('loloscat_paused_session_')) {
      memoryStore.delete(k);
    }
  }

  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem('loloscat_duel_pid');
    }
  } catch {}
}

export function getLocal<T>(key: string, fallback: T): T {
  const item = safeGetItem(key);
  if (!item) {
    safeSetItem(key, JSON.stringify(fallback));
    return fallback;
  }
  try {
    return JSON.parse(item);
  } catch {
    return fallback;
  }
}

export function setLocal<T>(key: string, value: T): void {
  safeSetItem(key, JSON.stringify(value));
}
