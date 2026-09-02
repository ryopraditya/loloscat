import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { calculateExamReadiness } from '../lib/examReadiness';
import { 
  analyzeWeakSubtopics, 
  generateAdaptiveRemedialPackage, 
  calculateStudyStreak, 
  StudyPlanItem
} from '../lib/remedialEngine';
import { calculatePersonalStudyIntelligence } from '../lib/personalIntelligence';
import { generateAdaptiveStudyPlan2, StudyIntensity } from '../lib/adaptivePlanner';

export const Dashboard: React.FC = () => {
  const { packages, results, mistakes, decks, userRole, setActivePackage, importPackage } = useApp();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [studyIntensity, setStudyIntensity] = useState<StudyIntensity>('BALANCED');
  const [completedTaskIds, setCompletedTaskIds] = useState<string[]>(() => {
    if (typeof localStorage !== 'undefined') {
      try {
        return JSON.parse(localStorage.getItem('loloscat_completed_plan_tasks') || '[]');
      } catch {
        return [];
      }
    }
    return [];
  });

  const toggleTaskCompletion = (taskId: string) => {
    setCompletedTaskIds((prev) => {
      const updated = prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId];
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('loloscat_completed_plan_tasks', JSON.stringify(updated));
      }
      return updated;
    });
  };

  const unresolvedMistakes = mistakes.filter((m) => !m.is_resolved);
  const latestResult = results[0];
  const activePkg = packages[0];

  // 1. Calculate Real Study Streak
  const streakInfo = useMemo(() => {
    return calculateStudyStreak(results, mistakes, decks);
  }, [results, mistakes, decks]);

  // 2. Personal Study Intelligence & Exam Readiness
  const readinessReport = useMemo(() => {
    return calculateExamReadiness(results, mistakes, decks);
  }, [results, mistakes, decks]);

  const studyIntel = useMemo(() => {
    return calculatePersonalStudyIntelligence(results, mistakes, decks);
  }, [results, mistakes, decks]);

  // 3. Calculate Real Dynamic Weak Subtopics
  const allQuestions = useMemo(() => {
    return packages.flatMap((p) => p.questions || []);
  }, [packages]);

  const dynamicWeaknesses = useMemo(() => {
    return analyzeWeakSubtopics(results, mistakes, allQuestions);
  }, [results, mistakes, allQuestions]);

  // 4. Adaptive Study Plan 2.0
  const adaptivePlan2 = useMemo(() => {
    return generateAdaptiveStudyPlan2(results, mistakes, decks, studyIntensity, completedTaskIds);
  }, [results, mistakes, decks, studyIntensity, completedTaskIds]);

  // 5. Global Accuracy & Avg Time Analytics
  const analyticsSummary = useMemo(() => {
    if (results.length === 0) {
      return {
        accuracy: 0,
        avgTimePerQ: 0,
        totalAnswered: 0,
        passRate: 0,
      };
    }
    const totalCorrect = results.reduce((acc, r) => acc + (r.correct_count || 0), 0);
    const totalQuestions = results.reduce((acc, r) => acc + (r.total_questions || 110), 0);
    const totalTimeSpent = results.reduce((acc, r) => acc + (r.time_spent_seconds || 0), 0);
    const passedCount = results.filter((r) => r.is_passed).length;

    const accuracy = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
    const avgTimePerQ = totalQuestions > 0 ? Math.round(totalTimeSpent / totalQuestions) : 0;
    const passRate = Math.round((passedCount / results.length) * 100);

    return {
      accuracy,
      avgTimePerQ,
      totalAnswered: totalQuestions,
      passRate,
    };
  }, [results]);

  const handleStartExam = (pkg = activePkg) => {
    if (pkg && pkg.questions && pkg.questions.length > 0) {
      setActivePackage(pkg);
      navigate('/simulasi-cat');
    } else {
      navigate('/bank-soal');
    }
  };

  const handleLaunchTargetedDrill = async (subtopicName: string) => {
    const matchingWeaknesses = dynamicWeaknesses.filter(
      (w) => w.subtopic.toLowerCase() === subtopicName.toLowerCase()
    );
    const { packageMeta, selectedQuestions } = generateAdaptiveRemedialPackage(
      matchingWeaknesses.length > 0 ? matchingWeaknesses : dynamicWeaknesses,
      allQuestions,
      mistakes,
      15
    );

    if (selectedQuestions.length === 0) {
      navigate('/mistake-bank');
      return;
    }

    const createdPkg = await importPackage(packageMeta, selectedQuestions);
    setActivePackage(createdPkg);
    navigate('/simulasi-cat');
  };

  return (
    <div className="p-4 md:p-container-padding max-w-max-width-content mx-auto space-y-6">
      {/* ── TOP HEADER & GREETING ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-surface-border pb-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="font-display-lg text-2xl md:text-3xl font-bold text-on-surface">
              {user?.name ? `Halo, ${user.name.split(' ')[0]}` : 'Workspace Belajar CPNS'}
            </h2>
            {streakInfo.currentStreak > 0 ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20 text-xs font-bold font-data-mono">
                <span>🔥</span>
                <span>{streakInfo.currentStreak} Hari Beruntun</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-surface-container text-secondary text-xs font-data-mono">
                <span>📅</span>
                <span>Mulai Belajar Hari Ini</span>
              </span>
            )}
          </div>
          <p className="font-body-md text-secondary text-xs md:text-sm mt-0.5">
            Persiapan Seleksi CPNS Arsiparis Ahli Pertama · Standar Resmi BKN & ANRI
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => handleStartExam()}
            className="btn-primary py-2.5 px-5 text-sm"
          >
            <span className="material-symbols-outlined text-[18px]">play_arrow</span>
            <span>Mulai Simulasi CAT (110 Soal)</span>
          </button>
        </div>
      </div>

      {/* ── SECTION 1: EXAM READINESS HERO (The 5-Second Test) ── */}
      <div className="card-academic p-5 md:p-6 bg-surface-container-lowest flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-5 w-full md:w-auto">
          {/* Circular Score Gauge */}
          <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
              <path
                className="text-surface-container stroke-current"
                strokeWidth="3.5"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-accent stroke-current transition-all duration-1000"
                strokeDasharray={`${readinessReport.compositeScore}, 100`}
                strokeWidth="3.5"
                strokeLinecap="round"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="font-data-mono text-2xl font-bold text-on-surface leading-none">
                {readinessReport.compositeScore}%
              </span>
              <span className="text-[9px] text-muted-text font-bold uppercase tracking-wider mt-0.5 font-data-mono">
                KESIAPAN
              </span>
            </div>
          </div>

          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-bold uppercase tracking-wider text-secondary font-label-caps">
                Status Kesiapan SKD
              </span>
              <span className={`px-2 py-0.5 text-[11px] font-bold rounded-sm border ${readinessReport.badgeClass}`}>
                {readinessReport.label}
              </span>
            </div>
            <h3 className="font-headline-md text-base md:text-lg font-bold text-on-surface">
              {readinessReport.description}
            </h3>
            <p className="text-xs text-secondary leading-relaxed">
              {readinessReport.recommendations[0] || 'Pertahankan konsistensi latihan harian dan tuntaskan soal salah di Mistake Bank.'}
            </p>
          </div>
        </div>

        {/* Breakdown Metric Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full md:w-auto text-xs shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-surface-border">
          <div className="p-2.5 bg-surface-container-low/60 border border-surface-border rounded-md text-center">
            <span className="text-[10px] text-secondary font-label-caps block">PASSING RATE</span>
            <span className="font-data-mono font-bold text-sm text-on-surface">{readinessReport.breakdown.simPassingRate}%</span>
          </div>
          <div className="p-2.5 bg-surface-container-low/60 border border-surface-border rounded-md text-center">
            <span className="text-[10px] text-secondary font-label-caps block">MISTAKE BANK</span>
            <span className="font-data-mono font-bold text-sm text-status-success">{readinessReport.breakdown.mistakeResolutionRate}%</span>
          </div>
          <div className="p-2.5 bg-surface-container-low/60 border border-surface-border rounded-md text-center">
            <span className="text-[10px] text-secondary font-label-caps block">FLASHCARD</span>
            <span className="font-data-mono font-bold text-sm text-accent">{readinessReport.breakdown.flashcardMastery}%</span>
          </div>
          <div className="p-2.5 bg-surface-container-low/60 border border-surface-border rounded-md text-center">
            <span className="text-[10px] text-secondary font-label-caps block">VOL. SIMULASI</span>
            <span className="font-data-mono font-bold text-sm text-on-surface">{results.length} Sesi</span>
          </div>
        </div>
      </div>

      {/* ── SECTION 2: SUBTEST READINESS & DISTANCE TO PASSING GRADE ── */}
      <div className="card-academic p-5 bg-surface-container-lowest space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-surface-border pb-3">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-xl">analytics</span>
            <h3 className="font-headline-sm text-sm md:text-base font-bold text-on-surface uppercase tracking-wider font-label-caps">
              Diagnosis Jarak Nilai vs Passing Grade BKN
            </h3>
          </div>
          <div className="text-xs text-secondary font-data-mono">
            Bukti Data: <span className="font-bold text-on-surface">{studyIntel.evidenceConfidence}</span> ({results.length} Simulasi)
          </div>
        </div>

        {/* 3 Subtest Rows (Academic Table / Cards) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* TWK */}
          <div className="p-3.5 rounded-md border border-surface-border bg-surface-container-low/40 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-secondary font-label-caps">TWK (Ambang Batas: 65)</span>
              <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded uppercase ${
                studyIntel.subtests.twk.status === 'SAFE'
                  ? 'bg-emerald-50 text-status-success border border-emerald-200'
                  : studyIntel.subtests.twk.status === 'BORDERLINE'
                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                  : 'bg-rose-50 text-status-danger border border-rose-200'
              }`}>
                {studyIntel.subtests.twk.status}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-data-mono text-2xl font-bold text-on-surface">
                {studyIntel.subtests.twk.averageScore}
              </span>
              <span className={`text-xs font-bold font-data-mono ${
                studyIntel.subtests.twk.deltaToPassingGrade >= 0 ? 'text-status-success' : 'text-status-danger'
              }`}>
                {studyIntel.subtests.twk.deltaToPassingGrade >= 0 ? `+${studyIntel.subtests.twk.deltaToPassingGrade}` : studyIntel.subtests.twk.deltaToPassingGrade} poin
              </span>
            </div>
            <p className="text-[11px] text-secondary leading-relaxed line-clamp-2">
              {studyIntel.subtests.twk.explanation}
            </p>
          </div>

          {/* TIU */}
          <div className="p-3.5 rounded-md border border-surface-border bg-surface-container-low/40 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-secondary font-label-caps">TIU (Ambang Batas: 80)</span>
              <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded uppercase ${
                studyIntel.subtests.tiu.status === 'SAFE'
                  ? 'bg-emerald-50 text-status-success border border-emerald-200'
                  : studyIntel.subtests.tiu.status === 'BORDERLINE'
                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                  : 'bg-rose-50 text-status-danger border border-rose-200'
              }`}>
                {studyIntel.subtests.tiu.status}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-data-mono text-2xl font-bold text-on-surface">
                {studyIntel.subtests.tiu.averageScore}
              </span>
              <span className={`text-xs font-bold font-data-mono ${
                studyIntel.subtests.tiu.deltaToPassingGrade >= 0 ? 'text-status-success' : 'text-status-danger'
              }`}>
                {studyIntel.subtests.tiu.deltaToPassingGrade >= 0 ? `+${studyIntel.subtests.tiu.deltaToPassingGrade}` : studyIntel.subtests.tiu.deltaToPassingGrade} poin
              </span>
            </div>
            <p className="text-[11px] text-secondary leading-relaxed line-clamp-2">
              {studyIntel.subtests.tiu.explanation}
            </p>
          </div>

          {/* TKP */}
          <div className="p-3.5 rounded-md border border-surface-border bg-surface-container-low/40 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-secondary font-label-caps">TKP (Ambang Batas: 166)</span>
              <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded uppercase ${
                studyIntel.subtests.tkp.status === 'SAFE'
                  ? 'bg-emerald-50 text-status-success border border-emerald-200'
                  : studyIntel.subtests.tkp.status === 'BORDERLINE'
                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                  : 'bg-rose-50 text-status-danger border border-rose-200'
              }`}>
                {studyIntel.subtests.tkp.status}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-data-mono text-2xl font-bold text-on-surface">
                {studyIntel.subtests.tkp.averageScore}
              </span>
              <span className={`text-xs font-bold font-data-mono ${
                studyIntel.subtests.tkp.deltaToPassingGrade >= 0 ? 'text-status-success' : 'text-status-danger'
              }`}>
                {studyIntel.subtests.tkp.deltaToPassingGrade >= 0 ? `+${studyIntel.subtests.tkp.deltaToPassingGrade}` : studyIntel.subtests.tkp.deltaToPassingGrade} poin
              </span>
            </div>
            <p className="text-[11px] text-secondary leading-relaxed line-clamp-2">
              {studyIntel.subtests.tkp.explanation}
            </p>
          </div>
        </div>

        {/* Speed & Consistency Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 text-xs text-secondary border-t border-surface-border">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px] text-accent">speed</span>
            <span>Pacing: <b>{studyIntel.speed.label}</b> ({analyticsSummary.avgTimePerQ > 0 ? `${analyticsSummary.avgTimePerQ}d/soal` : 'Belum diuji'})</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px] text-primary">stacked_line_chart</span>
            <span>Konsistensi Skor: <b>{studyIntel.consistency.consistencyRating}</b> ({studyIntel.consistency.consistencyIndex}%)</span>
          </div>
        </div>
      </div>

      {/* ── SECTION 3: 2-COLUMN EDITORIAL WORKSPACE ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (8 cols): Adaptive Study Plan & Weak Areas */}
        <div className="lg:col-span-8 space-y-6">
          {/* Adaptive Study Plan 2.0 */}
          <div className="card-academic p-5 bg-surface-container-lowest space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-surface-border pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-headline-sm text-base font-bold text-on-surface">
                    Jadwal Belajar Adaptif 7-Hari
                  </h3>
                  <span className="text-[11px] font-bold px-2 py-0.5 bg-accent/10 text-accent rounded-full border border-accent/20 font-data-mono">
                    {adaptivePlan2.overallProgressPercentage}% Selesai
                  </span>
                </div>
                <p className="text-xs text-secondary mt-0.5">
                  Target harian: {adaptivePlan2.targetDailyQuestions} soal ({adaptivePlan2.weeklyTargetQuestions} soal/minggu)
                </p>
              </div>

              {/* Intensity Switcher */}
              <div className="flex items-center gap-1 bg-surface-container p-1 rounded-md shrink-0 text-xs">
                {(['LIGHT', 'BALANCED', 'INTENSIVE'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => setStudyIntensity(lvl)}
                    className={`px-2.5 py-1 rounded-sm font-semibold transition-all cursor-pointer ${
                      studyIntensity === lvl
                        ? 'bg-surface-container-lowest text-on-surface shadow-xs'
                        : 'text-secondary hover:text-on-surface'
                    }`}
                  >
                    {lvl === 'LIGHT' ? 'Santai' : lvl === 'BALANCED' ? 'Standar' : 'Intensif'}
                  </button>
                ))}
              </div>
            </div>

            {/* Compact Weekly Schedule List */}
            <div className="divide-y divide-surface-border">
              {adaptivePlan2.weeklySchedule.map((item) => (
                <div
                  key={item.id}
                  className={`py-3 flex items-center justify-between gap-3 transition-colors ${
                    item.isCompleted ? 'opacity-60' : 'hover:bg-surface-container-low/40 px-2 rounded-md'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={item.isCompleted}
                      onChange={() => toggleTaskCompletion(item.id)}
                      className="mt-1 h-4 w-4 rounded text-primary focus:ring-primary border-surface-border cursor-pointer shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-data-mono text-[10px] font-bold text-secondary bg-surface-container px-1.5 py-0.2 rounded">
                          {item.dayName}
                        </span>
                        <h4 className={`font-semibold text-xs md:text-sm truncate ${
                          item.isCompleted ? 'line-through text-secondary' : 'text-on-surface'
                        }`}>
                          {item.title}
                        </h4>
                      </div>
                      <p className="text-[11px] text-secondary truncate mt-0.5">
                        {item.priorityRationale} · {item.targetQuestions} soal ({item.estimatedMinutes}m)
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      if (item.category === 'SIMULATION') {
                        handleStartExam();
                      } else if (item.category === 'MISTAKE_REVIEW') {
                        navigate('/mistake-bank');
                      } else {
                        handleLaunchTargetedDrill(item.subtopic);
                      }
                    }}
                    className="btn-secondary py-1 px-3 text-xs shrink-0"
                  >
                    MULAI
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Top Weak Areas (Adaptive Diagnostics) */}
          <div className="card-academic p-5 bg-surface-container-lowest space-y-4">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <h3 className="font-headline-sm text-base font-bold text-on-surface">
                Subtopik Perlu Remedial (Top Weak Areas)
              </h3>
              <span className="text-xs text-secondary font-data-mono">
                {dynamicWeaknesses.length} Teridentifikasi
              </span>
            </div>

            {dynamicWeaknesses.length > 0 ? (
              <div className="divide-y divide-surface-border">
                {dynamicWeaknesses.slice(0, 3).map((w, idx) => (
                  <div key={idx} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold text-secondary font-label-caps uppercase">{w.category}</span>
                      <p className="font-semibold text-xs md:text-sm text-on-surface truncate">{w.subtopic}</p>
                      <span className="text-[11px] text-secondary font-data-mono">
                        {w.unresolvedMistakeCount} salah belum tuntas · Total dihadapi: {w.totalEncountered} soal
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className={`font-data-mono font-bold text-sm ${
                        w.accuracy < 50 ? 'text-status-danger' : w.accuracy < 70 ? 'text-status-warning' : 'text-status-success'
                      }`}>
                        {w.accuracy}%
                      </span>
                      <button
                        onClick={() => handleLaunchTargetedDrill(w.subtopic)}
                        className="btn-primary py-1 px-3 text-xs"
                      >
                        DRILL
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-secondary bg-surface-container-low/50 rounded-md">
                Selesaikan minimal 1 simulasi CAT untuk mengaktifkan pemetaan kelemahan subtopik otomatis.
              </div>
            )}
          </div>
        </div>

        {/* Right Column (4 cols): Target SKD Progress & Quick Actions */}
        <div className="lg:col-span-4 space-y-6">
          {/* Target Score Card */}
          <div className="card-academic p-5 bg-surface-container-lowest space-y-3">
            <span className="font-label-caps text-[11px] text-secondary uppercase tracking-wider block font-bold">
              TARGET SKD CPNS 2026
            </span>
            <div className="flex items-baseline justify-between">
              <span className="font-data-mono text-3xl font-bold text-on-surface">
                {latestResult?.total_score || 0}
              </span>
              <span className="font-data-mono text-xs text-secondary">
                / target 472 (Maks 550)
              </span>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-surface-container h-2 rounded-full overflow-hidden">
              <div
                className="bg-primary h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, (((latestResult?.total_score || 0) / 550) * 100))}%` }}
              />
            </div>

            {/* Sub-scores breakdown */}
            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-surface-border text-center">
              <div className="p-2 bg-surface-container-low/60 rounded-md border border-surface-border">
                <span className="block text-[10px] font-bold text-secondary font-label-caps">TWK</span>
                <span className="font-data-mono font-bold text-sm text-on-surface">
                  {latestResult?.score_twk || 0}
                </span>
                <span className="block text-[9px] text-secondary">PG: 65</span>
              </div>
              <div className="p-2 bg-surface-container-low/60 rounded-md border border-surface-border">
                <span className="block text-[10px] font-bold text-secondary font-label-caps">TIU</span>
                <span className="font-data-mono font-bold text-sm text-on-surface">
                  {latestResult?.score_tiu || 0}
                </span>
                <span className="block text-[9px] text-secondary">PG: 80</span>
              </div>
              <div className="p-2 bg-surface-container-low/60 rounded-md border border-surface-border">
                <span className="block text-[10px] font-bold text-secondary font-label-caps">TKP</span>
                <span className="font-data-mono font-bold text-sm text-on-surface">
                  {latestResult?.score_tkp || 0}
                </span>
                <span className="block text-[9px] text-secondary">PG: 166</span>
              </div>
            </div>
          </div>

          {/* Quick Action Tools */}
          <div className="card-academic p-5 bg-surface-container-lowest space-y-2">
            <span className="font-label-caps text-[11px] text-secondary uppercase tracking-wider block mb-2 font-bold">
              ALAT &amp; FITUR PENDUKUNG
            </span>

            <button
              onClick={() => navigate('/mistake-bank')}
              className="w-full p-2.5 border border-surface-border rounded-md bg-surface-container-low/40 hover:bg-surface-container flex items-center justify-between transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[18px] text-status-danger">assignment_late</span>
                <div>
                  <h5 className="font-bold text-xs text-on-surface">Mistake Bank</h5>
                  <p className="text-[11px] text-secondary">{unresolvedMistakes.length} butir perlu diselesaikan</p>
                </div>
              </div>
              <span className="material-symbols-outlined text-[16px] text-secondary">chevron_right</span>
            </button>

            <button
              onClick={() => navigate('/ai-tutor')}
              className="w-full p-2.5 border border-surface-border rounded-md bg-surface-container-low/40 hover:bg-surface-container flex items-center justify-between transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[18px] text-accent">auto_awesome</span>
                <div>
                  <h5 className="font-bold text-xs text-on-surface">AI Bedah Soal (BYOK)</h5>
                  <p className="text-[11px] text-secondary">Konsultasi UU 43/2009 &amp; trik TIU</p>
                </div>
              </div>
              <span className="material-symbols-outlined text-[16px] text-secondary">chevron_right</span>
            </button>

            <button
              onClick={() => navigate('/duel')}
              className="w-full p-2.5 border border-surface-border rounded-md bg-surface-container-low/40 hover:bg-surface-container flex items-center justify-between transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[18px] text-primary">sports_esports</span>
                <div>
                  <h5 className="font-bold text-xs text-on-surface">Duel Arena 1v1</h5>
                  <p className="text-[11px] text-secondary">Latihan cepat lawan AI Bot / Teman</p>
                </div>
              </div>
              <span className="material-symbols-outlined text-[16px] text-secondary">chevron_right</span>
            </button>
            
            {userRole === 'ADMIN' && (
              <button
                onClick={() => navigate('/import')}
                className="w-full p-2.5 border border-surface-border rounded-md bg-surface-container-low/40 hover:bg-surface-container flex items-center justify-between transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[18px] text-primary">upload_file</span>
                  <div>
                    <h5 className="font-bold text-xs text-on-surface">Import Soal (Admin)</h5>
                    <p className="text-[11px] text-secondary">Digitasi paket soal JSON/CSV</p>
                  </div>
                </div>
                <span className="material-symbols-outlined text-[16px] text-secondary">chevron_right</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
