import { describe, it, expect } from 'vitest';
import { 
  normalizeTextFingerprint, 
  calculateTextSimilarity, 
  validateLatexSyntax, 
  auditQuestionPackageQuality 
} from '../lib/questionQuality';
import { Question } from '../types';

describe('Question Quality & Duplicate Detection Engine', () => {
  it('normalizes text into fingerprint consistently', () => {
    const textA = 'Pancasila sebagai Dasar Negara Indonesia?!';
    const textB = 'pancasila  sebagai dasar negara indonesia...';
    expect(normalizeTextFingerprint(textA)).toBe(normalizeTextFingerprint(textB));
  });

  it('calculates text similarity and detects duplicates', () => {
    const text1 = 'Pancasila merupakan landasan ideologi dan falsafah hidup bangsa Indonesia sejak tahun 1945.';
    const text2 = 'Pancasila merupakan landasan ideologi dan falsafah hidup bangsa Indonesia sejak thn 1945.';
    const sim = calculateTextSimilarity(text1, text2);
    expect(sim).toBeGreaterThanOrEqual(0.85);
  });

  it('validates LaTeX curly braces pairing', () => {
    expect(validateLatexSyntax('\\frac{1}{2}').isValid).toBe(true);
    expect(validateLatexSyntax('\\frac{1}{2').isValid).toBe(false);
    expect(validateLatexSyntax('x^2 + y^2 = z^2').isValid).toBe(true);
  });

  it('audits question packages for malformed fields, missing discussions, and duplicates', () => {
    const mockQuestions: Question[] = [
      {
        id: 'q1',
        category: 'TWK',
        subtopic: 'Pancasila',
        text: 'Pancasila adalah ideologi terbuka yang...',
        options: [
          { key: 'A', text: 'Benar', score: 5 },
          { key: 'B', text: 'Salah', score: 0 },
          { key: 'C', text: 'Ragu', score: 0 },
          { key: 'D', text: 'Netral', score: 0 },
        ],
        correct_answer: 'A',
        discussion_text: 'Pembahasan lengkap...',
      },
      {
        id: 'q2',
        category: 'TIU',
        subtopic: 'Analogi',
        text: '', // Empty text error
        options: [
          { key: 'A', text: 'Opt A' },
          { key: 'B', text: 'Opt B' },
        ],
        correct_answer: 'Z', // Invalid key error
        discussion_text: '', // Missing discussion warning
      },
      {
        id: 'q3',
        category: 'TWK',
        subtopic: 'Pancasila',
        text: 'Pancasila adalah ideologi terbuka yang...', // Duplicate of q1
        options: [
          { key: 'A', text: 'Benar' },
          { key: 'B', text: 'Salah' },
          { key: 'C', text: 'Ragu' },
          { key: 'D', text: 'Netral' },
        ],
        correct_answer: 'A',
        discussion_text: 'Pembahasan...',
      }
    ];

    const report = auditQuestionPackageQuality(mockQuestions);
    expect(report.isValid).toBe(false);
    expect(report.errorCount).toBeGreaterThan(0);
    expect(report.duplicatePairs.length).toBeGreaterThanOrEqual(1);
    expect(report.issues.some((i) => i.code === 'EMPTY_TEXT')).toBe(true);
    expect(report.issues.some((i) => i.code === 'INVALID_CORRECT_KEY')).toBe(true);
  });

  it('detects suspicious consecutive answer patterns', () => {
    const consecutiveQuestions: Question[] = [
      { id: '1', category: 'TWK', text: 'Soal 1', options: [{ key: 'A', text: 'Opt' }, { key: 'B', text: 'Opt' }], correct_answer: 'A' },
      { id: '2', category: 'TWK', text: 'Soal 2', options: [{ key: 'A', text: 'Opt' }, { key: 'B', text: 'Opt' }], correct_answer: 'A' },
      { id: '3', category: 'TWK', text: 'Soal 3', options: [{ key: 'A', text: 'Opt' }, { key: 'B', text: 'Opt' }], correct_answer: 'A' },
      { id: '4', category: 'TWK', text: 'Soal 4', options: [{ key: 'A', text: 'Opt' }, { key: 'B', text: 'Opt' }], correct_answer: 'A' },
    ];
    const report = auditQuestionPackageQuality(consecutiveQuestions);
    expect(report.issues.some((i) => i.code === 'SUSPICIOUS_CONSECUTIVE_KEYS')).toBe(true);
  });
});

