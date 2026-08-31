import { describe, it, expect } from 'vitest';
import {
  SANG_TUTOR_SYLLABUS,
  getAllSubChapters,
  getSubChapterTemplateData
} from '../lib/syllabus';

describe('Sang Tutor Syllabus & Template Generator (syllabus.ts)', () => {
  it('loads all core CPNS categories with sub-chapters', () => {
    const all = getAllSubChapters();
    expect(all.length).toBeGreaterThan(15);

    const categories = new Set(all.map((s) => s.category));
    expect(categories.has('TWK')).toBe(true);
    expect(categories.has('TIU')).toBe(true);
    expect(categories.has('TKP')).toBe(true);
    expect(categories.has('SKB')).toBe(true);
  });

  it('generates a valid importable template for a selected sub-chapter', () => {
    const subChapter = SANG_TUTOR_SYLLABUS[0].subChapters[0];
    const template = getSubChapterTemplateData(subChapter);

    expect(Array.isArray(template)).toBe(true);
    expect(template.length).toBeGreaterThanOrEqual(1);

    const q1 = template[0];
    expect(q1.options.length).toBe(5);
    expect(q1.correct_answer).toBeDefined();
    expect(q1.subtopic).toBe(subChapter.name);
  });
});