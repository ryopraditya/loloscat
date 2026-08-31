import { describe, it, expect } from 'vitest';
import { calculateSM2 } from '../lib/spacedRepetition';
import { Flashcard } from '../types';

const baseCard: Flashcard = {
  id: 'card-1',
  deck_id: 'deck-1',
  front_text: 'Pengertian Arsip Dinamis',
  back_text: 'Arsip yang digunakan secara langsung dalam kegiatan pencipta arsip...',
  mastery_level: 1,
  interval_days: 1,
  ease_factor: 2.5,
  repetitions: 0,
  next_review_at: new Date().toISOString(),
};

describe('Spaced Repetition (calculateSM2)', () => {
  it('correctly increments mastery and multiplies interval on rating MUDAH', () => {
    const { updatedCard, updatedDeckMasteryPercentage } = calculateSM2(
      baseCard,
      'MUDAH',
      [baseCard]
    );

    expect(updatedCard.mastery_level).toBe(2);
    expect(updatedCard.interval_days).toBe(3); // 1 * 2.5 = 2.5 rounded to 3
    expect(updatedCard.ease_factor).toBe(2.65); // 2.5 + 0.15
    expect(updatedCard.repetitions).toBe(1);
    expect(updatedDeckMasteryPercentage).toBe(40); // 2 / 5 = 40%
  });

  it('correctly resets interval to 1 day and lowers ease on rating SULIT', () => {
    const advancedCard: Flashcard = {
      ...baseCard,
      mastery_level: 4,
      interval_days: 10,
      ease_factor: 2.5,
    };

    const { updatedCard } = calculateSM2(advancedCard, 'SULIT', [advancedCard]);

    expect(updatedCard.mastery_level).toBe(3);
    expect(updatedCard.interval_days).toBe(1);
    expect(updatedCard.ease_factor).toBe(2.3);
  });

  it('does not allow ease factor to drop below minimum 1.30', () => {
    const lowEaseCard: Flashcard = {
      ...baseCard,
      mastery_level: 0,
      interval_days: 1,
      ease_factor: 1.35,
    };

    const { updatedCard } = calculateSM2(lowEaseCard, 'SULIT', [lowEaseCard]);

    expect(updatedCard.ease_factor).toBe(1.3);
    expect(updatedCard.mastery_level).toBe(0);
  });
});
