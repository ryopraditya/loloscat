import { describe, it, expect } from 'vitest';
import { generateAdaptiveStudyPlan2 } from '../lib/adaptivePlanner';
import { ExamResult, MistakeItem, FlashcardDeck } from '../types';

describe('Adaptive Study Plan 2.0 Engine', () => {
  const mockResults: ExamResult[] = [
    {
      id: 'res-1',
      package_id: 'pkg-1',
      package_title: 'Simulasi 1',
      total_score: 360,
      score_twk: 60, // Critical
      score_tiu: 55, // Critical
      score_tkp: 245,
      is_passed: false,
      time_spent_seconds: 5200,
      created_at: new Date().toISOString(),
      breakdown: {
        total_twk_questions: 30,
        total_tiu_questions: 35,
        total_tkp_questions: 45,
        twk_correct: 12,
        tiu_correct: 11,
        tkp_high_score: 45,
        weak_subtopics: [
          { category: 'TIU', name: 'Deret Bilangan', accuracy: 30, total: 5, correct: 1 },
          { category: 'TWK', name: 'Nasionalisme', accuracy: 40, total: 5, correct: 2 },
        ],
      },
    },
  ];

  const mockMistakes: MistakeItem[] = [
    {
      id: 'm1',
      user_id: 'u1',
      question_id: 'q1',
      wrong_count: 2,
      is_resolved: false,
      mistake_reason: 'CONCEPT_GAP',
      created_at: new Date().toISOString(),
    },
  ];

  it('generates a structured 7-day schedule with balanced targets', () => {
    const plan = generateAdaptiveStudyPlan2(mockResults, mockMistakes, [], 'BALANCED');
    expect(plan.weeklySchedule).toHaveLength(7);
    expect(plan.targetDailyQuestions).toBe(30);
    expect(plan.weeklyTargetQuestions).toBe(210);
    expect(plan.weeklySchedule.some((s) => s.category === 'SIMULATION')).toBe(true);
    expect(plan.weeklySchedule.some((s) => s.category === 'MISTAKE_REVIEW')).toBe(true);
  });

  it('tracks task completions and updates progress percentage', () => {
    const completed = ['plan-day-1', 'plan-day-2'];
    const plan = generateAdaptiveStudyPlan2(mockResults, mockMistakes, [], 'BALANCED', completed);
    expect(plan.completedTasksCount).toBe(2);
    expect(plan.overallProgressPercentage).toBe(Math.round((2 / 7) * 100));
  });

  it('adjusts intensity settings for light and intensive learners', () => {
    const lightPlan = generateAdaptiveStudyPlan2(mockResults, mockMistakes, [], 'LIGHT');
    const intensivePlan = generateAdaptiveStudyPlan2(mockResults, mockMistakes, [], 'INTENSIVE');
    expect(lightPlan.targetDailyQuestions).toBe(15);
    expect(intensivePlan.targetDailyQuestions).toBe(50);
  });
});
