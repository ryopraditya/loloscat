import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { calculateExamReadiness } from '../lib/examReadiness';
import { 
  analyzeWeakSubtopics, 
  generateAdaptiveRemedialPackage, 
  calculateStudyStreak, 
  generateStructuredStudyPlan,
  StudyPlanItem
} from '../lib/remedialEngine';
import { calculatePersonalStudyIntelligence } from '../lib/personalIntelligence';
import { generateAdaptiveStudyPlan2, StudyIntensity } from '../lib/adaptivePlanner';

export const Dashboard: React.FC = () => {
  const { packages, results, mistakes, decks, userRole, setActivePackage, importPackage } = useApp();
  const { user, insforgeConfig } = useAuth();
  const navigate = useNavigate();

  const [activePlanTab, setActivePlanTab] = useState<'today' | 'thisWeek' | 'review' | 'retake'>('today');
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
  const dueFlashcards = decks.reduce(
    (acc, d) =>
      acc + (d.cards?.filter((c) => new Date(c.next_review_at) <= new Date()).length || 0),
    0
  );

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

  const handleExecutePlanItem = (item: StudyPlanItem) => {
    if (item.subtopicTarget) {
      handleLaunchTargetedDrill(item.subtopicTarget);
    } else {
      navigate(item.actionUrl);
    }
  };

  return (
    <div className="p-4 md:p-container-padding max-w-max-width-content mx-auto space-y-6">
      {/* Top Greeting & Study Streak Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-surface-border pb-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="font-display-lg text-2xl md:text-3xl font-bold text-on-surface">
              Selamat datang kembali{user?.name ? `, ${user.name.split(' ')[0]}` : ''}
            </h2>
            {streakInfo.currentStreak > 0 ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-xs font-bold font-data-mono">
                <span>🔥</span>
                <span>{streakInfo.currentStreak} Hari Beruntun</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-surface-container text-secondary text-xs font-data-mono">
                <span>📅</span>
                <span>Mulai Belajar Hari Ini</span>
              </span>
            )}
          </div>
          <p className="font-body-md text-secondary text-sm md:text-base mt-0.5">
            Persiapan Arsiparis Ahli Pertama · Target SKD 550 · Standar Resmi BKN
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => handleStartExam()}
            className="px-5 py-2.5 bg-primary hover:bg-surface-tint text-on-primary font-bold text-xs md:text-sm rounded-xl transition-all flex items-center gap-2 shadow-md cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">play_arrow</span>
            <span>Mulai Simulasi CAT</span>
          </button>
        </div>
      </div>

      {/* ── EXAM READINESS INDEX GAUGE BANNER ── */}
      <div className="card-util p-6 bg-surface-container-lowest rounded-2xl border border-surface-border shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-5">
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
                className="text-primary stroke-current transition-all duration-1000"
                strokeDasharray={`${readinessReport.compositeScore}, 100`}
                strokeWidth="3.5"
                strokeLinecap="round"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="font-data-mono text-2xl font-extrabold text-on-surface leading-none">
                {readinessReport.compositeScore}%
              </span>
              <span className="text-[9px] text-secondary font-bold uppercase tracking-wider mt-0.5">READINESS</span>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-label-caps text-[10px] font-bold uppercase tracking-wider text-secondary">
                INDIKATOR KESIAPAN TEMPUR SKD
              </span>
              <span className={`px-2.5 py-0.5 text-[11px] font-bold rounded-full border ${readinessReport.badgeClass}`}>
                {readinessReport.label}
              </span>
            </div>
            <h3 className="font-headline-md text-base md:text-lg font-bold text-on-surface">
              {readinessReport.description}
            </h3>
            <p className="text-xs text-secondary max-w-xl">
              {readinessReport.recommendations[0] || 'Pertahankan konsistensi latihan harian.'}
            </p>
          </div>
        </div>

        {/* Breakdown Metric Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full md:w-auto text-xs shrink-0">
          <div className="p-2.5 bg-surface-container-low border border-surface-border rounded-xl text-center">
            <span className="text-[10px] text-secondary font-label-caps block">PASSING RATE</span>
            <span className="font-data-mono font-bold text-on-surface">{readinessReport.breakdown.simPassingRate}%</span>
          </div>
          <div className="p-2.5 bg-surface-container-low border border-surface-border rounded-xl text-center">
            <span className="text-[10px] text-secondary font-label-caps block">MISTAKE BANK</span>
            <span className="font-data-mono font-bold text-status-success">{readinessReport.breakdown.mistakeResolutionRate}%</span>
          </div>
          <div className="p-2.5 bg-surface-container-low border border-surface-border rounded-xl text-center">
            <span className="text-[10px] text-secondary font-label-caps block">FLASHCARD</span>
            <span className="font-data-mono font-bold text-primary">{readinessReport.breakdown.flashcardMastery}%</span>
          </div>
          <div className="p-2.5 bg-surface-container-low border border-surface-border rounded-xl text-center">
            <span className="text-[10px] text-secondary font-label-caps block">VOL. UJIAN</span>
            <span className="font-data-mono font-bold text-on-surface">{results.length} Sesi</span>
          </div>
        </div>
      </div>

      {/* ── METRIC SNAPSHOT STATS (Real History) ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="card-util p-4 bg-surface-container-lowest rounded-2xl border border-surface-border shadow-sm">
          <div className="flex items-center justify-between text-secondary mb-1">
            <span className="text-[11px] font-bold font-label-caps uppercase tracking-wider">AKURASI GLOBAL</span>
            <span className="material-symbols-outlined text-[18px] text-primary">target</span>
          </div>
          <span className="font-data-mono text-2xl font-bold text-on-surface block">
            {analyticsSummary.accuracy}%
          </span>
          <span className="text-[10px] text-secondary">
            {results.length > 0 ? `Dari ${results.length} sesi simulasi` : 'Belum ada data pengerjaan'}
          </span>
        </div>

        <div className="card-util p-4 bg-surface-container-lowest rounded-2xl border border-surface-border shadow-sm">
          <div className="flex items-center justify-between text-secondary mb-1">
            <span className="text-[11px] font-bold font-label-caps uppercase tracking-wider">RATA WAKTU / SOAL</span>
            <span className="material-symbols-outlined text-[18px] text-primary">speed</span>
          </div>
          <span className="font-data-mono text-2xl font-bold text-on-surface block">
            {analyticsSummary.avgTimePerQ > 0 ? `${analyticsSummary.avgTimePerQ}d` : '-'}
          </span>
          <span className="text-[10px] text-secondary">
            Target BKN: maks 54 detik/soal
          </span>
        </div>

        <div className="card-util p-4 bg-surface-container-lowest rounded-2xl border border-surface-border shadow-sm">
          <div className="flex items-center justify-between text-secondary mb-1">
            <span className="text-[11px] font-bold font-label-caps uppercase tracking-wider">SKOR CAT TERAKHIR</span>
            <span className="material-symbols-outlined text-[18px] text-primary">scoreboard</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-data-mono text-2xl font-bold text-on-surface">
              {latestResult?.total_score || 0}
            </span>
            {latestResult && (
              <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded font-label-caps uppercase ${
                latestResult.is_passed ? 'bg-green-100 text-status-success' : 'bg-red-100 text-status-danger'
              }`}>
                {latestResult.is_passed ? 'LULUS PG' : 'BELUM LULUS'}
              </span>
            )}
          </div>
          <span className="text-[10px] text-secondary">
            {latestResult ? `TWK: ${latestResult.score_twk} · TIU: ${latestResult.score_tiu} · TKP: ${latestResult.score_tkp}` : 'Belum ada riwayat'}
          </span>
        </div>

        <div className="card-util p-4 bg-surface-container-lowest rounded-2xl border border-surface-border shadow-sm">
          <div className="flex items-center justify-between text-secondary mb-1">
            <span className="text-[11px] font-bold font-label-caps uppercase tracking-wider">SOAL SALAH TERSISA</span>
            <span className="material-symbols-outlined text-[18px] text-status-danger">assignment_late</span>
          </div>
          <span className="font-data-mono text-2xl font-bold text-status-danger block">
            {unresolvedMistakes.length}
          </span>
          <span className="text-[10px] text-secondary">
            Perlu remedial di Mistake Bank
          </span>
        </div>
      </div>

      {/* ── PERSONAL STUDY INTELLIGENCE & SUBTEST READINESS ── */}
      <div className="card-util p-5 md:p-6 bg-surface-container-lowest rounded-2xl border border-surface-border shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-surface-border pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-xl">psychology</span>
              <h3 className="font-headline-sm text-base font-bold text-on-surface uppercase tracking-wider font-label-caps">
                DIAGNOSIS KESIAPAN PER SUBTES (TWK · TIU · TKP)
              </h3>
            </div>
            <p className="text-xs text-secondary mt-0.5">
              {studyIntel.confidenceDisclaimer}
            </p>
          </div>
          <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border font-data-mono ${
            studyIntel.evidenceConfidence === 'HIGH'
              ? 'bg-green-100 text-status-success border-green-300'
              : studyIntel.evidenceConfidence === 'MEDIUM'
              ? 'bg-amber-100 text-amber-800 border-amber-300'
              : 'bg-surface-container text-secondary border-surface-border'
          }`}>
            Confidence: {studyIntel.evidenceConfidence}
          </span>
        </div>

        {/* 3 Subtest Readiness Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* TWK */}
          <div className="p-4 rounded-xl border border-surface-border bg-surface-container-low space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold font-label-caps text-secondary">TWK (PG: 65)</span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                studyIntel.subtests.twk.status === 'SAFE'
                  ? 'bg-green-100 text-status-success'
                  : studyIntel.subtests.twk.status === 'BORDERLINE'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-red-100 text-status-danger'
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
            <p className="text-[11px] text-secondary leading-relaxed">
              {studyIntel.subtests.twk.explanation}
            </p>
          </div>

          {/* TIU */}
          <div className="p-4 rounded-xl border border-surface-border bg-surface-container-low space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold font-label-caps text-secondary">TIU (PG: 80)</span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                studyIntel.subtests.tiu.status === 'SAFE'
                  ? 'bg-green-100 text-status-success'
                  : studyIntel.subtests.tiu.status === 'BORDERLINE'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-red-100 text-status-danger'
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
            <p className="text-[11px] text-secondary leading-relaxed">
              {studyIntel.subtests.tiu.explanation}
            </p>
          </div>

          {/* TKP */}
          <div className="p-4 rounded-xl border border-surface-border bg-surface-container-low space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold font-label-caps text-secondary">TKP (PG: 166)</span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                studyIntel.subtests.tkp.status === 'SAFE'
                  ? 'bg-green-100 text-status-success'
                  : studyIntel.subtests.tkp.status === 'BORDERLINE'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-red-100 text-status-danger'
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
            <p className="text-[11px] text-secondary leading-relaxed">
              {studyIntel.subtests.tkp.explanation}
            </p>
          </div>
        </div>

        {/* Speed & Consistency Insights */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-2">
          <div className="p-3.5 bg-surface-container-low border border-surface-border rounded-xl flex items-start gap-3">
            <div className="p-2 bg-primary/10 text-primary rounded-lg shrink-0">
              <span className="material-symbols-outlined text-lg">speed</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-on-surface">Pacing Kecepatan: {studyIntel.speed.label}</span>
              </div>
              <p className="text-[11px] text-secondary mt-0.5 leading-relaxed">
                {studyIntel.speed.recommendation}
              </p>
            </div>
          </div>

          <div className="p-3.5 bg-surface-container-low border border-surface-border rounded-xl flex items-start gap-3">
            <div className="p-2 bg-primary/10 text-primary rounded-lg shrink-0">
              <span className="material-symbols-outlined text-lg">stacked_line_chart</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-on-surface">Konsistensi Skor: {studyIntel.consistency.consistencyRating} ({studyIntel.consistency.consistencyIndex}%)</span>
              </div>
              <p className="text-[11px] text-secondary mt-0.5 leading-relaxed">
                {studyIntel.consistency.description}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Grid: 2 Columns (Primary Actions & Stats) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 8 Cols: Structured Study Plan & Continue Learning */}
        <div className="lg:col-span-8 space-y-6">
          {/* ── ACTIONABLE STUDY PLAN TABS ── */}
          <div className="card-util p-5 md:p-6 bg-surface-container-lowest rounded-2xl border border-surface-border shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-surface-border pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-headline-sm text-base font-bold text-on-surface uppercase tracking-wider font-label-caps">
                    ADAPTIVE STUDY PLAN 2.0
                  </h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-primary/10 text-primary rounded-full border border-primary/20">
                    {adaptivePlan2.overallProgressPercentage}% Tuntas
                  </span>
                </div>
                <p className="text-xs text-secondary mt-0.5">
                  Target: {adaptivePlan2.targetDailyQuestions} soal/hari · {adaptivePlan2.weeklyTargetQuestions} soal/minggu
                </p>
              </div>

              {/* Intensity Switcher */}
              <div className="flex items-center gap-1 bg-surface-container p-1 rounded-xl shrink-0 text-xs">
                {(['LIGHT', 'BALANCED', 'INTENSIVE'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => setStudyIntensity(lvl)}
                    className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                      studyIntensity === lvl
                        ? 'bg-surface-container-lowest text-primary shadow-sm'
                        : 'text-secondary hover:text-on-surface'
                    }`}
                  >
                    {lvl === 'LIGHT' ? 'Santai' : lvl === 'BALANCED' ? 'Standar' : 'Intensif'}
                  </button>
                ))}
              </div>
            </div>

            {/* Weekly Schedule 7-Day Checklist */}
            <div className="space-y-2.5">
              {adaptivePlan2.weeklySchedule.map((item) => (
                <div
                  key={item.id}
                  className={`p-3.5 border rounded-xl flex items-center justify-between transition-all ${
                    item.isCompleted
                      ? 'bg-green-50/40 border-green-200 opacity-80'
                      : 'bg-surface-container-low border-surface-border hover:bg-surface-container'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={item.isCompleted}
                      onChange={() => toggleTaskCompletion(item.id)}
                      className="mt-1 h-4 w-4 rounded text-primary focus:ring-primary border-surface-border cursor-pointer"
                    />
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-data-mono text-[10px] font-bold text-secondary bg-surface-container-lowest px-1.5 py-0.2 rounded border border-surface-border">
                          {item.dayName}
                        </span>
                        <h4 className={`font-semibold text-xs md:text-sm ${
                          item.isCompleted ? 'line-through text-secondary' : 'text-on-surface'
                        }`}>
                          {item.title}
                        </h4>
                      </div>
                      <p className="text-[11px] text-secondary">
                        {item.priorityRationale} · Target: {item.targetQuestions} soal ({item.estimatedMinutes}m)
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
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
                      className="px-3 py-1.5 bg-primary text-on-primary font-bold text-xs rounded-lg hover:bg-surface-tint transition-all cursor-pointer shadow-sm"
                    >
                      MULAI
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── TOP WEAK AREAS (ADAPTIVE DIAGNOSTICS) ── */}
          <div className="card-util p-5 md:p-6 bg-surface-container-lowest rounded-2xl border border-surface-border shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-headline-sm text-base font-bold text-on-surface uppercase tracking-wider font-label-caps">
                TOP WEAK AREAS (PEMETAAN SUBTOPIK LEMAH)
              </h3>
              <span className="text-xs text-secondary font-data-mono">
                {dynamicWeaknesses.length} Subtopik Teridentifikasi
              </span>
            </div>

            {dynamicWeaknesses.length > 0 ? (
              <div className="space-y-3">
                {dynamicWeaknesses.slice(0, 3).map((w, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3.5 border border-surface-border rounded-xl bg-surface-container-low">
                    <div>
                      <span className="text-[10px] font-bold text-secondary font-label-caps uppercase">{w.category}</span>
                      <p className="font-semibold text-sm text-on-surface">{w.subtopic}</p>
                      <span className="text-[11px] text-secondary font-data-mono">
                        {w.unresolvedMistakeCount} butir salah belum tuntas · Total dihadapi: {w.totalEncountered} soal
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`font-data-mono font-bold text-sm ${
                        w.accuracy < 50 ? 'text-status-danger' : w.accuracy < 70 ? 'text-status-warning' : 'text-status-success'
                      }`}>
                        {w.accuracy}%
                      </span>
                      <button
                        onClick={() => handleLaunchTargetedDrill(w.subtopic)}
                        className="px-3.5 py-1.5 bg-primary text-on-primary font-bold text-xs rounded-lg hover:bg-surface-tint transition-all cursor-pointer shadow-sm"
                      >
                        DRILL
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-secondary bg-surface-container-low rounded-xl">
                Selesaikan minimal 1 simulasi CAT untuk mengaktifkan pemetaan kelemahan subtopik otomatis.
              </div>
            )}
          </div>
        </div>

        {/* Right 4 Cols: Target & Quick Action Tools */}
        <div className="lg:col-span-4 space-y-6">
          {/* Target Score Card */}
          <div className="card-util p-5 bg-surface-container-lowest rounded-2xl border border-surface-border shadow-sm">
            <span className="font-label-caps text-label-caps text-primary uppercase tracking-wider block mb-2 font-bold">
              SKD TARGET PROGRESS
            </span>
            <div className="flex items-baseline justify-between mb-2">
              <span className="font-data-mono text-3xl font-bold text-on-surface">
                {latestResult?.total_score || 0}
              </span>
              <span className="font-data-mono text-sm text-secondary">
                / target 550
              </span>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-surface-container h-2 rounded-full overflow-hidden mb-4">
              <div
                className="bg-primary h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, (((latestResult?.total_score || 0) / 550) * 100))}%` }}
              />
            </div>

            {/* Sub-scores breakdown */}
            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-surface-border text-center">
              <div className="p-2 bg-surface-container-low rounded-xl border border-surface-border">
                <span className="block text-[10px] font-bold text-secondary font-label-caps">TWK</span>
                <span className="font-data-mono font-bold text-sm text-on-surface">
                  {latestResult?.score_twk || 0}
                </span>
                <span className="block text-[9px] text-secondary">PG: 65</span>
              </div>
              <div className="p-2 bg-surface-container-low rounded-xl border border-surface-border">
                <span className="block text-[10px] font-bold text-secondary font-label-caps">TIU</span>
                <span className="font-data-mono font-bold text-sm text-on-surface">
                  {latestResult?.score_tiu || 0}
                </span>
                <span className="block text-[9px] text-secondary">PG: 80</span>
              </div>
              <div className="p-2 bg-surface-container-low rounded-xl border border-surface-border">
                <span className="block text-[10px] font-bold text-secondary font-label-caps">TKP</span>
                <span className="font-data-mono font-bold text-sm text-on-surface">
                  {latestResult?.score_tkp || 0}
                </span>
                <span className="block text-[9px] text-secondary">PG: 166</span>
              </div>
            </div>
          </div>

          {/* Quick Action Tools */}
          <div className="card-util p-5 bg-surface-container-lowest rounded-2xl border border-surface-border shadow-sm space-y-2.5">
            <span className="font-label-caps text-label-caps text-secondary uppercase tracking-wider block mb-3 font-bold">
              FITUR &amp; ARENA BELAJAR
            </span>

            <button
              onClick={() => navigate('/duel')}
              className="w-full p-3 border border-primary/30 rounded-xl bg-primary/5 hover:bg-primary/10 flex items-center justify-between transition-colors text-left shadow-sm cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[22px] text-on-primary bg-primary rounded-lg p-1">sports_esports</span>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h5 className="font-bold text-xs text-on-surface">Duel Arena Multiplayer</h5>
                    <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-primary text-on-primary">HOT</span>
                  </div>
                  <p className="text-[11px] text-secondary">Adu kuis 1v1 dengan Power-Up &amp; Bot AI</p>
                </div>
              </div>
              <span className="material-symbols-outlined text-[16px] text-secondary">chevron_right</span>
            </button>

            <button
              onClick={() => navigate('/stitcher')}
              className="w-full p-3 border border-surface-border rounded-xl bg-surface-container-low hover:bg-surface-container flex items-center justify-between transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[20px] text-primary">view_stream</span>
                <div>
                  <h5 className="font-bold text-xs text-on-surface">Canvas Image Stitcher</h5>
                  <p className="text-[11px] text-secondary">Gabungkan gambar tabel/soal &amp; ekspor WebP</p>
                </div>
              </div>
              <span className="material-symbols-outlined text-[16px] text-secondary">chevron_right</span>
            </button>

            <button
              onClick={() => navigate('/ai-tutor')}
              className="w-full p-3 border border-surface-border rounded-xl bg-surface-container-low hover:bg-surface-container flex items-center justify-between transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[20px] text-primary">psychology</span>
                <div>
                  <h5 className="font-bold text-xs text-on-surface">AI Tutor Workspace</h5>
                  <p className="text-[11px] text-secondary">Konsultasi regulasi UU 43/2009 &amp; rumus cepat</p>
                </div>
              </div>
              <span className="material-symbols-outlined text-[16px] text-secondary">chevron_right</span>
            </button>
            
            {userRole === 'ADMIN' && (
              <button
                onClick={() => navigate('/import')}
                className="w-full p-3 border border-surface-border rounded-xl bg-surface-container-low hover:bg-surface-container flex items-center justify-between transition-colors text-left"
              >
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[20px] text-primary">upload_file</span>
                  <div>
                    <div className="flex items-center gap-1">
                      <h5 className="font-semibold text-xs text-on-surface">Import Soal JSON/CSV</h5>
                      <span className="text-[9px] font-bold px-1 rounded bg-primary text-on-primary">ADMIN</span>
                    </div>
                    <p className="text-[11px] text-secondary">Digitasi paket soal Sang Tutor</p>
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
