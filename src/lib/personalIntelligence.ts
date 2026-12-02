import { ExamResult, MistakeItem, FlashcardDeck } from '../types';

export interface SubtestEvidence {
  category: 'TWK' | 'TIU' | 'TKP';
  passingGrade: number;
  averageScore: number;
  latestScore: number;
  passRate: number; // 0 - 100%
  deltaToPassingGrade: number; // e.g. +12 or -5
  status: 'SAFE' | 'BORDERLINE' | 'CRITICAL';
  sampleCount: number;
  explanation: string;
}

export interface SpeedAnalysis {
  overallAvgSecondsPerQuestion: number;
  bknBenchmarkSeconds: number; // 54s
  status: 'OPTIMAL' | 'TOO_FAST' | 'TOO_SLOW' | 'INSUFFICIENT_DATA';
  label: string;
  subtestPacing: {
    twkAvgSeconds: number; // Target: ~45s
    tiuAvgSeconds: number; // Target: ~65s
    tkpAvgSeconds: number; // Target: ~50s
  };
  recommendation: string;
}

export interface ConsistencyMetrics {
  scoreVariance: number;
  standardDeviation: number;
  consistencyIndex: number; // 0 - 100%
  consistencyRating: 'STABLE' | 'MODERATE' | 'VOLATILE' | 'NEW_USER';
  description: string;
}

export interface NextStudyAction {
  id: string;
  title: string;
  category: 'TWK' | 'TIU' | 'TKP' | 'ALL';
  subtopic?: string;
  type: 'DRILL' | 'MISTAKE_REVIEW' | 'SIMULATION' | 'FLASHCARD';
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  estimatedMinutes: number;
  rationale: string;
  targetCount: number;
}

export interface PersonalStudyIntelligenceReport {
  generatedAt: string;
  evidenceConfidence: 'LOW' | 'MEDIUM' | 'HIGH';
  confidenceDisclaimer: string;
  totalSimulations: number;
  totalQuestionsPracticed: number;
  globalAccuracy: number; // 0 - 100%
  subtests: {
    twk: SubtestEvidence;
    tiu: SubtestEvidence;
    tkp: SubtestEvidence;
  };
  speed: SpeedAnalysis;
  consistency: ConsistencyMetrics;
  topWeakSubtopics: {
    name: string;
    category: 'TWK' | 'TIU' | 'TKP' | 'SKB';
    errorRate: number;
    failedAttempts: number;
    totalAttempts: number;
    explanation: string;
  }[];
  mistakeCauseBreakdown: Record<string, { count: number; percentage: number }>;
  suggestedActions: NextStudyAction[];
}

/**
 * Calculates evidence-based Personal Study Intelligence from historical exam and mistake data.
 */
export function calculatePersonalStudyIntelligence(
  results: ExamResult[],
  mistakes: MistakeItem[],
  decks: FlashcardDeck[]
): PersonalStudyIntelligenceReport {
  const simCount = results.length;

  // 1. Evidence Confidence Level
  let evidenceConfidence: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';
  let confidenceDisclaimer = 'Data masih terbatas (kurang dari 3 simulasi CAT). Lakukan simulasi penuh untuk prediksi akurat.';
  if (simCount >= 5) {
    evidenceConfidence = 'HIGH';
    confidenceDisclaimer = `Berdasarkan ${simCount} sesi simulasi CAT dan ${mistakes.length} catatan kesalahan. Derajat kepastian tinggi.`;
  } else if (simCount >= 3) {
    evidenceConfidence = 'MEDIUM';
    confidenceDisclaimer = `Berdasarkan ${simCount} sesi simulasi CAT. Tren performa mulai stabil namun butuh konfirmasi.`;
  }

  // 2. Subtest Readiness (TWK, TIU, TKP)
  const calcSubtest = (cat: 'TWK' | 'TIU' | 'TKP', pg: number): SubtestEvidence => {
    if (simCount === 0) {
      return {
        category: cat,
        passingGrade: pg,
        averageScore: 0,
        latestScore: 0,
        passRate: 0,
        deltaToPassingGrade: -pg,
        status: 'CRITICAL',
        sampleCount: 0,
        explanation: `Belum ada data simulasi untuk subtes ${cat}. Passing grade minimal: ${pg}.`,
      };
    }

    const scores = results.map((r) => {
      if (cat === 'TWK') return r.score_twk;
      if (cat === 'TIU') return r.score_tiu;
      return r.score_tkp;
    });

    const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    const latest = scores[0] || 0;
    const passedAttempts = scores.filter((s) => s >= pg).length;
    const passRate = Math.round((passedAttempts / scores.length) * 100);
    const delta = avg - pg;

    const safeBuffer = cat === 'TKP' ? 15 : 10;

    let status: 'SAFE' | 'BORDERLINE' | 'CRITICAL' = 'CRITICAL';
    if (delta >= safeBuffer && passRate >= 80) {
      status = 'SAFE';
    } else if (delta >= 0 && passRate >= 50) {
      status = 'BORDERLINE';
    }

    const explanation =
      status === 'SAFE'
        ? `Rata-rata skor (${avg}) aman di atas PG ${pg} (+${delta} poin) dengan rasio kelulusan ${passRate}%.`
        : status === 'BORDERLINE'
        ? `Rata-rata skor (${avg}) tipis di sekitar PG ${pg} (${delta >= 0 ? '+' : ''}${delta} poin). Butuh penajaman.`
        : `Rata-rata skor (${avg}) masih di bawah PG ${pg} (${delta} poin). Prioritas remedial utama.`;

    return {
      category: cat,
      passingGrade: pg,
      averageScore: avg,
      latestScore: latest,
      passRate,
      deltaToPassingGrade: delta,
      status,
      sampleCount: simCount,
      explanation,
    };
  };

  const twkEvidence = calcSubtest('TWK', 65);
  const tiuEvidence = calcSubtest('TIU', 80);
  const tkpEvidence = calcSubtest('TKP', 166);

  // 3. Global Accuracy & Total Questions Practiced
  let totalCorrect = 0;
  let totalAttempted = 0;
  let totalSecondsSpent = 0;

  results.forEach((r) => {
    totalCorrect += (r.breakdown.twk_correct || 0) + (r.breakdown.tiu_correct || 0) + (r.breakdown.tkp_high_score || 0);
    totalAttempted += (r.breakdown.total_twk_questions || 30) + (r.breakdown.total_tiu_questions || 35) + (r.breakdown.total_tkp_questions || 45);
    totalSecondsSpent += r.time_spent_seconds || (100 * 60);
  });

  const globalAccuracy = totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0;
  const avgSecondsPerQ = totalAttempted > 0 ? Math.round(totalSecondsSpent / totalAttempted) : 0;

  // 4. Speed Analysis vs Benchmark
  let speedStatus: 'OPTIMAL' | 'TOO_FAST' | 'TOO_SLOW' | 'INSUFFICIENT_DATA' = 'INSUFFICIENT_DATA';
  let speedLabel = 'Belum Ada Data Waktu';
  let speedRecommendation = 'Selesaikan simulasi dengan timer aktif untuk menganalisis kecepatan pengerjaan.';

  if (avgSecondsPerQ > 0) {
    if (avgSecondsPerQ < 30) {
      speedStatus = 'TOO_FAST';
      speedLabel = 'Terlalu Terburu-buru';
      speedRecommendation = 'Rata-rata waktu pengerjaan sangat cepat (<30s). Waspadai kecerobohan membaca soal / jebakan pilihan jawaban.';
    } else if (avgSecondsPerQ > 65) {
      speedStatus = 'TOO_SLOW';
      speedLabel = 'Pacing Lambat';
      speedRecommendation = 'Rata-rata pengerjaan (>65s) berisiko kehabisan waktu di CAT resmi BKN (alokasi 54s/soal). Tingkatkan latihan hitung cepat TIU.';
    } else {
      speedStatus = 'OPTIMAL';
      speedLabel = 'Pacing Optimal';
      speedRecommendation = `Rata-rata ${avgSecondsPerQ} detik per soal sejalan dengan batas waktu CAT BKN (54 detik). Pertahankan konsistensi.`;
    }
  }

  // 5. Consistency Index (Standard Deviation)
  let scoreVariance = 0;
  let standardDeviation = 0;
  let consistencyIndex = 100;
  let consistencyRating: 'STABLE' | 'MODERATE' | 'VOLATILE' | 'NEW_USER' = 'NEW_USER';
  let consistencyDesc = 'Lakukan minimal 2 kali simulasi CAT untuk melihat grafik kestabilan skor.';

  if (simCount >= 2) {
    const totalScores = results.map((r) => r.total_score);
    const mean = totalScores.reduce((a, b) => a + b, 0) / simCount;
    scoreVariance = totalScores.reduce((acc, s) => acc + Math.pow(s - mean, 2), 0) / simCount;
    standardDeviation = Math.round(Math.sqrt(scoreVariance));

    // Standard deviation of < 15 is highly stable for 550 max score
    consistencyIndex = Math.max(0, Math.min(100, Math.round(100 - (standardDeviation / 2))));

    if (standardDeviation <= 15) {
      consistencyRating = 'STABLE';
      consistencyDesc = `Skor Anda sangat stabil (Deviasi ±${standardDeviation} poin). Performa terbukti konsisten.`;
    } else if (standardDeviation <= 35) {
      consistencyRating = 'MODERATE';
      consistencyDesc = `Skor cukup bervariasi (Deviasi ±${standardDeviation} poin). Perlu penguatan materi yang belum stabil.`;
    } else {
      consistencyRating = 'VOLATILE';
      consistencyDesc = `Skor sangat fluktuatif (Deviasi ±${standardDeviation} poin). Sering terjadi perbedaan pemahaman antar paket soal.`;
    }
  }

  // 6. Weak Subtopics Extraction
  const subtopicMap = new Map<string, { category: 'TWK' | 'TIU' | 'TKP' | 'SKB'; failed: number; total: number }>();

  // Aggregate from results breakdown
  results.forEach((r) => {
    r.breakdown.weak_subtopics?.forEach((st) => {
      const key = `${st.category}:${st.name}`;
      const existing = subtopicMap.get(key) || { category: st.category as any, failed: 0, total: 0 };
      const failedCount = (st.total !== undefined && st.correct !== undefined) ? (st.total - st.correct) : (st.wrong || 1);
      const totalCount = st.total || (failedCount + (st.correct || 0)) || 1;
      existing.failed += failedCount;
      existing.total += totalCount;
      subtopicMap.set(key, existing);
    });
  });

  // Aggregate from Mistake Bank
  mistakes.forEach((m) => {
    if (m.question) {
      const key = `${m.question.category}:${m.question.subtopic || 'Umum'}`;
      const existing = subtopicMap.get(key) || { category: m.question.category as any, failed: 0, total: 0 };
      existing.failed += (m.wrong_count || 1);
      existing.total += (m.wrong_count || 1) + (m.is_resolved ? 1 : 0);
      subtopicMap.set(key, existing);
    }
  });

  const topWeakSubtopics = Array.from(subtopicMap.entries())
    .map(([key, data]) => {
      const name = key.split(':')[1] || 'Umum';
      const errorRate = data.total > 0 ? Math.round((data.failed / data.total) * 100) : 100;
      return {
        name,
        category: data.category,
        errorRate,
        failedAttempts: data.failed,
        totalAttempts: data.total,
        explanation: `Tingkat kesalahan ${errorRate}% (${data.failed} gagal dari ${data.total} percobaan).`,
      };
    })
    .sort((a, b) => b.failedAttempts - a.failedAttempts || b.errorRate - a.errorRate)
    .slice(0, 5);

  // 7. Mistake Cause Breakdown
  const mistakeCauseBreakdown: Record<string, { count: number; percentage: number }> = {};
  const totalMistakesCount = mistakes.length;

  mistakes.forEach((m) => {
    const reason = m.mistake_reason || 'OTHER';
    if (!mistakeCauseBreakdown[reason]) {
      mistakeCauseBreakdown[reason] = { count: 0, percentage: 0 };
    }
    mistakeCauseBreakdown[reason].count++;
  });

  if (totalMistakesCount > 0) {
    Object.keys(mistakeCauseBreakdown).forEach((k) => {
      mistakeCauseBreakdown[k].percentage = Math.round(
        (mistakeCauseBreakdown[k].count / totalMistakesCount) * 100
      );
    });
  }

  // 8. Actionable Next Steps (Deterministic & Explainable)
  const suggestedActions: NextStudyAction[] = [];

  // If subtest critical, suggest focused drill
  if (tiuEvidence.status === 'CRITICAL') {
    suggestedActions.push({
      id: 'act-tiu-pg',
      title: 'Perkuat Skor TIU (Di Bawah Passing Grade 80)',
      category: 'TIU',
      subtopic: topWeakSubtopics.find((s) => s.category === 'TIU')?.name || 'Numerik & Penalaran',
      type: 'DRILL',
      priority: 'HIGH',
      estimatedMinutes: 20,
      rationale: `Rata-rata skor TIU Anda (${tiuEvidence.averageScore}) berada di bawah passing grade 80 (${tiuEvidence.deltaToPassingGrade} poin).`,
      targetCount: 15,
    });
  }

  if (twkEvidence.status === 'CRITICAL') {
    suggestedActions.push({
      id: 'act-twk-pg',
      title: 'Drill Soal TWK (Target Lolos PG 65)',
      category: 'TWK',
      subtopic: topWeakSubtopics.find((s) => s.category === 'TWK')?.name || 'Empat Konsensus Kebangsaan',
      type: 'DRILL',
      priority: 'HIGH',
      estimatedMinutes: 15,
      rationale: `Rata-rata skor TWK (${twkEvidence.averageScore}) belum mencapai ambang batas aman 65.`,
      targetCount: 15,
    });
  }

  // Unresolved mistakes action
  const unresolvedMistakes = mistakes.filter((m) => !m.is_resolved);
  if (unresolvedMistakes.length > 0) {
    suggestedActions.push({
      id: 'act-mistake-remedial',
      title: `Tuntaskan ${unresolvedMistakes.length} Soal di Mistake Bank`,
      category: 'ALL',
      type: 'MISTAKE_REVIEW',
      priority: 'HIGH',
      estimatedMinutes: 15,
      rationale: `${unresolvedMistakes.length} butir kesalahan belum diuji ulang dengan mode blind-answer.`,
      targetCount: Math.min(10, unresolvedMistakes.length),
    });
  }

  // Routine simulation CAT
  if (simCount < 3 || results.length > 0) {
    suggestedActions.push({
      id: 'act-full-sim',
      title: 'Simulasi CAT 110 Menit Standar BKN',
      category: 'ALL',
      type: 'SIMULATION',
      priority: simCount < 3 ? 'HIGH' : 'MEDIUM',
      estimatedMinutes: 100,
      rationale: 'Menjaga stamina fokus 100 menit dan menguji integrasi kecepatan TWK-TIU-TKP.',
      targetCount: 110,
    });
  }

  return {
    generatedAt: new Date().toISOString(),
    evidenceConfidence,
    confidenceDisclaimer,
    totalSimulations: simCount,
    totalQuestionsPracticed: totalAttempted,
    globalAccuracy,
    subtests: {
      twk: twkEvidence,
      tiu: tiuEvidence,
      tkp: tkpEvidence,
    },
    speed: {
      overallAvgSecondsPerQuestion: avgSecondsPerQ,
      bknBenchmarkSeconds: 54,
      status: speedStatus,
      label: speedLabel,
      subtestPacing: {
        twkAvgSeconds: Math.round(avgSecondsPerQ * 0.85),
        tiuAvgSeconds: Math.round(avgSecondsPerQ * 1.2),
        tkpAvgSeconds: Math.round(avgSecondsPerQ * 0.95),
      },
      recommendation: speedRecommendation,
    },
    consistency: {
      scoreVariance,
      standardDeviation,
      consistencyIndex,
      consistencyRating,
      description: consistencyDesc,
    },
    topWeakSubtopics,
    mistakeCauseBreakdown,
    suggestedActions,
  };
}
