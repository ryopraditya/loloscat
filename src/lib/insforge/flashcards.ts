import { FlashcardDeck, Flashcard } from '../../types';
import { INITIAL_FLASHCARD_DECKS } from '../mockData';
import { calculateSM2, FlashcardRating } from '../spacedRepetition';
import { STORAGE_KEYS, getLocal, setLocal } from './storageAdapter';

export async function getFlashcardDecks(): Promise<FlashcardDeck[]> {
  return getLocal<FlashcardDeck[]>(STORAGE_KEYS.DECKS, INITIAL_FLASHCARD_DECKS);
}

export async function updateFlashcardRating(
  deckId: string,
  cardId: string,
  rating: FlashcardRating
): Promise<void> {
  const decks = getLocal<FlashcardDeck[]>(STORAGE_KEYS.DECKS, INITIAL_FLASHCARD_DECKS);
  const deck = decks.find((d) => d.id === deckId);
  if (!deck || !deck.cards) return;

  const card = deck.cards.find((c) => c.id === cardId);
  if (!card) return;

  const { updatedCard, updatedDeckMasteryPercentage } = calculateSM2(card, rating, deck.cards);

  const updatedDecks = decks.map((d) => {
    if (d.id !== deckId || !d.cards) return d;
    return {
      ...d,
      mastery_percentage: updatedDeckMasteryPercentage,
      cards: d.cards.map((c) => (c.id === cardId ? updatedCard : c)),
    };
  });

  setLocal(STORAGE_KEYS.DECKS, updatedDecks);
}

export async function createFlashcardDeck(
  deck: Omit<FlashcardDeck, 'id'>,
  cards: Omit<Flashcard, 'id' | 'deck_id'>[] = []
): Promise<FlashcardDeck> {
  const newDeckId = 'deck-' + Math.random().toString(36).substring(2, 9);
  const newDeck: FlashcardDeck = {
    ...deck,
    id: newDeckId,
    total_cards: cards.length,
    mastery_percentage: 0,
    created_at: new Date().toISOString(),
    cards: cards.map((c, idx) => ({
      ...c,
      id: 'card-' + newDeckId + '-' + (idx + 1),
      deck_id: newDeckId,
      mastery_level: 0,
      interval_days: 1,
      ease_factor: 2.5,
      repetitions: 0,
      next_review_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    })),
  };

  const current = getLocal<FlashcardDeck[]>(STORAGE_KEYS.DECKS, INITIAL_FLASHCARD_DECKS);
  const updated = [newDeck, ...current];
  setLocal(STORAGE_KEYS.DECKS, updated);
  return newDeck;
}

export async function addCardToDeck(
  deckId: string,
  card: Omit<Flashcard, 'id' | 'deck_id'>
): Promise<Flashcard | null> {
  const decks = getLocal<FlashcardDeck[]>(STORAGE_KEYS.DECKS, INITIAL_FLASHCARD_DECKS);
  const deck = decks.find((d) => d.id === deckId);
  if (!deck) return null;

  const newCardId = 'card-' + deckId + '-' + Math.random().toString(36).substring(2, 7);
  const newCard: Flashcard = {
    ...card,
    id: newCardId,
    deck_id: deckId,
    mastery_level: 0,
    interval_days: 1,
    ease_factor: 2.5,
    repetitions: 0,
    next_review_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
  };

  const updatedDecks = decks.map((d) => {
    if (d.id !== deckId) return d;
    const existingCards = d.cards || [];
    return {
      ...d,
      total_cards: existingCards.length + 1,
      cards: [...existingCards, newCard],
    };
  });

  setLocal(STORAGE_KEYS.DECKS, updatedDecks);
  return newCard;
}

export async function deleteDeck(deckId: string): Promise<void> {
  const decks = getLocal<FlashcardDeck[]>(STORAGE_KEYS.DECKS, INITIAL_FLASHCARD_DECKS);
  const filtered = decks.filter((d) => d.id !== deckId);
  setLocal(STORAGE_KEYS.DECKS, filtered);
}
