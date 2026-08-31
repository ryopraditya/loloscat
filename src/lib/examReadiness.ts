import { ExamResult, MistakeItem, FlashcardDeck } from '../types';

export type ReadinessLevel = 'BELUM_SIAP' | 'CUKUP_SIAP' | 'SIAP_TEMPUR' | 'SANGAT_MATANG';

export interface ExamReadinessReport {
  compositeScore: number; // 0 - 100
  level: ReadinessLevel;
  label: string;
  badgeClass: string;
  description: string;
  breakdown: {
    simPassingRate: number; // 0 - 100% (Weight 40%)
    mistakeResolutionRate: number; // 0 - 100% (Weight 25%)
    flashcardMastery: number; // 0 - 100% (Weight 20%)
    simulationVolume: number; // 0 - 100% (Weight 15%)
  };
  recommendations: string[];
}

export function calculateExamReadiness(
  examResults: ExamResult[],
  mistakes: MistakeItem[],
  decks: FlashcardDeck[]
): ExamReadinessReport {
  // 1. Simulation Passing Rate (Weight: 40%)
  let simPassingRate = 0;
  if (examResults.length > 0) {
    const passedCount = examResults.filter((r) => r.is_passed).length;
    // Calculate average score relative to maximum expected (550 for SKD)
    const avgScore = examResults.reduce((acc, r) => acc + r.total_score, 0) / examResults.length;
    const scoreRatio = Math.min(100, Math.round((avgScore / 550) * 100));
    const passRatio = Math.round((passedCount / examResults.length) * 100);
    simPassingRate = Math.round(passRatio * 0.6 + scoreRatio * 0.4);
  }

  // 2. Mistake Resolution Rate (Weight: 25%)
  let mistakeResolutionRate = 100;
  if (mistakes.length > 0) {
    const resolvedCount = mistakes.filter((m) => m.is_resolved).length;
    mistakeResolutionRate = Math.round((resolvedCount / mistakes.length) * 100);
  }

  // 3. Flashcard Deck Mastery (Weight: 20%)
  let flashcardMastery = 0;
  if (decks.length > 0) {
    const totalMastery = decks.reduce((acc, d) => acc + (d.mastery_percentage || 0), 0);
    flashcardMastery = Math.round(totalMastery / decks.length);
  }

  // 4. Simulation Volume & Consistency (Weight: 15%)
  // Baseline target: at least 5 completed simulations
  const simulationVolume = Math.min(100, Math.round((examResults.length / 5) * 100));

  // Calculate Weighted Composite Score
  const compositeScore = Math.round(
    simPassingRate * 0.4 +
    mistakeResolutionRate * 0.25 +
    flashcardMastery * 0.2 +
    simulationVolume * 0.15
  );

  // Determine Readiness Level
  let level: ReadinessLevel = 'BELUM_SIAP';
  let label = 'Belum Siap';
  let badgeClass = 'bg-red-100 text-status-danger border-red-200';
  let description = 'Perbanyak latihan soal SKD dan tuntaskan materi di Mistake Bank.';

  if (compositeScore >= 90) {
    level = 'SANGAT_MATANG';
    label = 'Sangat Matang 🔥';
    badgeClass = 'bg-emerald-100 text-emerald-800 border-emerald-300';
    description = 'Performa sangat konsisten di atas passing grade BKN. Siap meraih peringkat 1!';
  } else if (compositeScore >= 75) {
    level = 'SIAP_TEMPUR';
    label = 'Siap Tempur ⚡';
    badgeClass = 'bg-green-100 text-status-success border-green-300';
    description = 'Memenuhi passing grade dengan stabilitas baik. Pertahankan ritme harian.';
  } else if (compositeScore >= 50) {
    level = 'CUKUP_SIAP';
    label = 'Cukup Siap 📈';
    badgeClass = 'bg-amber-100 text-amber-800 border-amber-300';
    description = 'Sudah memahami pola dasar, namun butuh penajaman di beberapa subtopik lemah.';
  }

  // Recommendations
  const recommendations: string[] = [];
  if (examResults.length < 3) {
    recommendations.push('Ikuti minimal 3 simulasi CAT lengkap dengan batas waktu resmi BKN.');
  }
  if (mistakeResolutionRate < 80 && mistakes.length > 0) {
    recommendations.push(`Selesaikan ${mistakes.filter((m) => !m.is_resolved).length} butir soal di Mistake Bank.`);
  }
  if (flashcardMastery < 70 && decks.length > 0) {
    recommendations.push('Review hafalan UU No. 43/2009 dan regulasi ANRI via Flashcards Spaced Repetition.');
  }
  if (recommendations.length === 0) {
    recommendations.push('Lakukan 1 sesi Duel Arena setiap hari untuk menjaga ketajaman refleks.');
  }

  return {
    compositeScore,
    level,
    label,
    badgeClass,
    description,
    breakdown: {
      simPassingRate,
      mistakeResolutionRate,
      flashcardMastery,
      simulationVolume,
    },
    recommendations,
  };
}
