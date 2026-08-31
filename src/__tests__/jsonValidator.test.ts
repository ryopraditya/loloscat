import { describe, it, expect } from 'vitest';
import { validateQuestionsJSON } from '../lib/jsonValidator';

describe('JSON Question Validator (validateQuestionsJSON)', () => {
  it('validates a correct question array payload', () => {
    const payload = [
      {
        question_number: 1,
        category: 'TWK',
        subtopic: 'Pancasila',
        text: 'Apa dasar hukum kearsipan?',
        options: [
          { key: 'A', text: 'UU No. 43 Tahun 2009' },
          { key: 'B', text: 'UU No. 20 Tahun 2003' },
        ],
        correct_answer: 'A',
      },
    ];

    const result = validateQuestionsJSON(payload);
    expect(result.isValid).toBe(true);
    expect(result.errors.length).toBe(0);
    expect(result.questions.length).toBe(1);
  });

  it('rejects payload with missing required text and correct answer', () => {
    const malformed = [
      {
        question_number: 1,
        category: 'TIU',
        options: [{ key: 'A', text: 'Test' }],
      },
    ];

    const result = validateQuestionsJSON(malformed);
    expect(result.isValid).toBe(false);
    expect(result.errors.length).toBeGreaterThanOrEqual(2);
  });

  it('rejects payload when correct answer key does not exist in options', () => {
    const badKey = [
      {
        question_number: 1,
        category: 'TWK',
        text: 'Sample question?',
        options: [
          { key: 'A', text: 'Option A' },
          { key: 'B', text: 'Option B' },
        ],
        correct_answer: 'E', // E does not exist
      },
    ];

    const result = validateQuestionsJSON(badKey);
    expect(result.isValid).toBe(false);
    expect(result.errors[0]).toContain('tidak ditemukan di dalam opsi pilihan');
  });
});
