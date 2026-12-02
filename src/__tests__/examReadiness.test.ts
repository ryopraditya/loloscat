import { describe, it, expect } from 'vitest';
import { calculateExamReadiness } from '../lib/examReadiness';
import { ExamResult, MistakeItem, FlashcardDeck } from '../types';

describe('Exam Readiness Indicator', () => {
  it('calculates BELUM_SIAP for candidate with zero simulations and unresolved mistakes', () => {
    const report = calculateExamReadiness([], [], []);
    expect(report.compositeScore).toBeLessThan(50);
    expect(report.level).toBe('BELUM_SIAP');
    expect(report.recommendations.length).toBeGreaterThan(0);
  });

  it('calculates SIAP_TEMPUR or SANGAT_MATANG for high passing candidate with mastered decks', () => {
    const mockResults: ExamResult[] = Array(5).fill({
      id: 'res',
      user_id: 'u1',
      package_id: 'p1',
      package_title: 'SKD Official',
      category: 'SKD',
      total_score: 480,
      score_twk: 110,
      score_tiu: 145,
      score_tkp: 225,
      is_passed: true,
      time_spent_seconds: 5000,
      completed_at: new Date().toISOString(),
      correct_count: 98,
      wrong_count: 12,
      breakdown: { weak_subtopics: [] },
    });

    const mockMistakes: MistakeItem[] = [
      {
        id: 'm1',
        user_id: 'u1',
        question_id: 'q1',
        wrong_count: 1,
        is_resolved: true,
        created_at: new Date().toISOString(),
      },
    ];

    const mockDecks: FlashcardDeck[] = [
      {
        id: 'd1',
        user_id: 'u1',
        title: 'UU Statistik BPS',
        description: 'Deck Metodologi Statistik',
        total_cards: 20,
        mastery_percentage: 95,
        created_at: new Date().toISOString(),
        cards: [],
      },
    ];

    const report = calculateExamReadiness(mockResults, mockMistakes, mockDecks);
    expect(report.compositeScore).toBeGreaterThanOrEqual(75);
    expect(['SIAP_TEMPUR', 'SANGAT_MATANG']).toContain(report.level);
    expect(report.breakdown.mistakeResolutionRate).toBe(100);
  });
});
