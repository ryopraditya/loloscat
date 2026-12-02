import { FlashcardDeck, Flashcard } from '../../types';
import { INITIAL_FLASHCARD_DECKS } from '../mockData';
import { calculateSM2, FlashcardRating } from '../spacedRepetition';
import { STORAGE_KEYS, getLocal, setLocal } from './storageAdapter';
import { supabase } from '../supabase';

async function getActiveUserId(): Promise<string | null> {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session?.user?.id || null;
  } catch {
    return null;
  }
}

export async function getFlashcardDecks(): Promise<FlashcardDeck[]> {
  const uid = await getActiveUserId();
  if (supabase && uid) {
    try {
      const { data: decksData, error: decksErr } = await supabase
        .from('flashcard_decks')
        .select('*')
        .order('created_at', { ascending: false });

      if (!decksErr && decksData && decksData.length > 0) {
        const { data: cardsData } = await supabase.from('flashcards').select('*');
        return decksData.map((d: any) => ({
          ...d,
          cards: (cardsData || []).filter((c: any) => c.deck_id === d.id),
        })) as FlashcardDeck[];
      }
    } catch (err) {
      console.warn('Supabase getFlashcardDecks error, using local fallback:', err);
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

  const updatedDecks = decks.map((d) => {
    if (d.id !== deckId || !d.cards) return d;
    return {
      ...d,
      mastery_percentage: updatedDeckMasteryPercentage,
      cards: d.cards.map((c) => (c.id === cardId ? updatedCard : c)),
    };
  });

  setLocal(STORAGE_KEYS.DECKS, updatedDecks);

  const uid = await getActiveUserId();
  if (supabase && uid) {
    try {
      await supabase
        .from('flashcard_decks')
        .update({ mastery_percentage: updatedDeckMasteryPercentage })
        .eq('id', deckId);
      await supabase
        .from('flashcards')
        .update({
          mastery_level: updatedCard.mastery_level,
          interval_days: updatedCard.interval_days,
          ease_factor: updatedCard.ease_factor,
          repetitions: updatedCard.repetitions,
          last_reviewed_at: updatedCard.last_reviewed_at || new Date().toISOString(),
          next_review_at: updatedCard.next_review_at,
        })
        .eq('id', cardId);
    } catch (err) {
      console.warn('Supabase updateFlashcardRating error:', err);
    }
  }
}

export async function createFlashcardDeck(
  deck: Omit<FlashcardDeck, 'id'>,
  cards: Omit<Flashcard, 'id' | 'deck_id'>[] = []
): Promise<FlashcardDeck> {
  const newDeckId = 'deck-' + Math.random().toString(36).substring(2, 9);
  const uid = await getActiveUserId();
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

  if (supabase && uid) {
    try {
      const { error: deckErr } = await supabase.from('flashcard_decks').insert([
        {
          id: newDeckId,
          user_id: uid,
          title: newDeck.title,
          category: newDeck.category || null,
          description: newDeck.description || null,
          regulation_ref: newDeck.regulation_ref || null,
          total_cards: newDeck.total_cards || 0,
          mastery_percentage: 0,
          is_public: Boolean(newDeck.is_public),
        },
      ]);
      if (!deckErr && newDeck.cards && newDeck.cards.length > 0) {
        await supabase.from('flashcards').insert(
          newDeck.cards.map((c) => ({
            id: c.id,
            deck_id: newDeckId,
            front_text: c.front_text,
            back_text: c.back_text,
            explanation: c.explanation || null,
            category: c.category || null,
            mastery_level: c.mastery_level,
            interval_days: c.interval_days,
            ease_factor: c.ease_factor,
            repetitions: c.repetitions,
            next_review_at: c.next_review_at,
          }))
        );
      }
    } catch (err) {
      console.warn('Supabase createFlashcardDeck error:', err);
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

  const uid = await getActiveUserId();
  if (supabase && uid) {
    try {
      await supabase.from('flashcards').insert([
        {
          id: newCard.id,
          deck_id: deckId,
          front_text: newCard.front_text,
          back_text: newCard.back_text,
          explanation: newCard.explanation || null,
          category: newCard.category || null,
          mastery_level: newCard.mastery_level,
          interval_days: newCard.interval_days,
          ease_factor: newCard.ease_factor,
          repetitions: newCard.repetitions,
          next_review_at: newCard.next_review_at,
        },
      ]);
      await supabase
        .from('flashcard_decks')
        .update({ total_cards: (deck.cards?.length || 0) + 1 })
        .eq('id', deckId);
    } catch (err) {
      console.warn('Supabase addCardToDeck error:', err);
    }
  }

  return newCard;
}

export async function deleteDeck(deckId: string): Promise<void> {
  const decks = getLocal<FlashcardDeck[]>(STORAGE_KEYS.DECKS, INITIAL_FLASHCARD_DECKS);
  const filtered = decks.filter((d) => d.id !== deckId);
  setLocal(STORAGE_KEYS.DECKS, filtered);

  const uid = await getActiveUserId();
  if (supabase && uid) {
    try {
      await supabase.from('flashcard_decks').delete().eq('id', deckId);
    } catch (err) {
      console.warn('Supabase deleteDeck error:', err);
    }
  }
}
