import { describe, it, expect } from 'vitest';
import { calculateReadinessEngine2 } from '../lib/readinessEngine2';
import { analyzeLongitudinalPerformance } from '../lib/longitudinalAnalysis';
import { ExamResult, MistakeItem, FlashcardDeck } from '../types';

describe('Readiness Engine 2.0 & Longitudinal Performance Analysis', () => {
  const mockResults: ExamResult[] = [
    {
      id: 'res-3',
      total_score: 410,
      score_twk: 85,
      score_tiu: 90,
      score_tkp: 235,
      is_passed: true,
      time_spent_seconds: 4800,
      completed_at: '2026-09-02T01:00:00Z',
      breakdown: {
        total_twk_questions: 30,
        total_tiu_questions: 35,
        total_tkp_questions: 45,
        twk_correct: 17,
        tiu_correct: 18,
        tkp_high_score: 45,
        weak_subtopics: [
          { category: 'TIU', name: 'Deret Angka', accuracy: 40, total: 5, correct: 2 },
        ],
      },
    },
    {
      id: 'res-2',
      total_score: 390,
      score_twk: 80,
      score_tiu: 85,
      score_tkp: 225,
      is_passed: true,
      time_spent_seconds: 5100,
      completed_at: '2026-09-01T01:00:00Z',
      breakdown: {
        total_twk_questions: 30,
        total_tiu_questions: 35,
        total_tkp_questions: 45,
        twk_correct: 16,
        tiu_correct: 17,
        tkp_high_score: 45,
        weak_subtopics: [
          { category: 'TIU', name: 'Deret Angka', accuracy: 50, total: 5, correct: 2 },
        ],
      },
    },
    {
      id: 'res-1',
      total_score: 360,
      score_twk: 70,
      score_tiu: 65,
      score_tkp: 225,
      is_passed: false,
      time_spent_seconds: 5600,
      completed_at: '2026-08-30T01:00:00Z',
      breakdown: {
        total_twk_questions: 30,
        total_tiu_questions: 35,
        total_tkp_questions: 45,
        twk_correct: 14,
        tiu_correct: 13,
        tkp_high_score: 45,
        weak_subtopics: [
          { category: 'TIU', name: 'Deret Angka', accuracy: 20, total: 5, correct: 1 },
        ],
      },
    },
  ];

  const mockMistakes: MistakeItem[] = [
    {
      id: 'm1',
      question_id: 'q1',
      wrong_count: 2,
      is_resolved: true,
      mistake_reason: 'CONCEPT_GAP',
    },
    {
      id: 'm2',
      question_id: 'q2',
      wrong_count: 1,
      is_resolved: false,
      mistake_reason: 'CARELESS',
    },
  ];

  it('evaluates readiness without overclaiming and categorizes evidence level', () => {
    const report = calculateReadinessEngine2(mockResults, mockMistakes, []);
    expect(report.evidenceConfidence).toBe('MODERATE_EVIDENCE');
    expect(report.subtests.twk.status).toBe('SAFE'); // avg 78 >= 65 + 10
    expect(report.subtests.tkp.status).toBe('SAFE');
    expect(report.overallReadinessIndex).toBeGreaterThan(0);
    expect(report.readinessDisclaimer).toContain('bukan jaminan mutlak');
  });

  it('analyzes longitudinal trajectory and detects improving score trend', () => {
    const report = analyzeLongitudinalPerformance(mockResults);
    expect(report.hasSufficientData).toBe(true);
    expect(report.trajectory).toBe('IMPROVING'); // From 360 to 410 (+50)
    expect(report.latestScore).toBe(410);
    expect(report.allTimeWorstScore).toBe(360);
    expect(report.allTimeBestScore).toBe(410);
    expect(report.recurringWeakSubtopics.some((w) => w.subtopic === 'Deret Angka')).toBe(true);
  });
});
