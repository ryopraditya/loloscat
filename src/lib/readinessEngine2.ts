import { ExamResult, MistakeItem, FlashcardDeck } from '../types';

export type EvidenceConfidenceLevel = 'STRONG_EVIDENCE' | 'MODERATE_EVIDENCE' | 'LIMITED_EVIDENCE';

export interface SubtestReadinessAssessment {
  subtest: 'TWK' | 'TIU' | 'TKP';
  passingGrade: number; // TWK 65, TIU 80, TKP 166
  averageScore: number;
  latestScore: number;
  bestScore: number;
  worstScore: number;
  passingRate: number; // 0 - 100%
  deltaToPassingGrade: number; // e.g. +15 or -10
  status: 'SAFE' | 'BORDERLINE' | 'CRITICAL';
  assessmentText: string;
}

export interface ReadinessEngine2Report {
  generatedAt: string;
  totalSimulations: number;
  totalQuestionsPracticed: number;
  evidenceConfidence: EvidenceConfidenceLevel;
  evidenceExplanation: string;
  
  // Overall Readiness Rating (0 - 100)
  overallReadinessIndex: number;
  readinessTier: 'SIAP_UJIAN' | 'PERLU_PENAJAMAN' | 'FOKUS_REMEDIAL' | 'DATA_BELUM_CUKUP';
  readinessTierLabel: string;
  readinessDisclaimer: string;

  // Subtests Assessment
  subtests: {
    twk: SubtestReadinessAssessment;
    tiu: SubtestReadinessAssessment;
    tkp: SubtestReadinessAssessment;
  };

  // Performance Dimensions
  globalAccuracyPercentage: number;
  speedPacingSeconds: number; // avg seconds per question
  speedBenchmarkSeconds: number; // 54s
  speedEvaluation: 'OPTIMAL' | 'TERBURU_BURU' | 'LAMBAT' | 'INSUFFICIENT_DATA';
  
  consistencyScore: number; // 0 - 100
  scoreStandardDeviation: number;
  consistencyCategory: 'KONSISTEN_TINGGI' | 'MODERAT' | 'FLUKTUATIF' | 'BELUM_ADA_DATA';

  // Explainable Summary & Next Actions
  keyObservations: string[];
  recommendedFocusAreas: string[];
}

/**
 * Evaluates comprehensive Exam Readiness 2.0 based strictly on verified historical evidence.
 * Explicitly rejects overclaiming or guaranteeing pass outcomes.
 */
export function calculateReadinessEngine2(
  results: ExamResult[],
  mistakes: MistakeItem[],
  decks: FlashcardDeck[]
): ReadinessEngine2Report {
  const simCount = results.length;

  // 1. Evidence Confidence Level
  let evidenceConfidence: EvidenceConfidenceLevel = 'LIMITED_EVIDENCE';
  let evidenceExplanation = 'Data evaluasi masih terbatas (< 3 simulasi). LolosCAT memerlukan minimal 3 simulasi CAT penuh untuk memetakan kesiapan secara akurat.';

  if (simCount >= 5) {
    evidenceConfidence = 'STRONG_EVIDENCE';
    evidenceExplanation = `Evaluasi didasarkan pada bukti kuat (${simCount} sesi simulasi CAT dan ${mistakes.length} butir analisis kesalahan).`;
  } else if (simCount >= 3) {
    evidenceConfidence = 'MODERATE_EVIDENCE';
    evidenceExplanation = `Evaluasi didasarkan pada ${simCount} sesi simulasi CAT. Pola performa teridentifikasi namun tetap butuh konfirmasi latihan konsisten.`;
  }

  // 2. Subtests Assessment (TWK: 65, TIU: 80, TKP: 166)
  const evaluateSubtest = (
    subtest: 'TWK' | 'TIU' | 'TKP',
    passingGrade: number
  ): SubtestReadinessAssessment => {
    if (simCount === 0) {
      return {
        subtest,
        passingGrade,
        averageScore: 0,
        latestScore: 0,
        bestScore: 0,
        worstScore: 0,
        passingRate: 0,
        deltaToPassingGrade: -passingGrade,
        status: 'CRITICAL',
        assessmentText: `Belum ada riwayat simulasi untuk ${subtest}. Passing grade resmi BKN: ${passingGrade}.`,
      };
    }

    const scores = results.map((r) => {
      if (subtest === 'TWK') return r.score_twk || 0;
      if (subtest === 'TIU') return r.score_tiu || 0;
      return r.score_tkp || 0;
    });

    const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    const latest = scores[0] || 0;
    const best = Math.max(...scores);
    const worst = Math.min(...scores);
    const passedCount = scores.filter((s) => s >= passingGrade).length;
    const passRate = Math.round((passedCount / scores.length) * 100);
    const delta = avg - passingGrade;

    const safeMargin = subtest === 'TKP' ? 15 : 10;
    let status: 'SAFE' | 'BORDERLINE' | 'CRITICAL' = 'CRITICAL';

    if (delta >= safeMargin && passRate >= 80) {
      status = 'SAFE';
    } else if (delta >= 0 && passRate >= 50) {
      status = 'BORDERLINE';
    }

    const assessmentText =
      status === 'SAFE'
        ? `Rata-rata skor (${avg}) aman di atas PG ${passingGrade} (+${delta} poin) dengan kelulusan ${passRate}%.`
        : status === 'BORDERLINE'
        ? `Rata-rata skor (${avg}) tipis di sekitar PG ${passingGrade} (${delta >= 0 ? '+' : ''}${delta} poin). Berisiko gagal pada paket soal sulit.`
        : `Rata-rata skor (${avg}) di bawah ambang batas PG ${passingGrade} (${delta} poin). Menjadi titik lemah utama yang harus dipulihkan.`;

    return {
      subtest,
      passingGrade,
      averageScore: avg,
      latestScore: latest,
      bestScore: best,
      worstScore: worst,
      passingRate: passRate,
      deltaToPassingGrade: delta,
      status,
      assessmentText,
    };
  };

  const twk = evaluateSubtest('TWK', 65);
  const tiu = evaluateSubtest('TIU', 80);
  const tkp = evaluateSubtest('TKP', 166);

  // 3. Accuracy & Question Volume
  let totalCorrect = 0;
  let totalAttempted = 0;
  let totalSecondsSpent = 0;

  results.forEach((r) => {
    totalCorrect += (r.breakdown?.twk_correct || 0) + (r.breakdown?.tiu_correct || 0) + (r.breakdown?.tkp_high_score || 0);
    totalAttempted += (r.breakdown?.total_twk_questions || 30) + (r.breakdown?.total_tiu_questions || 35) + (r.breakdown?.total_tkp_questions || 45);
    totalSecondsSpent += r.time_spent_seconds || 5400;
  });

  const globalAccuracy = totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0;
  const avgSecondsPerQ = totalAttempted > 0 ? Math.round(totalSecondsSpent / totalAttempted) : 0;

  // 4. Speed Evaluation vs 54s Standard
  let speedEvaluation: 'OPTIMAL' | 'TERBURU_BURU' | 'LAMBAT' | 'INSUFFICIENT_DATA' = 'INSUFFICIENT_DATA';
  if (avgSecondsPerQ > 0) {
    if (avgSecondsPerQ < 30) {
      speedEvaluation = 'TERBURU_BURU';
    } else if (avgSecondsPerQ > 65) {
      speedEvaluation = 'LAMBAT';
    } else {
      speedEvaluation = 'OPTIMAL';
    }
  }

  // 5. Score Consistency (Standard Deviation)
  let standardDeviation = 0;
  let consistencyScore = 100;
  let consistencyCategory: 'KONSISTEN_TINGGI' | 'MODERAT' | 'FLUKTUATIF' | 'BELUM_ADA_DATA' = 'BELUM_ADA_DATA';

  if (simCount >= 2) {
    const totalScores = results.map((r) => r.total_score || 0);
    const mean = totalScores.reduce((a, b) => a + b, 0) / simCount;
    const variance = totalScores.reduce((acc, s) => acc + Math.pow(s - mean, 2), 0) / simCount;
    standardDeviation = Math.round(Math.sqrt(variance));
    consistencyScore = Math.max(0, Math.min(100, Math.round(100 - standardDeviation * 1.5)));

    if (standardDeviation <= 15) {
      consistencyCategory = 'KONSISTEN_TINGGI';
    } else if (standardDeviation <= 35) {
      consistencyCategory = 'MODERAT';
    } else {
      consistencyCategory = 'FLUKTUATIF';
    }
  }

  // 6. Composite Readiness Index & Tier
  let overallReadinessIndex = 0;
  if (simCount > 0) {
    const passedSims = results.filter((r) => r.is_passed).length;
    const simPassingRatio = passedSims / simCount; // 0 - 1

    const unresolvedCount = mistakes.filter((m) => !m.is_resolved).length;
    const totalMistakes = mistakes.length;
    const mistakeRecoveryRatio = totalMistakes > 0 ? (totalMistakes - unresolvedCount) / totalMistakes : 1;

    // Subtest balance score (1 if all safe, 0.6 if borderline, 0.2 if critical)
    const subtestScore = ((twk.status === 'SAFE' ? 1 : twk.status === 'BORDERLINE' ? 0.6 : 0.2) +
                          (tiu.status === 'SAFE' ? 1 : tiu.status === 'BORDERLINE' ? 0.6 : 0.2) +
                          (tkp.status === 'SAFE' ? 1 : tkp.status === 'BORDERLINE' ? 0.6 : 0.2)) / 3;

    // Weight components: Sim Pass (40%) + Subtest Balance (30%) + Mistake Recovery (20%) + Consistency (10%)
    overallReadinessIndex = Math.round(
      simPassingRatio * 40 +
      subtestScore * 30 +
      mistakeRecoveryRatio * 20 +
      (consistencyScore / 100) * 10
    );
  }

  let readinessTier: 'SIAP_UJIAN' | 'PERLU_PENAJAMAN' | 'FOKUS_REMEDIAL' | 'DATA_BELUM_CUKUP' = 'DATA_BELUM_CUKUP';
  let readinessTierLabel = 'Data Simulasi Belum Cukup';

  if (simCount === 0) {
    readinessTier = 'DATA_BELUM_CUKUP';
    readinessTierLabel = 'Belum Ada Data Simulasi';
  } else if (overallReadinessIndex >= 75 && twk.status !== 'CRITICAL' && tiu.status !== 'CRITICAL' && tkp.status !== 'CRITICAL') {
    readinessTier = 'SIAP_UJIAN';
    readinessTierLabel = 'Siap Tempur SKD';
  } else if (overallReadinessIndex >= 50) {
    readinessTier = 'PERLU_PENAJAMAN';
    readinessTierLabel = 'Perlu Penajaman Subtopik';
  } else {
    readinessTier = 'FOKUS_REMEDIAL';
    readinessTierLabel = 'Fokus Remedial & Fondasi';
  }

  const readinessDisclaimer =
    'Indikator ini merupakan proyeksi kesiapan berdasarkan simulasi internal, bukan jaminan mutlak kelulusan seleksi resmi BKN.';

  // 7. Key Observations and Recommended Focus Areas
  const keyObservations: string[] = [];
  const recommendedFocusAreas: string[] = [];

  if (twk.status === 'CRITICAL') {
    keyObservations.push(`Skor TWK (${twk.averageScore}) masih di bawah Passing Grade 65 (${twk.deltaToPassingGrade} poin).`);
    recommendedFocusAreas.push('Drill materi TWK (Empat Konsensus Kebangsaan, Nasionalisme, dan Bahasa Indonesia).');
  }
  if (tiu.status === 'CRITICAL') {
    keyObservations.push(`Skor TIU (${tiu.averageScore}) belum mencapai Passing Grade 80 (${tiu.deltaToPassingGrade} poin).`);
    recommendedFocusAreas.push('Latihan intensif TIU (Penalaran Induktif, Deret Angka, Perbandingan 2-3 Data, dan Penalaran Matriks).');
  }
  if (tkp.status === 'CRITICAL') {
    keyObservations.push(`Skor TKP (${tkp.averageScore}) di bawah Passing Grade 166 (${tkp.deltaToPassingGrade} poin).`);
    recommendedFocusAreas.push('Bedah opsi TKP poin 5 (Integritas, Pelayanan Publik, dan Jejaring Kerja).');
  }

  if (speedEvaluation === 'LAMBAT') {
    keyObservations.push(`Kecepatan pengerjaan (${avgSecondsPerQ}s/soal) melebihi batas rata-rata CAT BKN (54s/soal).`);
    recommendedFocusAreas.push('Latih teknik eliminasi opsi cepat untuk menghemat alokasi waktu.');
  } else if (speedEvaluation === 'TERBURU_BURU') {
    keyObservations.push(`Pengerjaan sangat cepat (${avgSecondsPerQ}s/soal). Waspadai jebakan opsi dan ketidaktelitian membaca.`);
  }

  if (mistakes.filter((m) => !m.is_resolved).length > 0) {
    keyObservations.push(`Terdapat ${mistakes.filter((m) => !m.is_resolved).length} butir kesalahan di Mistake Bank yang belum diuji ulang.`);
    recommendedFocusAreas.push('Selesaikan sesi blind remedial pada Mistake Bank.');
  }

  return {
    generatedAt: new Date().toISOString(),
    totalSimulations: simCount,
    totalQuestionsPracticed: totalAttempted,
    evidenceConfidence,
    evidenceExplanation,
    overallReadinessIndex,
    readinessTier,
    readinessTierLabel,
    readinessDisclaimer,
    subtests: {
      twk,
      tiu,
      tkp,
    },
    globalAccuracyPercentage: globalAccuracy,
    speedPacingSeconds: avgSecondsPerQ,
    speedBenchmarkSeconds: 54,
    speedEvaluation,
    consistencyScore,
    scoreStandardDeviation: standardDeviation,
    consistencyCategory,
    keyObservations,
    recommendedFocusAreas,
  };
}
