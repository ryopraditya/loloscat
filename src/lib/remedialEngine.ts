import { ExamResult, MistakeItem, Question, QuestionPackage, ExamCategory } from '../types';

export interface SubtopicWeakness {
  category: ExamCategory | string;
  subtopic: string;
  totalEncountered: number;
  totalWrong: number;
  accuracy: number; // 0 - 100%
  unresolvedMistakeCount: number;
  priorityScore: number; // Higher means more critical to drill
}

export interface RemedialDrillConfig {
  targetSubtopics: string[];
  questionCount: number;
  timeLimitMinutes: number;
  packageTitle: string;
}

/**
 * Computes weakness diagnostics across past exam results and mistake items.
 */
export function analyzeWeakSubtopics(
  examResults: ExamResult[],
  mistakes: MistakeItem[],
  allAvailableQuestions: Question[] = []
): SubtopicWeakness[] {
  const statsMap: Record<
    string,
    {
      category: string;
      subtopic: string;
      totalEncountered: number;
      totalWrong: number;
      unresolvedMistakes: number;
    }
  > = {};

  // 1. Ingest exam results subtopic breakdown
  examResults.forEach((res) => {
    if (res.breakdown?.subtopic_performance) {
      Object.entries(res.breakdown.subtopic_performance).forEach(([subtopic, perf]: [string, { category?: string; total: number; wrong: number }]) => {
        const key = `${perf.category || 'SKD'}_${subtopic}`;
        if (!statsMap[key]) {
          statsMap[key] = {
            category: perf.category || 'SKD',
            subtopic,
            totalEncountered: 0,
            totalWrong: 0,
            unresolvedMistakes: 0,
          };
        }
        statsMap[key].totalEncountered += perf.total;
        statsMap[key].totalWrong += perf.wrong;
      });
    }

    if (res.breakdown?.weak_subtopics) {
      res.breakdown.weak_subtopics.forEach((st) => {
        const key = `${st.category || 'SKD'}_${st.name}`;
        if (!statsMap[key]) {
          statsMap[key] = {
            category: st.category || 'SKD',
            subtopic: st.name,
            totalEncountered: 5,
            totalWrong: Math.max(1, Math.round(5 * (1 - (st.accuracy || 50) / 100))),
            unresolvedMistakes: 0,
          };
        }
      });
    }
  });

  // 2. Ingest Mistake Bank items
  mistakes.forEach((m) => {
    const q = m.question;
    const subtopic = q?.subtopic || 'Umum';
    const cat = q?.category || 'SKD';
    const key = `${cat}_${subtopic}`;

    if (!statsMap[key]) {
      statsMap[key] = {
        category: cat,
        subtopic,
        totalEncountered: m.wrong_count,
        totalWrong: m.wrong_count,
        unresolvedMistakes: 0,
      };
    }

    if (!m.is_resolved) {
      statsMap[key].unresolvedMistakes += 1;
    }
  });

  // 3. Convert to SubtopicWeakness array and calculate priority score
  const results: SubtopicWeakness[] = Object.values(statsMap).map((entry) => {
    const accuracy =
      entry.totalEncountered > 0
        ? Math.round(((entry.totalEncountered - entry.totalWrong) / entry.totalEncountered) * 100)
        : 0;

    // Priority: Lower accuracy + Higher unresolved mistakes + Higher frequency
    const priorityScore =
      (100 - accuracy) * 1.5 +
      entry.unresolvedMistakes * 10 +
      Math.min(entry.totalWrong, 20) * 2;

    return {
      category: entry.category,
      subtopic: entry.subtopic,
      totalEncountered: entry.totalEncountered,
      totalWrong: entry.totalWrong,
      accuracy,
      unresolvedMistakeCount: entry.unresolvedMistakes,
      priorityScore: Math.round(priorityScore),
    };
  });

  // Sort descending by priority score (most critical first)
  return results.sort((a, b) => b.priorityScore - a.priorityScore);
}

/**
 * Builds an adaptive remedial question package based on weak subtopics.
 */
export function generateAdaptiveRemedialPackage(
  weaknesses: SubtopicWeakness[],
  allQuestions: Question[],
  mistakes: MistakeItem[],
  maxQuestions: number = 20
): { packageMeta: Omit<QuestionPackage, 'id' | 'questions'>; selectedQuestions: Question[] } {
  const selected: Question[] = [];
  const selectedIds = new Set<string>();

  // 1. First priority: Unresolved questions from Mistake Bank for weak subtopics
  const targetSubtopicNames = new Set(weaknesses.slice(0, 5).map((w) => w.subtopic.toLowerCase()));

  mistakes.forEach((m) => {
    if (!m.is_resolved && m.question && !selectedIds.has(m.question.id)) {
      const qSub = (m.question.subtopic || '').toLowerCase();
      if (targetSubtopicNames.has(qSub) && selected.length < maxQuestions) {
        selected.push(m.question);
        selectedIds.add(m.question.id);
      }
    }
  });

  // 2. Second priority: Any remaining unresolved mistakes
  mistakes.forEach((m) => {
    if (!m.is_resolved && m.question && !selectedIds.has(m.question.id) && selected.length < maxQuestions) {
      selected.push(m.question);
      selectedIds.add(m.question.id);
    }
  });

  // 3. Third priority: Additional questions from main question pool matching weak subtopics
  if (selected.length < maxQuestions) {
    allQuestions.forEach((q) => {
      if (!selectedIds.has(q.id) && selected.length < maxQuestions) {
        const qSub = (q.subtopic || '').toLowerCase();
        if (targetSubtopicNames.has(qSub)) {
          selected.push(q);
          selectedIds.add(q.id);
        }
      }
    });
  }

  const topWeakSubtopic = weaknesses[0]?.subtopic || 'Materi Evaluasi';

  return {
    packageMeta: {
      title: `Drill Adaptif Remedial: Fokus ${topWeakSubtopic}`,
      category: 'DRILL',
      description: `Paket latihan remedial terarah hasil analisis kelemahan (${selected.length} butir soal).`,
      total_questions: selected.length,
      time_limit_minutes: Math.max(10, Math.ceil(selected.length * 1.5)),
      passing_grade_twk: 65,
      passing_grade_tiu: 80,
      passing_grade_tkp: 166,
      created_at: new Date().toISOString(),
    },
    selectedQuestions: selected,
  };
}

export interface StudyPlanItem {
  id: string;
  type: 'DRILL' | 'SIMULATION' | 'FLASHCARD' | 'MISTAKE_REVIEW';
  title: string;
  description: string;
  estimatedMinutes: number;
  priority: 'HIGH' | 'MEDIUM' | 'NORMAL';
  actionUrl: string;
  subtopicTarget?: string;
  completed?: boolean;
}

export interface StructuredStudyPlan {
  today: StudyPlanItem[];
  thisWeek: StudyPlanItem[];
  review: StudyPlanItem[];
  retake: StudyPlanItem[];
  overallSummary: string;
}

/**
 * Computes genuine consecutive study streak from actual timestamped activities.
 */
export function calculateStudyStreak(
  examResults: ExamResult[],
  mistakes: MistakeItem[],
  decks: any[] = []
): { currentStreak: number; lastActiveDate: string | null; activeDates: string[] } {
  const dateSet = new Set<string>();

  examResults.forEach((r) => {
    if (r.completed_at) {
      dateSet.add(r.completed_at.slice(0, 10));
    }
  });

  mistakes.forEach((m) => {
    if (m.last_attempt_at) {
      dateSet.add(m.last_attempt_at.slice(0, 10));
    }
  });

  decks.forEach((d) => {
    d.cards?.forEach((c: any) => {
      if (c.last_reviewed_at) {
        dateSet.add(c.last_reviewed_at.slice(0, 10));
      }
    });
  });

  const sortedDates = Array.from(dateSet).sort().reverse();
  if (sortedDates.length === 0) {
    return { currentStreak: 0, lastActiveDate: null, activeDates: [] };
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  const lastActive = sortedDates[0];
  if (lastActive !== todayStr && lastActive !== yesterday) {
    return { currentStreak: 0, lastActiveDate: lastActive, activeDates: sortedDates };
  }

  let streak = 0;
  let checkDate = new Date(lastActive);

  for (let i = 0; i < sortedDates.length; i++) {
    const expectedStr = checkDate.toISOString().slice(0, 10);
    if (sortedDates.includes(expectedStr)) {
      streak += 1;
      checkDate = new Date(checkDate.getTime() - 86400000);
    } else {
      break;
    }
  }

  return { currentStreak: streak, lastActiveDate: lastActive, activeDates: sortedDates };
}

/**
 * Generates an explainable structured study plan derived from genuine performance data.
 */
export function generateStructuredStudyPlan(
  results: ExamResult[],
  mistakes: MistakeItem[],
  decks: any[],
  packages: QuestionPackage[]
): StructuredStudyPlan {
  const weaknesses = analyzeWeakSubtopics(results, mistakes);
  const unresolved = mistakes.filter((m) => !m.is_resolved);
  const dueCardsCount = decks.reduce(
    (acc, d) =>
      acc + (d.cards?.filter((c: any) => new Date(c.next_review_at) <= new Date()).length || 0),
    0
  );

  const today: StudyPlanItem[] = [];
  const thisWeek: StudyPlanItem[] = [];
  const review: StudyPlanItem[] = [];
  const retake: StudyPlanItem[] = [];

  // Today's Plan
  if (weaknesses.length > 0) {
    today.push({
      id: 'today-drill-weakness',
      type: 'DRILL',
      title: `Drill Subtopik Lemah: ${weaknesses[0].subtopic}`,
      description: `Akurasi ${weaknesses[0].accuracy}% (${weaknesses[0].unresolvedMistakeCount} soal salah belum tuntas). Perkuat konsep dasar materi ini.`,
      estimatedMinutes: 15,
      priority: 'HIGH',
      actionUrl: '/simulasi-cat',
      subtopicTarget: weaknesses[0].subtopic,
    });
  }

  if (dueCardsCount > 0) {
    today.push({
      id: 'today-flashcards',
      type: 'FLASHCARD',
      title: `Review ${dueCardsCount} Kartu Hafalan Due`,
      description: 'Perkuat ingatan rumus statistika, metodologi BPS, & materi SKB via Spaced Repetition.',
      estimatedMinutes: 10,
      priority: 'MEDIUM',
      actionUrl: '/flashcards',
    });
  } else if (decks.length > 0) {
    today.push({
      id: 'today-flashcards-deck',
      type: 'FLASHCARD',
      title: 'Review Kilat Flashcards SKB & SKD',
      description: 'Pertahankan retensi memori konsep statistika, regulasi ASN, & rumus cepat dengan 5 menit review harian.',
      estimatedMinutes: 5,
      priority: 'NORMAL',
      actionUrl: '/flashcards',
    });
  }

  if (unresolved.length > 0) {
    today.push({
      id: 'today-mistakes',
      type: 'MISTAKE_REVIEW',
      title: `Tuntaskan ${Math.min(unresolved.length, 5)} Soal di Mistake Bank`,
      description: `Ada total ${unresolved.length} butir salah yang membutuhkan evaluasi konsep.`,
      estimatedMinutes: 12,
      priority: 'HIGH',
      actionUrl: '/mistake-bank',
    });
  }

  // This Week's Plan
  thisWeek.push({
    id: 'week-sim-full',
    type: 'SIMULATION',
    title: 'Simulasi Lengkap SKD CAT BKN 110 Menit',
    description: 'Uji daya tahan dan manajemen waktu resmi BKN (TWK 30, TIU 35, TKP 45 soal).',
    estimatedMinutes: 110,
    priority: 'HIGH',
    actionUrl: '/simulasi-cat',
  });

  if (weaknesses.length > 1) {
    thisWeek.push({
      id: 'week-drill-second',
      type: 'DRILL',
      title: `Penajaman Subtopik: ${weaknesses[1].subtopic}`,
      description: `Akurasi ${weaknesses[1].accuracy}%. Selesaikan 15 soal latihan terarah.`,
      estimatedMinutes: 20,
      priority: 'MEDIUM',
      actionUrl: '/simulasi-cat',
      subtopicTarget: weaknesses[1].subtopic,
    });
  }

  // Review Plan
  unresolved.slice(0, 3).forEach((m, idx) => {
    review.push({
      id: `review-mistake-${m.id}`,
      type: 'MISTAKE_REVIEW',
      title: `Evaluasi Soal ${m.question?.category || 'SKD'}: ${m.question?.subtopic || 'Umum'}`,
      description: (m.question?.text || '').slice(0, 90) + '...',
      estimatedMinutes: 3,
      priority: 'MEDIUM',
      actionUrl: '/mistake-bank',
    });
  });

  // Retake Plan (Failed attempts)
  const failedResults = results.filter((r) => !r.is_passed);
  failedResults.slice(0, 2).forEach((res) => {
    retake.push({
      id: `retake-res-${res.id}`,
      type: 'SIMULATION',
      title: `Ulangi Paket: ${res.package_title || 'Simulasi SKD'}`,
      description: `Skor sebelumnya: ${res.total_score} (TWK: ${res.score_twk}, TIU: ${res.score_tiu}, TKP: ${res.score_tkp}). Target tembus Passing Grade.`,
      estimatedMinutes: 100,
      priority: 'HIGH',
      actionUrl: '/simulasi-cat',
    });
  });

  const overallSummary =
    weaknesses.length > 0
      ? `Prioritas utama minggu ini: perbaiki pemahaman pada materi ${weaknesses[0].subtopic} (${weaknesses[0].accuracy}% akurasi) dan tuntaskan ${unresolved.length} catatan salah.`
      : 'Performa stabil. Pertahankan ritme simulasi mingguan dan review flashcards harian.';

  return {
    today,
    thisWeek,
    review,
    retake,
    overallSummary,
  };
}
