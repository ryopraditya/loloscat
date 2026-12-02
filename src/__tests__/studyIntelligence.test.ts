import { describe, it, expect } from 'vitest';
import { calculatePersonalStudyIntelligence } from '../lib/personalIntelligence';
import { 
  analyzeMistakeIntelligence, 
  calculateMistakePriorityScore, 
  getMistakeSpacingStatus,
  extractTargetedRemedialQuestions 
} from '../lib/mistakeIntelligence';
import { ExamResult, MistakeItem, FlashcardDeck } from '../types';

describe('Personal Study Intelligence & Mistake Intelligence', () => {
  const mockResults: ExamResult[] = [
    {
      id: 'res-1',
      package_id: 'pkg-1',
      package_title: 'Simulasi Mandiri 1',
      total_score: 380,
      score_twk: 75, // Safe (>65)
      score_tiu: 60, // Critical (<80)
      score_tkp: 245, // Safe (>166)
      is_passed: false,
      time_spent_seconds: 5400, // 90 mins -> 5400 / 110 ≈ 49s/q (Optimal)
      created_at: new Date().toISOString(),
      breakdown: {
        total_twk_questions: 30,
        total_tiu_questions: 35,
        total_tkp_questions: 45,
        twk_correct: 15,
        tiu_correct: 12,
        tkp_high_score: 45,
        weak_subtopics: [
          { category: 'TIU', name: 'Deret Bilangan', accuracy: 40, total: 5, correct: 2 },
          { category: 'TWK', name: 'Nasionalisme', accuracy: 60, total: 5, correct: 3 },
        ],
      },
    },
    {
      id: 'res-2',
      package_id: 'pkg-2',
      package_title: 'Simulasi Mandiri 2',
      total_score: 395,
      score_twk: 80,
      score_tiu: 65, // Still critical
      score_tkp: 250,
      is_passed: false,
      time_spent_seconds: 5000,
      created_at: new Date().toISOString(),
      breakdown: {
        total_twk_questions: 30,
        total_tiu_questions: 35,
        total_tkp_questions: 45,
        twk_correct: 16,
        tiu_correct: 13,
        tkp_high_score: 45,
        weak_subtopics: [
          { category: 'TIU', name: 'Deret Bilangan', accuracy: 20, total: 5, correct: 1 },
        ],
      },
    },
  ];

  const mockMistakes: MistakeItem[] = [
    {
      id: 'm1',
      user_id: 'u1',
      question_id: 'q1',
      wrong_count: 3, // Repeated mistake!
      is_resolved: false,
      mistake_reason: 'CONCEPT_GAP',
      notes: 'Lupa rumus beda tingkat 2',
      created_at: new Date().toISOString(),
      question: {
        id: 'q1',
        category: 'TIU',
        subtopic: 'Deret Bilangan',
        text: 'Deret bilangan: 2, 5, 10, 17, ...',
        options: [
          { key: 'A', text: '26', score: 5 },
          { key: 'B', text: '24', score: 0 },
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
      mistake_reason: 'CARELESS',
      created_at: new Date().toISOString(),
      question: {
        id: 'q2',
        category: 'TWK',
        subtopic: 'Pancasila',
        text: 'Pancasila disahkan pada tanggal...',
        options: [
          { key: 'A', text: '18 Agustus 1945', score: 5 },
          { key: 'B', text: '17 Agustus 1945', score: 0 },
        ],
        correct_answer: 'A',
      },
    },
  ];

  const mockDecks: FlashcardDeck[] = [
    {
      id: 'd1',
      title: 'Statistisi Ahli Pertama BPS',
      category: 'SKB',
      card_count: 20,
      mastery_percentage: 85,
    },
  ];

  it('calculates subtest readiness with explicit delta to passing grades', () => {
    const report = calculatePersonalStudyIntelligence(mockResults, mockMistakes, mockDecks);
    expect(report.subtests.tiu.status).toBe('CRITICAL');
    expect(report.subtests.tiu.deltaToPassingGrade).toBeLessThan(0); // below 80
    expect(report.subtests.twk.status).toBe('SAFE');
    expect(report.subtests.tkp.status).toBe('SAFE');
    expect(report.topWeakSubtopics.length).toBeGreaterThan(0);
    expect(report.suggestedActions.some((a) => a.category === 'TIU')).toBe(true);
  });

  it('evaluates speed and consistency indicators deterministically', () => {
    const report = calculatePersonalStudyIntelligence(mockResults, mockMistakes, mockDecks);
    expect(report.speed.status).toBe('OPTIMAL');
    expect(report.consistency.standardDeviation).toBeGreaterThan(0);
    expect(report.consistency.consistencyIndex).toBeGreaterThan(50);
  });

  it('calculates mistake priority score with wrong count and reason weighting', () => {
    const priority1 = calculateMistakePriorityScore(mockMistakes[0]); // wrong_count 3 + unresolved + CONCEPT_GAP
    const priority2 = calculateMistakePriorityScore(mockMistakes[1]); // wrong_count 1 + resolved + CARELESS
    expect(priority1).toBeGreaterThan(priority2);
  });

  it('identifies repeated mistakes and produces targeted remedial sets', () => {
    const intel = analyzeMistakeIntelligence(mockMistakes);
    expect(intel.totalMistakes).toBe(2);
    expect(intel.unresolvedCount).toBe(1);
    expect(intel.repeatedMistakesCount).toBe(1);
    expect(intel.highPriorityItems[0].isRepeated).toBe(true);
    expect(intel.topReasons.some((r) => r.reason === 'CONCEPT_GAP')).toBe(true);

    const remedialQuestions = extractTargetedRemedialQuestions(mockMistakes, 5);
    expect(remedialQuestions).toHaveLength(2);
    expect(remedialQuestions[0].id).toBe('q1'); // highest priority first
  });
});
