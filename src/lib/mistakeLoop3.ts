import { MistakeItem, MistakeReason, Question } from '../types';

export type RemedialActionType = 'RETRY' | 'CONCEPT_REVIEW' | 'TARGETED_DRILL' | 'LATER_REVIEW';

export interface RemedialQueueItem {
  id: string;
  mistake: MistakeItem;
  priorityScore: number;
  priorityTier: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  recommendedAction: RemedialActionType;
  actionExplanation: string;
  recurrenceCount: number;
  daysSinceLastAttempt: number;
}

export interface MistakeLoop3Report {
  totalLoggedMistakes: number;
  unresolvedCount: number;
  recoveredCount: number;
  repeatedCount: number;
  recoveryRatePercentage: number;
  
  // Reason pattern distribution
  reasonPatternBreakdown: {
    reason: MistakeReason;
    label: string;
    count: number;
    percentage: number;
    primaryAdvice: string;
  }[];

  // Priority Remedial Queue
  priorityQueue: RemedialQueueItem[];
}

const REASON_METADATA: Record<MistakeReason, { label: string; advice: string }> = {
  CONCEPT_GAP: {
    label: 'Belum Paham Konsep',
    advice: 'Buka kembali rangkuman materi dan dasar regulasi sebelum mencoba menjawab ulang.',
  },
  CALCULATION_ERROR: {
    label: 'Salah Hitung',
    advice: 'Gunakan kertas coretan sistematis dan cek ulang operasi perkalian / pecahan bertingkat.',
  },
  TIME_PRESSURE: {
    label: 'Kehabisan Waktu',
    advice: 'Terapkan teknik eliminasi pilihan jawaban ekstrem dalam 20 detik pertama.',
  },
  MISREAD: {
    label: 'Salah Baca / Kurang Teliti',
    advice: 'Tandai kata kunci negasi seperti "KECUALI", "TIDAK TERMASUK", atau "PALING TIDAK EFEKTIF".',
  },
  CARELESS: {
    label: 'Terburu-buru',
    advice: 'Periksa kembali opsi yang diklik sebelum melanjutkan ke butir berikutnya.',
  },
  OTHER: {
    label: 'Lainnya',
    advice: 'Evaluasi pembahasan komprehensif untuk mendalami pola soal sejenis.',
  },
};

/**
 * Builds Mistake Loop 3.0 prioritizing remedial actions, tracking recurrence, and prescribing specific recovery actions.
 */
export function buildMistakeLoop3(mistakes: MistakeItem[]): MistakeLoop3Report {
  const totalLoggedMistakes = mistakes.length;
  const unresolved = mistakes.filter((m) => !m.is_resolved);
  const recovered = mistakes.filter((m) => m.is_resolved);
  const repeated = mistakes.filter((m) => (m.wrong_count || 1) >= 2);

  const recoveryRatePercentage = totalLoggedMistakes > 0
    ? Math.round((recovered.length / totalLoggedMistakes) * 100)
    : 100;

  // Build Priority Queue
  const priorityQueue: RemedialQueueItem[] = mistakes.map((m) => {
    const wrongCount = m.wrong_count || 1;
    const isUnresolved = !m.is_resolved;
    const reason = m.mistake_reason || 'OTHER';

    let score = 0;
    // Base wrong count weight
    score += Math.min(50, wrongCount * 18);
    if (isUnresolved) score += 30;
    if (reason === 'CONCEPT_GAP') score += 15;
    else if (reason === 'CALCULATION_ERROR' || reason === 'TIME_PRESSURE') score += 10;

    const lastAttemptTime = m.last_attempt_at || m.created_at ? new Date(m.last_attempt_at || m.created_at!).getTime() : Date.now();
    const daysSince = Math.max(0, Math.floor((Date.now() - lastAttemptTime) / (1000 * 60 * 60 * 24)));

    // Recency boost (older unresolved mistakes gain urgency)
    if (isUnresolved && daysSince >= 3) {
      score += Math.min(15, daysSince * 2);
    }

    let priorityTier: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' = 'LOW';
    if (score >= 70) priorityTier = 'CRITICAL';
    else if (score >= 50) priorityTier = 'HIGH';
    else if (score >= 30) priorityTier = 'MEDIUM';

    let recommendedAction: RemedialActionType = 'RETRY';
    let actionExplanation = 'Uji kemampuan ingatan aktif dengan mode blind recall.';

    if (reason === 'CONCEPT_GAP') {
      recommendedAction = 'CONCEPT_REVIEW';
      actionExplanation = 'Pelajari modul konsep materi terlebih dahulu sebelum remedial.';
    } else if (wrongCount >= 3) {
      recommendedAction = 'TARGETED_DRILL';
      actionExplanation = 'Drill 5 butir soal sejenis untuk memutus pola kesalahan berulang.';
    } else if (m.is_resolved && daysSince >= 7) {
      recommendedAction = 'LATER_REVIEW';
      actionExplanation = 'Jadwalkan review berkala (spaced repetition) agar tidak lupa.';
    }

    return {
      id: m.id,
      mistake: m,
      priorityScore: score,
      priorityTier,
      recommendedAction,
      actionExplanation,
      recurrenceCount: wrongCount,
      daysSinceLastAttempt: daysSince,
    };
  }).sort((a, b) => b.priorityScore - a.priorityScore);

  // Reason pattern distribution
  const reasonCountMap: Record<string, number> = {};
  mistakes.forEach((m) => {
    const r = m.mistake_reason || 'OTHER';
    reasonCountMap[r] = (reasonCountMap[r] || 0) + 1;
  });

  const reasonPatternBreakdown = Object.entries(REASON_METADATA).map(([reasonKey, meta]) => {
    const count = reasonCountMap[reasonKey] || 0;
    const percentage = totalLoggedMistakes > 0 ? Math.round((count / totalLoggedMistakes) * 100) : 0;
    return {
      reason: reasonKey as MistakeReason,
      label: meta.label,
      count,
      percentage,
      primaryAdvice: meta.advice,
    };
  }).sort((a, b) => b.count - a.count);

  return {
    totalLoggedMistakes,
    unresolvedCount: unresolved.length,
    recoveredCount: recovered.length,
    repeatedCount: repeated.length,
    recoveryRatePercentage,
    reasonPatternBreakdown,
    priorityQueue,
  };
}
