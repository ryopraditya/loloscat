import { describe, it, expect } from 'vitest';
import { 
  calculateDuelScore, 
  pickRandomQuestions, 
  generateClueForQuestion, 
  generateEliminatedOptions,
  simulateBotResponse,
  getMMRTier,
  DEFAULT_POWER_UPS
} from '../lib/duelEngine';
import { INITIAL_PACKAGES } from '../lib/mockData';
import { Question } from '../types';

describe('Duel Arena Engine', () => {
  it('calculates score with base points and speed bonus', () => {
    // Correct answer with 10s left out of 20s
    const result = calculateDuelScore({
      isCorrect: true,
      category: 'TWK',
      timeTaken: 10,
      timeLimit: 20,
      currentStreak: 1,
      doubleScoreActive: false,
    });

    // Base 100 + (10/20)*50 = 100 + 25 = 125, streak 1 = 1.0x -> 125
    expect(result.points).toBe(125);
    expect(result.multiplier).toBe(1.0);
  });

  it('applies streak multipliers correctly', () => {
    const streak2 = calculateDuelScore({
      isCorrect: true,
      category: 'TIU',
      timeTaken: 0,
      timeLimit: 20,
      currentStreak: 2,
      doubleScoreActive: false,
    });
    // Base 100 + 50 = 150 * 1.2 = 180
    expect(streak2.points).toBe(180);
    expect(streak2.multiplier).toBe(1.2);

    const streak4 = calculateDuelScore({
      isCorrect: true,
      category: 'TIU',
      timeTaken: 0,
      timeLimit: 20,
      currentStreak: 4,
      doubleScoreActive: false,
    });
    // Base 100 + 50 = 150 * 2.0 = 300
    expect(streak4.points).toBe(300);
    expect(streak4.multiplier).toBe(2.0);
  });

  it('applies double score power-up', () => {
    const doubleResult = calculateDuelScore({
      isCorrect: true,
      category: 'TWK',
      timeTaken: 10,
      timeLimit: 20,
      currentStreak: 1,
      doubleScoreActive: true,
    });
    // (100 + 25) * 1.0 * 2 = 250
    expect(doubleResult.points).toBe(250);
  });

  it('handles TKP weighted scores', () => {
    const tkpResult = calculateDuelScore({
      isCorrect: true,
      scoreWeight: 5,
      category: 'TKP',
      timeTaken: 20,
      timeLimit: 20,
      currentStreak: 1,
      doubleScoreActive: false,
    });
    // (5 * 20) + 0 = 100
    expect(tkpResult.points).toBe(100);
  });

  it('returns 0 points for incorrect answers in TWK/TIU', () => {
    const wrong = calculateDuelScore({
      isCorrect: false,
      category: 'TWK',
      timeTaken: 5,
      timeLimit: 20,
      currentStreak: 0,
      doubleScoreActive: false,
    });
    expect(wrong.points).toBe(0);
  });

  it('picks random questions from packages according to requested count', () => {
    const mockPackages = [
      {
        id: 'p1',
        title: 'Test Pkg',
        category: 'SKD' as const,
        description: '',
        total_questions: 3,
        time_limit_minutes: 100,
        passing_grade_twk: 65,
        passing_grade_tiu: 80,
        passing_grade_tkp: 166,
        is_public: true,
        created_at: '',
        questions: [
          { id: 'q1', category: 'TWK' as const, text: 'Q1', options: [{ key: 'A', text: '1' }], correct_answer: 'A' },
          { id: 'q2', category: 'TIU' as const, text: 'Q2', options: [{ key: 'A', text: '2' }], correct_answer: 'A' },
          { id: 'q3', category: 'TKP' as const, text: 'Q3', options: [{ key: 'A', text: '3' }], correct_answer: 'A' },
        ],
      },
    ];
    const questions = pickRandomQuestions(mockPackages, 2);
    expect(questions.length).toBe(2);
  });

  it('eliminates 2 incorrect options in 50:50 power-up', () => {
    const sampleQ: Question = {
      id: 'q-test-1',
      category: 'TWK',
      text: 'Test question',
      correct_answer: 'B',
      options: [
        { key: 'A', text: 'Option A' },
        { key: 'B', text: 'Option B' },
        { key: 'C', text: 'Option C' },
        { key: 'D', text: 'Option D' },
        { key: 'E', text: 'Option E' },
      ],
    };

    const eliminated = generateEliminatedOptions(sampleQ);
    expect(eliminated.length).toBe(2);
    expect(eliminated).not.toContain('B');
  });

  it('generates clue for question correctly', () => {
    const sampleQ: Question = {
      id: 'q-test-2',
      category: 'TWK',
      subtopic: 'Pancasila',
      text: 'Test',
      correct_answer: 'A',
      options: [],
    };
    const clue = generateClueForQuestion(sampleQ);
    expect(clue).toContain('Petunjuk TWK');
    expect(clue).toContain('Pancasila');
  });

  it('correctly categorizes MMR tier ranks', () => {
    expect(getMMRTier(100).name).toBe('Calon Praja');
    expect(getMMRTier(500).name).toBe('Praja Muda');
    expect(getMMRTier(1500).name).toBe('Statistisi Ahli Pertama');
    expect(getMMRTier(3000).name).toBe('Grandmaster ASN');
  });
});
