import { describe, it, expect } from 'vitest';
import {
  SANG_TUTOR_SYLLABUS,
  getAllSubChapters,
  getSubChapterTemplateData,
} from '../lib/syllabus';

describe('CPNS 2026 Syllabus & Template Generator (syllabus.ts)', () => {
  it('loads all core CPNS 2026 categories and removes obsolete 2024 subtopics', () => {
    const all = getAllSubChapters();
    expect(all.length).toBeGreaterThan(15);

    const ids = new Set(all.map((s) => s.id));
    const names = new Set(all.map((s) => s.name));
    const categories = new Set(all.map((s) => s.category));

    expect(categories.has('TWK')).toBe(true);
    expect(categories.has('TIU')).toBe(true);
    expect(categories.has('TKP')).toBe(true);
    expect(categories.has('SKB')).toBe(true);

    // Obsolete 2024 TIU topics must be removed
    expect(ids.has('tiu-analogi')).toBe(false);
    expect(ids.has('tiu-ketaksamaan-gambar')).toBe(false);

    // Required 2026 KepmenPANRB No. 674/2026 topics must exist
    expect(ids.has('tiu-penalaran-induktif')).toBe(true);
    expect(ids.has('tiu-penalaran-matriks')).toBe(true);
    expect(names.has('Empat Konsensus Kebangsaan')).toBe(true);
    expect(names.has('Bahasa Indonesia')).toBe(true);
    expect(names.has('Adaptasi terhadap Perkembangan TIK')).toBe(true);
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
