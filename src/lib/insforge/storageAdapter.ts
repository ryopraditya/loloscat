// Local storage keys
export const STORAGE_KEYS = {
  CONFIG: 'loloscat_insforge_config',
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

// Resilient memory-fallback storage adapter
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
