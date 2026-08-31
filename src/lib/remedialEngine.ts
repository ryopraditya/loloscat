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
