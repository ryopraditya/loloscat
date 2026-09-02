import { describe, it, expect } from 'vitest';
import { sanitizeCsvCell } from '../lib/csvImporter';
import { calculateExamScore } from '../lib/scoring';
import { calculateReadinessEngine2 } from '../lib/readinessEngine2';
import { Question, ExamResult, QuestionPackage } from '../types';

describe('Sprint 3 Security Boundary & Integrity Verification', () => {
  it('strictly escapes CSV formula injection attack vectors', () => {
    expect(sanitizeCsvCell('=SUM(A1:A10)')).toBe("'=SUM(A1:A10)");
    expect(sanitizeCsvCell('+cmd|/c calc')).toBe("'+cmd|/c calc");
    expect(sanitizeCsvCell('-2+3*cmd')).toBe("'-2+3*cmd");
    expect(sanitizeCsvCell('@HYPERLINK(url)')).toBe("'@HYPERLINK(url)");
    expect(sanitizeCsvCell('Normal text')).toBe('Normal text');
  });

  it('authoritatively recomputes exam scores and rejects forged client score claims', () => {
    const mockQuestions: Question[] = [
      {
        id: 'q1',
        category: 'TWK',
        text: 'Soal TWK',
        options: [{ key: 'A', text: 'Benar', score: 5 }, { key: 'B', text: 'Salah', score: 0 }],
        correct_answer: 'A',
      },
      {
        id: 'q2',
        category: 'TIU',
        text: 'Soal TIU',
        options: [{ key: 'A', text: 'Benar', score: 5 }, { key: 'B', text: 'Salah', score: 0 }],
        correct_answer: 'A',
      },
      {
        id: 'q3',
        category: 'TKP',
        text: 'Soal TKP',
        options: [
          { key: 'A', text: 'Opsi 5', score: 5 },
          { key: 'B', text: 'Opsi 4', score: 4 },
        ],
        correct_answer: 'A',
      },
    ];

    const mockPkg: QuestionPackage = {
      id: 'pkg-sec',
      title: 'Security Test Pkg',
      category: 'SKD',
      total_questions: 3,
      time_limit_minutes: 10,
      questions: mockQuestions,
    };

    // Client falsely submitted answer B for q1 and q2, but forged score to 500
    const userAnswers = { q1: 'B', q2: 'B', q3: 'B' };

    // Authoritative calculation
    const authoritative = calculateExamScore({
      pkg: mockPkg,
      userAnswers,
      uncertainAnswers: {},
      timeSpentSeconds: 120,
    });
    expect(authoritative.scoreTwk).toBe(0); // 0, not forged 150
    expect(authoritative.scoreTiu).toBe(0); // 0, not forged 175
    expect(authoritative.scoreTkp).toBe(4); // 4 points from option B
    expect(authoritative.totalScore).toBe(4); // Authoritative score is 4
    expect(authoritative.isPassed).toBe(false);
  });

  it('enforces transparent readiness disclaimer and does not overclaim on limited dataset', () => {
    const singleResult: ExamResult[] = [
      {
        id: 'r-1',
        total_score: 500, // Very high score
        score_twk: 120,
        score_tiu: 150,
        score_tkp: 230,
        is_passed: true,
        time_spent_seconds: 4000,
        breakdown: { weak_subtopics: [] },
      },
    ];

    const report = calculateReadinessEngine2(singleResult, [], []);
    // With only 1 simulation, evidence confidence must be LIMITED_EVIDENCE
    expect(report.evidenceConfidence).toBe('LIMITED_EVIDENCE');
    expect(report.readinessDisclaimer).toContain('bukan jaminan mutlak');
  });
});
