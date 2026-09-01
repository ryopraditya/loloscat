import { MistakeItem, MistakeReason, Question } from '../types';

export interface MistakePriorityItem {
  mistake: MistakeItem;
  priorityScore: number; // 0 - 100+
  isRepeated: boolean;
  spacingStatus: 'DUE_NOW' | 'DUE_SOON' | 'MASTERED';
  recommendedAction: string;
}

export interface MistakeIntelligenceSummary {
  totalMistakes: number;
  unresolvedCount: number;
  resolvedCount: number;
  resolutionRate: number; // 0 - 100%
  repeatedMistakesCount: number;
  topReasons: { reason: MistakeReason; count: number; percentage: number; tip: string }[];
  highPriorityItems: MistakePriorityItem[];
  subtopicErrorFrequency: { subtopic: string; category: string; count: number }[];
}

const REASON_TIPS: Record<MistakeReason, string> = {
  MISREAD: 'Baca ulang kata kunci seperti "KECUALI", "TIDAK TEPAT", atau negasi ganda pada kalimat soal.',
  CONCEPT_GAP: 'Buka kembali modul materi / rangkuman UU terkait sebelum mencoba menjawab soal ini lagi.',
  TIME_PRESSURE: 'Gunakan teknik eliminasi opsi cepat dan jangan terpaku lebih dari 60 detik pada satu soal.',
  CALCULATION_ERROR: 'Tuliskan rumus di kertas coretan dan periksa pembulatan angka desimal / pecahan.',
  CARELESS: 'Periksa kembali opsi yang diklik sebelum menekan tombol Selanjutnya.',
  OTHER: 'Analisis detail pembahasan konsep di bawah untuk memahami pola soal.',
};

/**
 * Calculates priority score for a mistake item.
 */
export function calculateMistakePriorityScore(mistake: MistakeItem): number {
  let score = 0;
  // Weight wrong count (20 pts per wrong attempt)
  score += Math.min(60, (mistake.wrong_count || 1) * 20);

  // Unresolved penalty
  if (!mistake.is_resolved) {
    score += 30;
  }

  // Reason weight
  if (mistake.mistake_reason === 'CONCEPT_GAP') {
    score += 15;
  } else if (mistake.mistake_reason === 'CALCULATION_ERROR') {
    score += 10;
  } else if (mistake.mistake_reason === 'TIME_PRESSURE') {
    score += 10;
  }

  return score;
}

/**
 * Determines spaced repetition status for a mistake item based on update timestamp and wrong count.
 */
export function getMistakeSpacingStatus(mistake: MistakeItem): 'DUE_NOW' | 'DUE_SOON' | 'MASTERED' {
  if (!mistake.is_resolved) return 'DUE_NOW';

  const updatedTime = mistake.created_at ? new Date(mistake.created_at).getTime() : Date.now();
  const daysSince = (Date.now() - updatedTime) / (1000 * 60 * 60 * 24);

  if (daysSince > 3 && (mistake.wrong_count || 1) > 2) {
    return 'DUE_NOW'; // Re-test needed for difficult questions
  } else if (daysSince > 7) {
    return 'DUE_SOON';
  }

  return 'MASTERED';
}

/**
 * Analyzes the entire mistake bank and generates actionable Mistake Intelligence.
 */
export function analyzeMistakeIntelligence(mistakes: MistakeItem[]): MistakeIntelligenceSummary {
  const totalMistakes = mistakes.length;
  const unresolved = mistakes.filter((m) => !m.is_resolved);
  const resolved = mistakes.filter((m) => m.is_resolved);
  const resolutionRate = totalMistakes > 0 ? Math.round((resolved.length / totalMistakes) * 100) : 100;

  // Repeated mistakes (wrong_count >= 2)
  const repeatedItems = mistakes.filter((m) => (m.wrong_count || 1) >= 2);

  // Priority scoring
  const prioritizedItems: MistakePriorityItem[] = mistakes.map((m) => {
    const priorityScore = calculateMistakePriorityScore(m);
    const isRepeated = (m.wrong_count || 1) >= 2;
    const spacingStatus = getMistakeSpacingStatus(m);
    const reason = m.mistake_reason || 'OTHER';

    let recommendedAction = REASON_TIPS[reason] || 'Review pembahasan konsep.';
    if (isRepeated && !m.is_resolved) {
      recommendedAction = `[SOAL KRITIS - SALAH ${m.wrong_count}X]: ` + recommendedAction;
    }

    return {
      mistake: m,
      priorityScore,
      isRepeated,
      spacingStatus,
      recommendedAction,
    };
  }).sort((a, b) => b.priorityScore - a.priorityScore);

  // Reason distribution
  const reasonCountMap: Record<string, number> = {};
  mistakes.forEach((m) => {
    const r = m.mistake_reason || 'OTHER';
    reasonCountMap[r] = (reasonCountMap[r] || 0) + 1;
  });

  const topReasons = Object.entries(reasonCountMap)
    .map(([reason, count]) => ({
      reason: reason as MistakeReason,
      count,
      percentage: totalMistakes > 0 ? Math.round((count / totalMistakes) * 100) : 0,
      tip: REASON_TIPS[reason as MistakeReason] || REASON_TIPS.OTHER,
    }))
    .sort((a, b) => b.count - a.count);

  // Subtopic frequencies
  const subtopicMap = new Map<string, { count: number; category: string }>();
  mistakes.forEach((m) => {
    if (m.question) {
      const sub = m.question.subtopic || 'Umum';
      const cat = m.question.category || 'SKD';
      const existing = subtopicMap.get(sub) || { count: 0, category: cat };
      existing.count += (m.wrong_count || 1);
      subtopicMap.set(sub, existing);
    }
  });

  const subtopicErrorFrequency = Array.from(subtopicMap.entries())
    .map(([subtopic, data]) => ({
      subtopic,
      category: data.category,
      count: data.count,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    totalMistakes,
    unresolvedCount: unresolved.length,
    resolvedCount: resolved.length,
    resolutionRate,
    repeatedMistakesCount: repeatedItems.length,
    topReasons,
    highPriorityItems: prioritizedItems,
    subtopicErrorFrequency,
  };
}

/**
 * Extracts a targeted remedial question set prioritizing repeated & unresolved mistakes.
 */
export function extractTargetedRemedialQuestions(
  mistakes: MistakeItem[],
  maxCount: number = 10
): Question[] {
  const intel = analyzeMistakeIntelligence(mistakes);
  return intel.highPriorityItems
    .filter((item) => Boolean(item.mistake.question))
    .slice(0, maxCount)
    .map((item) => item.mistake.question as Question);
}
