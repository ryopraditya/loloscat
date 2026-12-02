import { QuestionPackage, FlashcardDeck, LeaderboardEntry } from '../../types';
import {
  INITIAL_PACKAGES,
  INITIAL_FLASHCARD_DECKS,
  INITIAL_MISTAKES,
  INITIAL_EXAM_RESULTS,
} from '../mockData';
import { STORAGE_KEYS, getLocal, setLocal } from './storageAdapter';

export * from './storageAdapter';
export * from './config';
export * from './auth';
export * from './packages';
export * from './examResults';
export * from './mistakes';
export * from './flashcards';
export * from './leaderboard';
export * from './storage';
export * from './platformConfig';
export * from './admin';
export * from './examSessions';

export function initializeLocalData() {
  const storedPkgs = getLocal<QuestionPackage[]>(STORAGE_KEYS.PACKAGES, []);
  const cleanedPkgs = storedPkgs.filter(
    (p) => p.id !== 'pkg-skd-01' && p.id !== 'pkg-skb-01' && !p.id.startsWith('pkg-skd-')
  );
  if (cleanedPkgs.length !== storedPkgs.length) {
    setLocal(STORAGE_KEYS.PACKAGES, cleanedPkgs);
  }

  const storedDecks = getLocal<FlashcardDeck[]>(STORAGE_KEYS.DECKS, []);
  const cleanedDecks = storedDecks.filter((d) => !d.id.startsWith('deck-'));
  if (cleanedDecks.length !== storedDecks.length) {
    setLocal(STORAGE_KEYS.DECKS, cleanedDecks);
  }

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

initializeLocalData();
