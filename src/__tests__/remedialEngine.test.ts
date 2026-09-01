import { describe, it, expect } from 'vitest';
import { 
  analyzeWeakSubtopics, 
  generateAdaptiveRemedialPackage,
  calculateStudyStreak,
  generateStructuredStudyPlan
} from '../lib/remedialEngine';
import { ExamResult, MistakeItem, Question } from '../types';

describe('Adaptive Remedial Engine', () => {
  const mockMistakes: MistakeItem[] = [
    {
      id: 'm1',
      user_id: 'u1',
      question_id: 'q1',
      wrong_count: 3,
      is_resolved: false,
      created_at: new Date().toISOString(),
      question: {
        id: 'q1',
        category: 'TIU',
        subtopic: 'Silogisme',
        text: 'Semua A adalah B...',
        options: [
          { key: 'A', text: 'Opt A' },
          { key: 'B', text: 'Opt B' },
        ],
        correct_answer: 'A',
      },
    },
    {
      id: 'm2',
      user_id: 'u1',
      question_id: 'q2',
      wrong_count: 1,
      is_resolved: true,
      created_at: new Date().toISOString(),
      question: {
        id: 'q2',
        category: 'TWK',
        subtopic: 'Pancasila',
        text: 'Pancasila butir 2...',
        options: [
          { key: 'A', text: 'Opt A' },
          { key: 'B', text: 'Opt B' },
        ],
        correct_answer: 'B',
      },
    },
  ];

  const mockExamResults: ExamResult[] = [
    {
      id: 'res1',
      user_id: 'u1',
      package_id: 'p1',
      package_title: 'SKD Simulasi 1',
      category: 'SKD',
      total_score: 380,
      score_twk: 80,
      score_tiu: 110,
      score_tkp: 190,
      is_passed: true,
      time_spent_seconds: 4500,
      completed_at: new Date().toISOString(),
      correct_count: 75,
      wrong_count: 35,
      breakdown: {
        weak_subtopics: [{ category: 'TIU', name: 'Silogisme', accuracy: 33 }],
        subtopic_performance: {
          Silogisme: { category: 'TIU', total: 6, wrong: 4 },
          Pancasila: { category: 'TWK', total: 10, wrong: 2 },
        },
      },
    },
  ];

  it('ranks weak subtopics by priority score based on unresolved errors and failure rate', () => {
    const weaknesses = analyzeWeakSubtopics(mockExamResults, mockMistakes);
    expect(weaknesses.length).toBeGreaterThanOrEqual(2);
    // Silogisme should have higher priority because it has unresolved mistakes and lower accuracy
    expect(weaknesses[0].subtopic).toBe('Silogisme');
    expect(weaknesses[0].unresolvedMistakeCount).toBe(1);
    expect(weaknesses[0].accuracy).toBeLessThan(50);
  });

  it('generates an adaptive remedial question package targeting the weakest subtopics', () => {
    const weaknesses = analyzeWeakSubtopics(mockExamResults, mockMistakes);
    const mockQuestions: Question[] = [
      {
        id: 'q3',
        category: 'TIU',
        subtopic: 'Silogisme',
        text: 'Semua mamalia bernapas dengan paru-paru...',
        options: [{ key: 'A', text: 'Benar' }],
        correct_answer: 'A',
      },
    ];

    const result = generateAdaptiveRemedialPackage(weaknesses, mockQuestions, mockMistakes, 5);
    expect(result.packageMeta.category).toBe('DRILL');
    expect(result.packageMeta.title).toContain('Silogisme');
    expect(result.selectedQuestions.length).toBeGreaterThanOrEqual(1);
  });

  it('calculates genuine study streak from activity timestamps', () => {
    const today = new Date().toISOString();
    const yesterday = new Date(Date.now() - 86400000).toISOString();
    const twoDaysAgo = new Date(Date.now() - 172800000).toISOString();

    const activeResults: ExamResult[] = [
      {
        ...mockExamResults[0],
        completed_at: today,
      },
      {
        ...mockExamResults[0],
        id: 'res2',
        completed_at: yesterday,
      },
      {
        ...mockExamResults[0],
        id: 'res3',
        completed_at: twoDaysAgo,
      },
    ];

    const streak = calculateStudyStreak(activeResults, []);
    expect(streak.currentStreak).toBe(3);
    expect(streak.activeDates.length).toBe(3);
  });

  it('generates an explainable structured study plan with Today, This Week, Review, and Retake categories', () => {
    const plan = generateStructuredStudyPlan(mockExamResults, mockMistakes, [], []);
    expect(plan.today.length).toBeGreaterThan(0);
    expect(plan.thisWeek.length).toBeGreaterThan(0);
    expect(plan.review.length).toBeGreaterThan(0);
    expect(plan.overallSummary).toBeDefined();
    expect(plan.today.some((t) => t.subtopicTarget === 'Silogisme')).toBe(true);
  });
});
