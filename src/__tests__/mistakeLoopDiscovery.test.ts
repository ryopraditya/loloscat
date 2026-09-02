import { describe, it, expect } from 'vitest';
import { buildMistakeLoop3 } from '../lib/mistakeLoop3';
import { rankRecommendedPackages } from '../lib/contentDiscovery';
import { MistakeItem, QuestionPackage, ExamResult } from '../types';

describe('Mistake Loop 3.0 & Content Discovery Engine', () => {
  const mockMistakes: MistakeItem[] = [
    {
      id: 'm-1',
      question_id: 'q-1',
      wrong_count: 3, // Repeated & high priority
      is_resolved: false,
      mistake_reason: 'CONCEPT_GAP',
      last_attempt_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
      question: {
        id: 'q-1',
        category: 'TIU',
        subtopic: 'Silogisme',
        text: 'Semua A adalah B...',
        options: [{ key: 'A', text: 'Benar' }, { key: 'B', text: 'Salah' }],
        correct_answer: 'A',
      },
    },
    {
      id: 'm-2',
      question_id: 'q-2',
      wrong_count: 1,
      is_resolved: true,
      mistake_reason: 'MISREAD',
      question: {
        id: 'q-2',
        category: 'TWK',
        subtopic: 'Pancasila',
        text: 'Pancasila...',
        options: [{ key: 'A', text: 'A' }],
        correct_answer: 'A',
      },
    },
  ];

  const mockPackages: QuestionPackage[] = [
    {
      id: 'pkg-skd',
      title: 'Simulasi CAT Lengkap 110 Soal',
      category: 'SKD',
      total_questions: 110,
      time_limit_minutes: 100,
    },
    {
      id: 'pkg-tiu',
      title: 'Drill Penalaran & Silogisme TIU HOTS',
      category: 'TIU',
      total_questions: 30,
      time_limit_minutes: 30,
    },
    {
      id: 'pkg-twk',
      title: 'Paket Pemantapan TWK',
      category: 'TWK',
      total_questions: 30,
      time_limit_minutes: 30,
    },
  ];

  const mockResults: ExamResult[] = [
    {
      id: 'res-1',
      package_id: 'pkg-skd',
      package_title: 'Simulasi CAT Lengkap 110 Soal',
      total_score: 340,
      score_twk: 75,
      score_tiu: 55, // Critical TIU (< 80)
      score_tkp: 210,
      is_passed: false,
      time_spent_seconds: 5200,
      breakdown: {
        weak_subtopics: [],
      },
    },
  ];

  it('generates a prioritized remedial queue with actionable remediation types', () => {
    const loopReport = buildMistakeLoop3(mockMistakes);
    expect(loopReport.totalLoggedMistakes).toBe(2);
    expect(loopReport.unresolvedCount).toBe(1);
    expect(loopReport.repeatedCount).toBe(1);
    expect(loopReport.priorityQueue[0].id).toBe('m-1'); // highest priority
    expect(loopReport.priorityQueue[0].priorityTier).toBe('CRITICAL');
    expect(loopReport.priorityQueue[0].recommendedAction).toBe('CONCEPT_REVIEW');
  });

  it('ranks packages deterministically matching learner critical subtests and mistake topics', () => {
    const ranked = rankRecommendedPackages(mockPackages, mockResults, mockMistakes);
    expect(ranked.length).toBe(3);
    // TIU package has critical boost + silogisme subtopic match from mistake bank
    expect(ranked[0].package.id).toBe('pkg-tiu');
    expect(ranked[0].badgeLabel).toContain('TIU');
  });
});
