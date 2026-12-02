import { describe, it, expect } from 'vitest';
import { calculateExamScore } from '../lib/scoring';
import { QuestionPackage, Question } from '../types';

const mockQuestions: Question[] = [
  // 13 TWK questions (13 * 5 = 65 pts threshold)
  ...Array.from({ length: 13 }, (_, i) => ({
    id: `twk-${i + 1}`,
    package_id: 'pkg-1',
    question_number: i + 1,
    category: 'TWK' as const,
    subtopic: 'Pancasila',
    text: `TWK Question ${i + 1}`,
    options: [
      { key: 'A', text: 'Option A' },
      { key: 'B', text: 'Option B' },
    ],
    correct_answer: 'A',
    tags: ['TWK'],
  })),
  // 16 TIU questions (16 * 5 = 80 pts threshold)
  ...Array.from({ length: 16 }, (_, i) => ({
    id: `tiu-${i + 1}`,
    package_id: 'pkg-1',
    question_number: 14 + i,
    category: 'TIU' as const,
    subtopic: 'Deret',
    text: `TIU Question ${i + 1}`,
    options: [
      { key: 'A', text: 'Option A' },
      { key: 'B', text: 'Option B' },
    ],
    correct_answer: 'A',
    tags: ['TIU'],
  })),
  // 35 TKP questions (35 * 5 = 175 pts, threshold is 166)
  ...Array.from({ length: 35 }, (_, i) => ({
    id: `tkp-${i + 1}`,
    package_id: 'pkg-1',
    question_number: 30 + i,
    category: 'TKP' as const,
    subtopic: 'Pelayanan Publik',
    text: `TKP Question ${i + 1}`,
    options: [
      { key: 'A', text: 'Option A', score: 5 },
      { key: 'B', text: 'Option B', score: 4 },
      { key: 'C', text: 'Option C', score: 3 },
      { key: 'D', text: 'Option D', score: 2 },
      { key: 'E', text: 'Option E', score: 1 },
    ],
    correct_answer: 'A',
    tags: ['TKP'],
  })),
];

const mockPkg: QuestionPackage = {
  id: 'pkg-1',
  title: 'Simulasi SKD CPNS 2024',
  category: 'SKD',
  total_questions: mockQuestions.length,
  time_limit_minutes: 110,
  passing_grade_twk: 65,
  passing_grade_tiu: 80,
  passing_grade_tkp: 166,
  questions: mockQuestions,
};

describe('CAT Scoring Engine (calculateExamScore)', () => {
  it('correctly calculates 100% full correct score and passes SKD threshold', () => {
    const userAnswers: Record<string, string> = {};
    mockQuestions.forEach((q) => {
      userAnswers[q.id] = 'A';
    });

    const result = calculateExamScore({
      pkg: mockPkg,
      userAnswers,
      uncertainAnswers: {},
      timeSpentSeconds: 3600,
    });

    expect(result.scoreTwk).toBe(65);
    expect(result.scoreTiu).toBe(80);
    expect(result.scoreTkp).toBe(175);
    expect(result.totalScore).toBe(320);
    expect(result.isPassed).toBe(true);
    expect(result.correctCount).toBe(64);
    expect(result.wrongCount).toBe(0);
    expect(result.wrongQuestions.length).toBe(0);
  });

  it('correctly handles empty submissions (0 score, failed)', () => {
    const result = calculateExamScore({
      pkg: mockPkg,
      userAnswers: {},
      uncertainAnswers: {},
      timeSpentSeconds: 100,
    });

    expect(result.scoreTwk).toBe(0);
    expect(result.scoreTiu).toBe(0);
    expect(result.scoreTkp).toBe(0);
    expect(result.totalScore).toBe(0);
    expect(result.isPassed).toBe(false);
    expect(result.wrongCount).toBe(64);
  });

  it('correctly fails when TWK is threshold - 1 question (score 60 < 65)', () => {
    const userAnswers: Record<string, string> = {};
    mockQuestions.forEach((q) => {
      userAnswers[q.id] = 'A';
    });
    // Miss 1 TWK question
    userAnswers['twk-1'] = 'B';

    const result = calculateExamScore({
      pkg: mockPkg,
      userAnswers,
      uncertainAnswers: {},
      timeSpentSeconds: 3600,
    });

    expect(result.scoreTwk).toBe(60); // 12 * 5
    expect(result.scoreTiu).toBe(80);
    expect(result.scoreTkp).toBe(175);
    expect(result.isPassed).toBe(false);
  });

  it('correctly evaluates SKB package categories', () => {
    const skbQuestions: Question[] = Array.from({ length: 20 }, (_, i) => ({
      id: `skb-${i + 1}`,
      package_id: 'pkg-skb',
      question_number: i + 1,
      category: 'SKB' as const,
      subtopic: 'UU 16/1997 Statistik',
      text: `SKB Question ${i + 1}`,
      options: [
        { key: 'A', text: 'Option A' },
        { key: 'B', text: 'Option B' },
      ],
      correct_answer: 'A',
      tags: ['SKB'],
    }));

    const skbPkg: QuestionPackage = {
      id: 'pkg-skb',
      title: 'Drill SKB Statistisi BPS',
      category: 'SKB',
      total_questions: 20,
      time_limit_minutes: 30,
      questions: skbQuestions,
    };

    const userAnswers: Record<string, string> = {};
    skbQuestions.slice(0, 16).forEach((q) => {
      userAnswers[q.id] = 'A'; // 16/20 = 80% accuracy
    });

    const result = calculateExamScore({
      pkg: skbPkg,
      userAnswers,
      uncertainAnswers: {},
      timeSpentSeconds: 1200,
    });

    expect(result.scoreSkb).toBe(80);
    expect(result.isPassed).toBe(true);
  });
});
