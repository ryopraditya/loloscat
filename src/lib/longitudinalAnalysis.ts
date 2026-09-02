import { ExamResult } from '../types';

export type PerformanceTrajectory = 'IMPROVING' | 'PLATEAU' | 'DECLINING' | 'VOLATILE' | 'INSUFFICIENT_DATA';

export interface ScoreTrendPoint {
  index: number;
  date: string;
  totalScore: number;
  twkScore: number;
  tiuScore: number;
  tkpScore: number;
  avgTimePerQuestion: number;
  isPassed: boolean;
}

export interface LongitudinalPerformanceReport {
  totalSessions: number;
  hasSufficientData: boolean; // >= 3 sessions
  trajectory: PerformanceTrajectory;
  trajectoryLabel: string;
  trajectoryDescription: string;
  
  // High-level summary metrics
  latestScore: number;
  rollingAverageLast3: number;
  allTimeBestScore: number;
  allTimeWorstScore: number;
  overallScoreDelta: number; // latest - earliest

  // Subtest Trajectories
  subtestTrajectories: {
    twk: { latest: number; avg: number; delta: number; isImproving: boolean };
    tiu: { latest: number; avg: number; delta: number; isImproving: boolean };
    tkp: { latest: number; avg: number; delta: number; isImproving: boolean };
  };

  // Speed Progression
  speedTrend: {
    latestAvgSeconds: number;
    earliestAvgSeconds: number;
    speedDeltaSeconds: number; // negative means getting faster
    isPacingImproving: boolean;
  };

  // Recurring Weak Areas across exams
  recurringWeakSubtopics: {
    subtopic: string;
    category: string;
    occurrenceCount: number;
    averageAccuracy: number;
  }[];

  // Chronological Data Points
  chronologicalPoints: ScoreTrendPoint[];
}

/**
 * Evaluates longitudinal performance and multi-session trajectory without single-exam bias.
 */
export function analyzeLongitudinalPerformance(results: ExamResult[]): LongitudinalPerformanceReport {
  const totalSessions = results.length;
  const hasSufficientData = totalSessions >= 3;

  if (totalSessions === 0) {
    return {
      totalSessions: 0,
      hasSufficientData: false,
      trajectory: 'INSUFFICIENT_DATA',
      trajectoryLabel: 'Belum Ada Riwayat',
      trajectoryDescription: 'Selesaikan minimal 2 sesi simulasi CAT untuk melihat tren longitudinal performa Anda.',
      latestScore: 0,
      rollingAverageLast3: 0,
      allTimeBestScore: 0,
      allTimeWorstScore: 0,
      overallScoreDelta: 0,
      subtestTrajectories: {
        twk: { latest: 0, avg: 0, delta: 0, isImproving: false },
        tiu: { latest: 0, avg: 0, delta: 0, isImproving: false },
        tkp: { latest: 0, avg: 0, delta: 0, isImproving: false },
      },
      speedTrend: {
        latestAvgSeconds: 0,
        earliestAvgSeconds: 0,
        speedDeltaSeconds: 0,
        isPacingImproving: false,
      },
      recurringWeakSubtopics: [],
      chronologicalPoints: [],
    };
  }

  // Chronological order: earliest (index 0) to latest (index n-1)
  const sortedChronological = [...results].sort((a, b) => {
    const timeA = new Date(a.completed_at || a.created_at || 0).getTime();
    const timeB = new Date(b.completed_at || b.created_at || 0).getTime();
    return timeA - timeB;
  });

  const chronologicalPoints: ScoreTrendPoint[] = sortedChronological.map((r, idx) => {
    const totalQ = r.total_questions || (r.breakdown?.total_twk_questions || 30) + (r.breakdown?.total_tiu_questions || 35) + (r.breakdown?.total_tkp_questions || 45);
    const avgTime = totalQ > 0 ? Math.round((r.time_spent_seconds || 5400) / totalQ) : 54;
    return {
      index: idx + 1,
      date: r.completed_at || r.created_at || new Date().toISOString(),
      totalScore: r.total_score || 0,
      twkScore: r.score_twk || 0,
      tiuScore: r.score_tiu || 0,
      tkpScore: r.score_tkp || 0,
      avgTimePerQuestion: avgTime,
      isPassed: Boolean(r.is_passed),
    };
  });

  const latestPoint = chronologicalPoints[chronologicalPoints.length - 1];
  const earliestPoint = chronologicalPoints[0];

  const allScores = chronologicalPoints.map((p) => p.totalScore);
  const allTimeBestScore = Math.max(...allScores);
  const allTimeWorstScore = Math.min(...allScores);
  const overallScoreDelta = latestPoint.totalScore - earliestPoint.totalScore;

  // Rolling Average of last 3 (or fewer if total < 3)
  const last3Points = chronologicalPoints.slice(-3);
  const rollingAverageLast3 = Math.round(
    last3Points.reduce((acc, p) => acc + p.totalScore, 0) / last3Points.length
  );

  // Subtest Trajectories
  const calcSubtestTraj = (key: 'twkScore' | 'tiuScore' | 'tkpScore') => {
    const scores = chronologicalPoints.map((p) => p[key]);
    const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    const latest = scores[scores.length - 1];
    const earliest = scores[0];
    const delta = latest - earliest;
    return {
      latest,
      avg,
      delta,
      isImproving: delta > 0,
    };
  };

  const twkTraj = calcSubtestTraj('twkScore');
  const tiuTraj = calcSubtestTraj('tiuScore');
  const tkpTraj = calcSubtestTraj('tkpScore');

  // Speed Progression
  const speedDelta = latestPoint.avgTimePerQuestion - earliestPoint.avgTimePerQuestion;
  const speedTrend = {
    latestAvgSeconds: latestPoint.avgTimePerQuestion,
    earliestAvgSeconds: earliestPoint.avgTimePerQuestion,
    speedDeltaSeconds: speedDelta,
    isPacingImproving: speedDelta <= 0 && latestPoint.avgTimePerQuestion >= 35,
  };

  // Trajectory Assessment
  let trajectory: PerformanceTrajectory = 'INSUFFICIENT_DATA';
  let trajectoryLabel = 'Data Terbatas';
  let trajectoryDescription = 'Perlu lebih banyak simulasi untuk menarik kesimpulan tren.';

  if (totalSessions >= 2) {
    const recentWindow = chronologicalPoints.slice(-5);
    const recentScores = recentWindow.map((p) => p.totalScore);
    const recentMean = recentScores.reduce((a, b) => a + b, 0) / recentScores.length;
    const recentVariance = recentScores.reduce((acc, s) => acc + Math.pow(s - recentMean, 2), 0) / recentScores.length;
    const recentStdDev = Math.sqrt(recentVariance);

    const recentDelta = last3Points[last3Points.length - 1].totalScore - last3Points[0].totalScore;

    if (recentStdDev > 35 && Math.abs(recentDelta) <= 10) {
      trajectory = 'VOLATILE';
      trajectoryLabel = 'Fluktuatif (Volatile) ⚠️';
      trajectoryDescription = `Skor mengalami deviasi tinggi (±${Math.round(recentStdDev)} poin). Stabilitas penguasaan materi antar paket soal belum merata.`;
    } else if (recentDelta > 10 || (overallScoreDelta >= 30 && recentDelta >= 0)) {
      trajectory = 'IMPROVING';
      trajectoryLabel = 'Meningkat (Improving) 📈';
      trajectoryDescription = `Tren skor meningkat (+${overallScoreDelta} poin keseluruhan). Terus pertahankan pola belajar saat ini.`;
    } else if (recentDelta < -10) {
      trajectory = 'DECLINING';
      trajectoryLabel = 'Menurun (Declining) 📉';
      trajectoryDescription = `Skor mengalami penurunan (${recentDelta} poin pada sesi terakhir). Segera evaluasi kelemahan di Mistake Bank.`;
    } else {
      trajectory = 'PLATEAU';
      trajectoryLabel = 'Stabil (Plateau) ⏸️';
      trajectoryDescription = 'Performa berada pada tingkat stabil. Perlukan variasi paket soal dengan tingkat kesulitan lebih tinggi (HOTS).';
    }
  }

  // Recurring Weak Subtopics
  const weakCountMap = new Map<string, { category: string; totalAccuracySum: number; count: number }>();

  results.forEach((r) => {
    r.breakdown?.weak_subtopics?.forEach((st) => {
      const key = `${st.category}:${st.name}`;
      const existing = weakCountMap.get(key) || { category: String(st.category), totalAccuracySum: 0, count: 0 };
      existing.totalAccuracySum += st.accuracy || 0;
      existing.count += 1;
      weakCountMap.set(key, existing);
    });
  });

  const recurringWeakSubtopics = Array.from(weakCountMap.entries())
    .map(([key, data]) => {
      const subtopic = key.split(':')[1] || 'Umum';
      return {
        subtopic,
        category: data.category,
        occurrenceCount: data.count,
        averageAccuracy: Math.round(data.totalAccuracySum / data.count),
      };
    })
    .filter((item) => item.occurrenceCount >= 2 || totalSessions === 1)
    .sort((a, b) => b.occurrenceCount - a.occurrenceCount || a.averageAccuracy - b.averageAccuracy)
    .slice(0, 5);

  return {
    totalSessions,
    hasSufficientData,
    trajectory,
    trajectoryLabel,
    trajectoryDescription,
    latestScore: latestPoint.totalScore,
    rollingAverageLast3,
    allTimeBestScore,
    allTimeWorstScore,
    overallScoreDelta,
    subtestTrajectories: {
      twk: twkTraj,
      tiu: tiuTraj,
      tkp: tkpTraj,
    },
    speedTrend,
    recurringWeakSubtopics,
    chronologicalPoints,
  };
}
