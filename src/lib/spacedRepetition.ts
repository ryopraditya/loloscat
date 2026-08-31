import { Flashcard, FlashcardDeck } from '../types';

export type FlashcardRating = 'SULIT' | 'CUKUP' | 'MUDAH';

export interface SRCalculationResult {
  updatedCard: Flashcard;
  updatedDeckMasteryPercentage: number;
}

/**
 * Calculates new retention interval and ease factor using SM-2 algorithm.
 */
export function calculateSM2(
  card: Flashcard,
  rating: FlashcardRating,
  allDeckCards: Flashcard[]
): SRCalculationResult {
  const updatedCard = { ...card };
  updatedCard.interval_days = Number(updatedCard.interval_days) || 1;
  updatedCard.ease_factor = Number(updatedCard.ease_factor || (updatedCard as any).easiness_factor) || 2.5;
  updatedCard.mastery_level = Number(updatedCard.mastery_level) || 0;
  updatedCard.repetitions = Number(updatedCard.repetitions) || 0;

  if (rating === 'SULIT') {
    updatedCard.mastery_level = Math.max(0, updatedCard.mastery_level - 1);
    updatedCard.interval_days = 1;
    updatedCard.ease_factor = Math.max(1.3, Number((updatedCard.ease_factor - 0.2).toFixed(2)));
  } else if (rating === 'CUKUP') {
    updatedCard.interval_days = Math.max(1, Math.round(updatedCard.interval_days * 1.5));
  } else if (rating === 'MUDAH') {
    updatedCard.mastery_level = Math.min(5, updatedCard.mastery_level + 1);
    updatedCard.interval_days = Math.max(2, Math.round(updatedCard.interval_days * updatedCard.ease_factor));
    updatedCard.ease_factor = Number((updatedCard.ease_factor + 0.15).toFixed(2));
  }

  updatedCard.repetitions += 1;
  const now = new Date();
  updatedCard.last_reviewed_at = now.toISOString();
  const nextMs = now.getTime() + (updatedCard.interval_days || 1) * 86400000;
  updatedCard.next_review_at = new Date(nextMs).toISOString();

  // Recalculate deck mastery
  const safeDeckCards = Array.isArray(allDeckCards) ? allDeckCards : [card];
  const otherCards = safeDeckCards.filter((c) => c && c.id !== card.id);
  const totalMastery = otherCards.reduce((acc, c) => acc + (Number(c?.mastery_level) || 0), 0) + updatedCard.mastery_level;
  const totalPossible = (safeDeckCards.length || 1) * 5;
  const updatedDeckMasteryPercentage = Math.round((totalMastery / totalPossible) * 100);

  return {
    updatedCard,
    updatedDeckMasteryPercentage,
  };
}
