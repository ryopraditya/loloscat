import { QuestionPackage, FlashcardDeck, LeaderboardEntry } from '../../types';
import { 
  INITIAL_PACKAGES, 
  INITIAL_FLASHCARD_DECKS, 
  INITIAL_MISTAKES, 
  INITIAL_EXAM_RESULTS,
  BENCHMARK_LEADERBOARD_ENTRIES
} from '../mockData';
import { STORAGE_KEYS, getLocal, setLocal } from './storageAdapter';

// Export all storage adapter functions
export * from './storageAdapter';

// Export client functions
export * from './client';

// Export auth functions
export * from './auth';

// Export packages and questions
export * from './packages';

// Export exam results
export * from './examResults';

// Export mistake bank
export * from './mistakes';

// Export flashcards
export * from './flashcards';

// Export leaderboard
export * from './leaderboard';

// Export storage upload
export * from './storage';

// Initialize seed data if not yet present
export function initializeLocalData() {
  // Clean legacy dummy packages from storage if present
  const storedPkgs = getLocal<QuestionPackage[]>(STORAGE_KEYS.PACKAGES, []);
  const cleanedPkgs = storedPkgs.filter(
    (p) => p.id !== 'pkg-skd-01' && p.id !== 'pkg-skb-01' && !p.id.startsWith('pkg-skd-')
  );
  if (cleanedPkgs.length !== storedPkgs.length) {
    setLocal(STORAGE_KEYS.PACKAGES, cleanedPkgs);
  }

  // Clean legacy dummy decks
  const storedDecks = getLocal<FlashcardDeck[]>(STORAGE_KEYS.DECKS, []);
  const cleanedDecks = storedDecks.filter(
    (d) => d.id !== 'deck-uu43-2009' && d.id !== 'deck-anri-norma'
  );
  if (cleanedDecks.length !== storedDecks.length) {
    setLocal(STORAGE_KEYS.DECKS, cleanedDecks);
  }

  // Clean legacy dummy leaderboard entries
  const storedLead = getLocal<LeaderboardEntry[]>(STORAGE_KEYS.LEADERBOARD, []);
  const cleanedLead = storedLead.filter((l) => !l.id.startsWith('lead-0'));
  if (cleanedLead.length !== storedLead.length) {
    setLocal(STORAGE_KEYS.LEADERBOARD, cleanedLead);
  }

  getLocal(STORAGE_KEYS.PACKAGES, INITIAL_PACKAGES);
  getLocal(STORAGE_KEYS.DECKS, INITIAL_FLASHCARD_DECKS);
  getLocal(STORAGE_KEYS.MISTAKES, INITIAL_MISTAKES);
  getLocal(STORAGE_KEYS.RESULTS, INITIAL_EXAM_RESULTS);
}

// Run local initialization
initializeLocalData();
