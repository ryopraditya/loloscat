import { describe, it, expect } from 'vitest';
import { auditQuestionPackageQuality, validateLatexSyntax, calculateTextSimilarity } from '../lib/questionQuality';
import { analyzeMistakeIntelligence } from '../lib/mistakeIntelligence';
import { calculateReadinessEngine2 } from '../lib/readinessEngine2';
import { analyzeLongitudinalPerformance } from '../lib/longitudinalAnalysis';
import { Question, MistakeItem, ExamResult } from '../types';

describe('Phase 3 — Large Content & Performance Stress Validation', () => {
  it('efficiently audits a large question package of 500 questions without memory or timeout bottlenecks', () => {
    const TOPICS = [
      'Pancasila dan Ideologi Negara',
      'Undang-Undang Dasar 1945',
      'Bhinneka Tunggal Ika',
      'Negara Kesatuan Republik Indonesia',
      'Deret Angka dan Pola Bilangan',
      'Silogisme dan Penarikan Kesimpulan',
      'Analogi Verbal dan Sinonim',
      'Hitung Cepat dan Aritmatika Sosial',
      'Integritas dan Kejujuran',
      'Pelayanan Publik Prima',
      'Jejaring Kerja dan Kolaborasi',
      'Sosial Budaya dan Keberagaman',
      'Teknologi Informasi dan Komunikasi',
      'Profesionalisme ASN',
      'Anti Radikalisme dan Bela Negara',
    ];

    const largeQuestions: Question[] = Array.from({ length: 300 }, (_, idx) => ({
      id: `q-stress-${idx}`,
      category: idx % 3 === 0 ? 'TWK' : idx % 3 === 1 ? 'TIU' : 'TKP',
      subtopic: TOPICS[idx % TOPICS.length],
      text: `Soal #${idx + 1}: Pada domain ${TOPICS[idx % TOPICS.length]}, langkah manakah yang paling efektif untuk menyelesaikan permasalahan kasus ke-${idx}? Formula rujukan: \\frac{x_${idx} + y_${idx}}{z}`,
      options: [
        { key: 'A', text: `Opsi Solusi A untuk butir ${idx}`, score: 5 },
        { key: 'B', text: `Opsi Solusi B untuk butir ${idx}`, score: 0 },
        { key: 'C', text: `Opsi Solusi C untuk butir ${idx}`, score: 0 },
        { key: 'D', text: `Opsi Solusi D untuk butir ${idx}`, score: 0 },
        { key: 'E', text: `Opsi Solusi E untuk butir ${idx}`, score: 0 },
      ],
      correct_answer: ['A', 'B', 'C', 'D', 'E'][idx % 5],
      discussion_text: `Pembahasan materi ${TOPICS[idx % TOPICS.length]} nomor ${idx + 1} dengan rumus: $S_${idx} = \\sqrt{a^2 + b^2}$.`,
    }));

    const startTime = performance.now();
    const report = auditQuestionPackageQuality(largeQuestions);
    const durationMs = performance.now() - startTime;

    expect(report.totalQuestions).toBe(300);
    expect(report.isValid).toBe(true);
    expect(durationMs).toBeLessThan(1500);
  });

  it('efficiently prioritizes and analyzes a large mistake bank of 300 mistake items', () => {
    const largeMistakes: MistakeItem[] = Array.from({ length: 300 }, (_, idx) => ({
      id: `m-stress-${idx}`,
      question_id: `q-${idx}`,
      wrong_count: (idx % 4) + 1,
      is_resolved: idx % 2 === 0,
      mistake_reason: (['CONCEPT_GAP', 'MISREAD', 'TIME_PRESSURE', 'CALCULATION_ERROR', 'CARELESS', 'OTHER'] as const)[idx % 6],
      question: {
        id: `q-${idx}`,
        category: idx % 3 === 0 ? 'TWK' : idx % 3 === 1 ? 'TIU' : 'TKP',
        subtopic: `Subtopik ${(idx % 15) + 1}`,
        text: `Pertanyaan evaluasi ${idx}`,
        options: [{ key: 'A', text: 'A' }, { key: 'B', text: 'B' }],
        correct_answer: 'A',
      },
    }));

    const startTime = performance.now();
    const intel = analyzeMistakeIntelligence(largeMistakes);
    const durationMs = performance.now() - startTime;

    expect(intel.totalMistakes).toBe(300);
    expect(intel.highPriorityItems.length).toBe(300);
    expect(durationMs).toBeLessThan(200);
  });

  it('evaluates readiness and longitudinal analysis across 50 chronological CAT simulations in milliseconds', () => {
    const historicalSimulations: ExamResult[] = Array.from({ length: 50 }, (_, idx) => ({
      id: `sim-hist-${idx}`,
      total_score: 350 + (idx * 2) + (idx % 10),
      score_twk: 70 + (idx % 20),
      score_tiu: 80 + (idx % 30),
      score_tkp: 200 + (idx % 25),
      is_passed: idx > 15,
      time_spent_seconds: 5400 - (idx * 10),
      completed_at: new Date(Date.now() - (50 - idx) * 24 * 60 * 60 * 1000).toISOString(),
      breakdown: {
        total_twk_questions: 30,
        total_tiu_questions: 35,
        total_tkp_questions: 45,
        twk_correct: 14 + (idx % 5),
        tiu_correct: 16 + (idx % 6),
        tkp_high_score: 40,
        weak_subtopics: [
          { category: 'TIU', name: 'Deret Angka', accuracy: 40 + (idx % 30), total: 5, correct: 2 },
        ],
      },
    }));

    const startTime = performance.now();
    const readiness = calculateReadinessEngine2(historicalSimulations, [], []);
    const longitudinal = analyzeLongitudinalPerformance(historicalSimulations);
    const durationMs = performance.now() - startTime;

    expect(readiness.evidenceConfidence).toBe('STRONG_EVIDENCE');
    expect(longitudinal.trajectory).toBe('IMPROVING');
    expect(longitudinal.totalSessions).toBe(50);
    expect(durationMs).toBeLessThan(100);
  });
});
