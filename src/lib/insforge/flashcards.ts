import { collection, doc, getDocs, setDoc, deleteDoc } from 'firebase/firestore';
import { FlashcardDeck, Flashcard } from '../../types';
import { INITIAL_FLASHCARD_DECKS } from '../mockData';
import { calculateSM2, FlashcardRating } from '../spacedRepetition';
import { STORAGE_KEYS, getLocal, setLocal } from './storageAdapter';
import { firestoreDb, firebaseAuth, stripUndefined } from '../firebase';

export async function getFlashcardDecks(): Promise<FlashcardDeck[]> {
  if (firestoreDb && firebaseAuth?.currentUser) {
    try {
      const snap = await getDocs(collection(firestoreDb, 'flashcard_decks'));
      if (!snap.empty) {
        return snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<FlashcardDeck, 'id'>),
        }));
      }
    } catch (err) {
      console.warn('Firestore getFlashcardDecks error, using local fallback:', err);
    }
  }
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

  let updatedDeck: FlashcardDeck | undefined;
  const updatedDecks = decks.map((d) => {
    if (d.id !== deckId || !d.cards) return d;
    updatedDeck = {
      ...d,
      mastery_percentage: updatedDeckMasteryPercentage,
      cards: d.cards.map((c) => (c.id === cardId ? updatedCard : c)),
    };
    return updatedDeck;
  });

  setLocal(STORAGE_KEYS.DECKS, updatedDecks);

  if (firestoreDb && firebaseAuth?.currentUser && updatedDeck) {
    try {
      await setDoc(doc(firestoreDb, 'flashcard_decks', deckId), stripUndefined(updatedDeck));
    } catch (err) {
      console.warn('Firestore updateFlashcardRating error:', err);
    }
  }
}

export async function createFlashcardDeck(
  deck: Omit<FlashcardDeck, 'id'>,
  cards: Omit<Flashcard, 'id' | 'deck_id'>[] = []
): Promise<FlashcardDeck> {
  const newDeckId = 'deck-' + Math.random().toString(36).substring(2, 9);
  const uid = firebaseAuth?.currentUser?.uid;
  const newDeck: FlashcardDeck = {
    ...deck,
    id: newDeckId,
    ...(uid ? { user_id: uid } : {}),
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

  if (firestoreDb && uid) {
    try {
      await setDoc(doc(firestoreDb, 'flashcard_decks', newDeckId), stripUndefined(newDeck));
    } catch (err) {
      console.warn('Firestore createFlashcardDeck error:', err);
    }
  }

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

  let targetDeck: FlashcardDeck | undefined;
  const updatedDecks = decks.map((d) => {
    if (d.id !== deckId) return d;
    const existingCards = d.cards || [];
    targetDeck = {
      ...d,
      total_cards: existingCards.length + 1,
      cards: [...existingCards, newCard],
    };
    return targetDeck;
  });

  setLocal(STORAGE_KEYS.DECKS, updatedDecks);

  if (firestoreDb && firebaseAuth?.currentUser && targetDeck) {
    try {
      await setDoc(doc(firestoreDb, 'flashcard_decks', deckId), stripUndefined(targetDeck));
    } catch (err) {
      console.warn('Firestore addCardToDeck error:', err);
    }
  }

  return newCard;
}

export async function deleteDeck(deckId: string): Promise<void> {
  const decks = getLocal<FlashcardDeck[]>(STORAGE_KEYS.DECKS, INITIAL_FLASHCARD_DECKS);
  const filtered = decks.filter((d) => d.id !== deckId);
  setLocal(STORAGE_KEYS.DECKS, filtered);

  if (firestoreDb && firebaseAuth?.currentUser) {
    try {
      await deleteDoc(doc(firestoreDb, 'flashcard_decks', deckId));
    } catch (err) {
      console.warn('Firestore deleteDeck error:', err);
    }
  }
}
