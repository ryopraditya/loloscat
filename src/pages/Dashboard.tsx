import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { usePlatform } from '../context/PlatformContext';
import { PausedExamSession } from '../types';
import { calculateExamReadiness } from '../lib/examReadiness';
import {
  analyzeWeakSubtopics,
  generateAdaptiveRemedialPackage,
  calculateStudyStreak,
} from '../lib/remedialEngine';
import { calculatePersonalStudyIntelligence } from '../lib/personalIntelligence';
import { generateAdaptiveStudyPlan2, StudyIntensity } from '../lib/adaptivePlanner';
import {
  generateRandomTryoutPackage,
  getAllLocalQuestions,
  getCuratedSkdTryoutPackages,
  getLocalBankSummary,
} from '../lib/localQuestionBank';
import {
  getFormationById,
  getSelectedFormationId,
  setSelectedFormationId,
} from '../lib/formations';
import {
  clearPausedExamSession,
  getPausedExamSession,
  syncCurrentUserProfile,
} from '../lib/backend';
import { KartuPesertaCard } from '../components/tryout/KartuPesertaCard';
import { PassingGradeCalculator } from '../components/tryout/PassingGradeCalculator';

export const Dashboard: React.FC = () => {
  const { packages, results, mistakes, decks, userRole, setActivePackage, importPackage } = useApp();
  const { user } = useAuth();
  const { announcements, formations } = usePlatform();
  const navigate = useNavigate();

  const [dismissedAnnIds, setDismissedAnnIds] = useState<string[]>([]);
  const [pausedSession, setPausedSession] = useState<PausedExamSession | null>(null);

  useEffect(() => {
    let mounted = true;
    void getPausedExamSession(user?.id).then((sess) => {
      if (mounted) setPausedSession(sess);
    });
    return () => {
      mounted = false;
    };
  }, [user?.id]);

  const visibleAnnouncements = useMemo(
    () => announcements.filter((a) => !dismissedAnnIds.includes(a.id)),
    [announcements, dismissedAnnIds]
  );

  const [selectedFormationId, setFormationIdState] = useState<string>(() => getSelectedFormationId());
  const selectedFormation = useMemo(() => {
    return formations.find((f) => f.id === selectedFormationId) || formations[0] || getFormationById(selectedFormationId);
  }, [formations, selectedFormationId]);

  const handleFormationChange = (id: string) => {
    setSelectedFormationId(id);
    setFormationIdState(id);
    if (user) {
      void syncCurrentUserProfile(user, id);
    }
  };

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

  const localSummary = useMemo(() => getLocalBankSummary(), []);
  const localQuestions = useMemo(() => getAllLocalQuestions(), []);

  const unresolvedMistakes = mistakes.filter((m) => !m.is_resolved);
  const latestResult = results[0];
  const activePkg = packages.find((p) => p.questions && p.questions.length > 0) || packages[0];

  const streakInfo = useMemo(() => calculateStudyStreak(results, mistakes, decks), [results, mistakes, decks]);
  const readinessReport = useMemo(() => calculateExamReadiness(results, mistakes, decks), [results, mistakes, decks]);
  const studyIntel = useMemo(() => calculatePersonalStudyIntelligence(results, mistakes, decks), [results, mistakes, decks]);

  const allQuestions = useMemo(() => {
    const pkgQuestions = packages.flatMap((p) => p.questions || []);
    return pkgQuestions.length > 0 ? pkgQuestions : localQuestions;
  }, [packages, localQuestions]);

  const dynamicWeaknesses = useMemo(() => {
    return analyzeWeakSubtopics(results, mistakes, allQuestions);
  }, [results, mistakes, allQuestions]);

  const adaptivePlan2 = useMemo(() => {
    return generateAdaptiveStudyPlan2(results, mistakes, decks, studyIntensity, completedTaskIds);
  }, [results, mistakes, decks, studyIntensity, completedTaskIds]);

  const analyticsSummary = useMemo(() => {
    if (results.length === 0) {
      return { accuracy: 0, avgTimePerQ: 0, totalAnswered: 0, passRate: 0 };
    }
    const totalCorrect = results.reduce((acc, r) => acc + (r.correct_count || 0), 0);
    const totalQuestions = results.reduce((acc, r) => acc + (r.total_questions || 110), 0);
    const totalTimeSpent = results.reduce((acc, r) => acc + (r.time_spent_seconds || 0), 0);
    const passedCount = results.filter((r) => r.is_passed).length;

    return {
      accuracy: totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0,
      avgTimePerQ: totalQuestions > 0 ? Math.round(totalTimeSpent / totalQuestions) : 0,
      totalAnswered: totalQuestions,
      passRate: Math.round((passedCount / results.length) * 100),
    };
  }, [results]);

  const handleStartRandomTryout = (mode: 'SKD' | 'SKB' = 'SKD') => {
    if (mode === 'SKD' && activePkg && activePkg.questions && activePkg.questions.length >= 100) {
      setActivePackage(activePkg);
      navigate('/simulasi-cat');
      return;
    }
    const generated = generateRandomTryoutPackage(
      mode,
      mode === 'SKB' ? { formationId: selectedFormationId } : undefined
    );
    setActivePackage(generated);
    navigate('/simulasi-cat');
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
      const drill = generateRandomTryoutPackage('DRILL', { count: 15 });
      setActivePackage(drill);
      navigate('/simulasi-cat');
      return;
    }

    const createdPkg = await importPackage(packageMeta, selectedQuestions);
    setActivePackage(createdPkg);
    navigate('/simulasi-cat');
  };

  return (
    <div className="space-y-14 pb-8">
      {/* Global Announcements Banner */}
      {visibleAnnouncements.length > 0 && (
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-5 space-y-2.5">
          {visibleAnnouncements.map((ann) => (
            <div
              key={ann.id}
              className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-subtle ${
                ann.tone === 'warning'
                  ? 'bg-amber-50/90 border-amber-200 text-amber-950 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-100'
                  : ann.tone === 'success'
                  ? 'bg-tkp-soft/80 border-tkp/30 text-on-surface'
                  : 'bg-tiu-soft/80 border-sky-brand/25 text-on-surface'
              }`}
            >
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-[20px] text-sky-brand shrink-0 mt-0.5">
                  {ann.tone === 'warning' ? 'warning' : ann.tone === 'success' ? 'campaign' : 'info'}
                </span>
                <div className="text-xs space-y-0.5">
                  <div className="font-bold">{ann.title}</div>
                  <div className="text-secondary leading-relaxed">{ann.message}</div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                {ann.cta_url && (
                  <button
                    type="button"
                    onClick={() => navigate(ann.cta_url!)}
                    className="btn-primary py-1.5 px-3 text-xs"
                  >
                    {ann.cta_label || 'Lihat'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDismissedAnnIds((prev) => [...prev, ann.id])}
                  className="p-1 rounded-lg hover:bg-surface-container text-secondary cursor-pointer"
                  aria-label="Tutup pengumuman"
                >
                  <span className="material-symbols-outlined text-[16px]">close</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Paused Try Out Resume Banner (Per-Account) */}
      {pausedSession && (
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-5">
          <div className="card-academic p-4 sm:p-5 border-2 border-sky-brand/35 bg-gradient-to-r from-[#EAF5FF] via-surface-container-lowest to-surface-container-lowest dark:from-[#152840] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-brand text-white flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">pause_circle</span>
              </div>
              <div className="text-xs space-y-0.5">
                <div className="font-bold text-sm text-on-surface">Lanjutkan Try Out Tertunda</div>
                <p className="text-secondary">
                  <b className="text-on-surface">{pausedSession.packageMeta.title}</b> ·{' '}
                  {Object.keys(pausedSession.userAnswers || {}).length}/{pausedSession.questions.length} soal dijawab · Sisa{' '}
                  <b className="font-data-mono text-sky-brand">
                    {Math.floor(pausedSession.timeLeftSeconds / 60)} mnt
                  </b>
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={() => navigate('/simulasi-cat?resume=1')}
                className="btn-primary py-2 px-4 text-xs"
              >
                <span className="material-symbols-outlined text-[16px]">play_arrow</span>
                <span>Lanjutkan Sekarang</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  await clearPausedExamSession(user?.id);
                  setPausedSession(null);
                }}
                className="btn-secondary py-2 px-3 text-xs text-status-danger"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── SECTION 1: HERO SKY-BLUE (rekrutmencpns.id/tryout style) ── */}
      <section className="hero-sky-bg relative overflow-hidden pt-8 sm:pt-12 pb-16 sm:pb-20 border-b border-surface-border">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex items-center gap-2 text-xs text-muted-text">
              <span>Home</span>
              <span className="material-symbols-outlined text-[14px]">chevron_right</span>
              <span className="text-secondary font-medium">Try Out SKD &amp; SKB</span>
            </div>

            <div className="inline-flex items-center gap-2.5 bg-surface-container-lowest border border-surface-border rounded-full p-1 pr-4 shadow-subtle max-w-full">
              <span className="px-2.5 py-0.5 rounded-full bg-sky-brand text-white text-[11px] font-bold shrink-0">
                Info
              </span>
              <span className="text-xs text-on-surface-variant font-medium truncate">
                {user?.name ? `Halo ${user.name.split(' ')[0]} · ` : ''}
                {localSummary.total} soal bank lokal siap dirakit acak
                {streakInfo.currentStreak > 0 ? ` · ${streakInfo.currentStreak} hari streak` : ''}
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-on-surface leading-[1.12]">
              Try Out <span className="text-sky-brand">SKD</span>
              <br />
              <span className="text-sky-brand">CPNS 2026</span>
            </h1>

            <p className="text-[15px] sm:text-base text-secondary leading-relaxed max-w-xl">
              Ukur kesiapanmu dengan simulasi CAT yang mengikuti standar BKN: TWK, TIU, dan TKP lengkap dengan rumus matematika LaTeX, penilaian passing grade otomatis, serta evaluasi kelemahan per sub-materi.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleStartRandomTryout('SKD')}
                className="btn-primary px-6 py-3.5 text-sm shadow-btn-sky"
              >
                <span>Mulai Try Out SKD 2026</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>

              <a
                href="#cek-pg"
                className="btn-secondary px-5 py-3.5 text-sm"
              >
                <span className="material-symbols-outlined text-[18px] text-sky-brand">calculate</span>
                <span>Cek Passing Grade</span>
              </a>
            </div>

            {/* 3 Curated Tryout SKD 2026 Quick Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-text mr-1">
                Paket Resmi 2026:
              </span>
              {getCuratedSkdTryoutPackages().map((cp, idx) => (
                <button
                  key={cp.id}
                  type="button"
                  onClick={() => {
                    setActivePackage(cp);
                    navigate('/simulasi-cat');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-surface-container-lowest border border-surface-border hover:border-sky-brand text-xs font-semibold text-on-surface-variant hover:text-sky-brand transition-colors cursor-pointer shadow-subtle"
                >
                  Paket {idx + 1} (110 Soal)
                </button>
              ))}
            </div>

            {/* 4 Spec Badges */}
            <div className="flex flex-wrap gap-2.5 pt-2">
              {[
                { icon: 'quiz', text: '110 soal SKD' },
                { icon: 'schedule', text: '100 menit' },
                { icon: 'workspace_premium', text: 'Standar BKN' },
                { icon: 'database', text: `${localSummary.total} Bank Soal` },
              ].map((spec) => (
                <div
                  key={spec.text}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-container-lowest border border-surface-border text-xs font-medium text-on-surface-variant shadow-subtle"
                >
                  <span className="material-symbols-outlined text-[16px] text-sky-brand">{spec.icon}</span>
                  <span>{spec.text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Kartu Peserta Ticket */}
          <div className="lg:col-span-5">
            <KartuPesertaCard
              title={activePkg?.title ? activePkg.title.slice(0, 26) : 'Try Out SKD CPNS'}
              totalQuestions={110}
              durationMinutes={100}
              maxScore={550}
              twkCount={30}
              tiuCount={35}
              tkpCount={45}
            />
          </div>
        </div>
      </section>

      {/* ── SECTION 2: WORKSPACE READINESS & SUBTEST DIAGNOSIS ── */}
      <section className="max-w-[1160px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="card-academic p-6 flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-5 w-full lg:w-auto">
            <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <path
                  className="text-surface-container stroke-current"
                  strokeWidth="3.5"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  className="text-sky-brand stroke-current transition-all duration-1000"
                  strokeDasharray={`${readinessReport.compositeScore}, 100`}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-xl font-extrabold text-on-surface tabular-nums leading-none">
                  {readinessReport.compositeScore}%
                </span>
                <span className="text-[9px] text-muted-text font-bold uppercase tracking-wider mt-1">
                  KESIAPAN
                </span>
              </div>
            </div>

            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold uppercase tracking-wider text-secondary">
                  Status Kesiapan SKD
                </span>
                <span className="px-2.5 py-0.5 text-[11px] font-semibold rounded-full bg-surface-container text-accent-strong border border-surface-border">
                  {readinessReport.label}
                </span>
              </div>
              <h3 className="text-lg font-bold text-on-surface">{readinessReport.description}</h3>
              <p className="text-xs text-secondary leading-relaxed">
                {readinessReport.recommendations[0] || 'Pertahankan latihan harian untuk mengamankan nilai di atas passing grade BKN.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full lg:w-auto shrink-0">
            <div className="p-3 bg-surface-container-low border border-surface-border rounded-xl text-center">
              <span className="text-[10px] text-muted-text font-semibold uppercase block">Passing Rate</span>
              <span className="font-bold text-base text-on-surface tabular-nums">{readinessReport.breakdown.simPassingRate}%</span>
            </div>
            <div className="p-3 bg-surface-container-low border border-surface-border rounded-xl text-center">
              <span className="text-[10px] text-muted-text font-semibold uppercase block">Mistake Bank</span>
              <span className="font-bold text-base text-tkp tabular-nums">{readinessReport.breakdown.mistakeResolutionRate}%</span>
            </div>
            <div className="p-3 bg-surface-container-low border border-surface-border rounded-xl text-center">
              <span className="text-[10px] text-muted-text font-semibold uppercase block">Flashcards</span>
              <span className="font-bold text-base text-sky-brand tabular-nums">{readinessReport.breakdown.flashcardMastery}%</span>
            </div>
            <div className="p-3 bg-surface-container-low border border-surface-border rounded-xl text-center">
              <span className="text-[10px] text-muted-text font-semibold uppercase block">Sesi Selesai</span>
              <span className="font-bold text-base text-on-surface tabular-nums">{results.length}</span>
            </div>
          </div>
        </div>

        {/* 3 Subtest Diagnosis Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              key: 'TWK',
              pg: 65,
              chip: 'bg-twk-soft text-twk',
              data: studyIntel.subtests.twk,
            },
            {
              key: 'TIU',
              pg: 80,
              chip: 'bg-tiu-soft text-tiu',
              data: studyIntel.subtests.tiu,
            },
            {
              key: 'TKP',
              pg: 166,
              chip: 'bg-tkp-soft text-tkp',
              data: studyIntel.subtests.tkp,
            },
          ].map((sub) => (
            <div key={sub.key} className="card-academic p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-0.5 rounded-md text-xs font-bold ${sub.chip}`}>{sub.key}</span>
                  <span className="text-xs text-muted-text">PG: {sub.pg}</span>
                </div>
                <span
                  className={`text-[10.5px] font-bold px-2.5 py-0.5 rounded-full ${
                    sub.data.status === 'SAFE'
                      ? 'bg-tkp-soft text-tkp'
                      : sub.data.status === 'BORDERLINE'
                      ? 'bg-sun-soft text-[#5A3A00]'
                      : 'bg-twk-soft text-status-danger'
                  }`}
                >
                  {sub.data.status}
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-on-surface tabular-nums">
                  {sub.data.averageScore}
                </span>
                <span
                  className={`text-xs font-semibold tabular-nums ${
                    sub.data.deltaToPassingGrade >= 0 ? 'text-tkp' : 'text-status-danger'
                  }`}
                >
                  {sub.data.deltaToPassingGrade >= 0
                    ? `+${sub.data.deltaToPassingGrade} dari PG`
                    : `${sub.data.deltaToPassingGrade} dari PG`}
                </span>
              </div>
              <p className="text-xs text-secondary leading-relaxed line-clamp-2">{sub.data.explanation}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── SECTION 3: ATURAN & PENILAIAN SKD (rekrutmencpns.id #aturan) ── */}
      <section id="aturan" className="max-w-[1160px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container text-accent-strong text-xs font-semibold border border-surface-border">
            <span className="material-symbols-outlined text-[15px]">fact_check</span>
            <span>Aturan &amp; Penilaian</span>
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-on-surface">
            Cara skor SKD <span className="text-sky-brand">dihitung</span>
          </h2>
          <p className="text-sm text-secondary max-w-2xl">
            Sistem penilaian mengikuti standar CAT BKN. Peserta wajib memenuhi nilai ambang batas (passing grade) di ketiga sub-tes sekaligus.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Scoring Table */}
          <div className="lg:col-span-7 card-academic overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full table-util">
                <thead>
                  <tr>
                    <th>Subtes</th>
                    <th>Soal</th>
                    <th>Bobot Benar</th>
                    <th>Salah / Kosong</th>
                    <th>Passing Grade</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <span className="px-2.5 py-0.5 rounded-md bg-twk-soft text-twk text-xs font-bold">TWK</span>
                    </td>
                    <td className="tabular-nums font-medium">30</td>
                    <td className="tabular-nums font-semibold text-on-surface">+5</td>
                    <td className="tabular-nums">0</td>
                    <td>
                      <span className="inline-block px-3 py-0.5 rounded-full bg-sky-brand text-white text-xs font-bold tabular-nums">
                        65
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <span className="px-2.5 py-0.5 rounded-md bg-tiu-soft text-tiu text-xs font-bold">TIU</span>
                    </td>
                    <td className="tabular-nums font-medium">35</td>
                    <td className="tabular-nums font-semibold text-on-surface">+5</td>
                    <td className="tabular-nums">0</td>
                    <td>
                      <span className="inline-block px-3 py-0.5 rounded-full bg-sky-brand text-white text-xs font-bold tabular-nums">
                        80
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <span className="px-2.5 py-0.5 rounded-md bg-tkp-soft text-tkp text-xs font-bold">TKP</span>
                    </td>
                    <td className="tabular-nums font-medium">45</td>
                    <td className="tabular-nums font-semibold text-on-surface">1 – 5</td>
                    <td className="tabular-nums">Kosong 0</td>
                    <td>
                      <span className="inline-block px-3 py-0.5 rounded-full bg-sky-brand text-white text-xs font-bold tabular-nums">
                        166
                      </span>
                    </td>
                  </tr>
                  <tr className="bg-surface-container-low font-semibold">
                    <td className="text-on-surface">Total SKD</td>
                    <td className="tabular-nums text-on-surface">110</td>
                    <td className="tabular-nums text-on-surface">Maks 550</td>
                    <td className="tabular-nums text-secondary">100 Menit</td>
                    <td className="text-sky-brand font-bold tabular-nums">311 Min</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 3 Rule Callout Cards */}
          <div className="lg:col-span-5 space-y-3.5">
            {[
              {
                icon: 'verified',
                title: 'Wajib Lolos Ketiga Sub-tes',
                desc: 'Skor total tinggi tidak cukup jika salah satu dari TWK, TIU, atau TKP di bawah ambang batas.',
              },
              {
                icon: 'bolt',
                title: 'Tidak Ada Pengurangan Nilai',
                desc: 'Jawaban salah pada TWK & TIU bernilai 0 (bukan minus), sehingga pastikan semua soal terjawab.',
              },
              {
                icon: 'psychology',
                title: 'TKP Bernilai Berjenjang 1–5',
                desc: 'Setiap pilihan jawaban TKP bernilai 1 sampai 5 poin; kosong bernilai 0.',
              },
            ].map((item) => (
              <div key={item.title} className="card-academic p-4 flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-surface-container text-sky-brand flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-on-surface">{item.title}</h4>
                  <p className="text-xs text-secondary mt-0.5 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── SECTION 4: INTERACTIVE PASSING GRADE CALCULATOR BAND ── */}
      <section id="cek-pg" className="bg-surface-container-lowest border-y border-surface-border py-14">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6">
          <PassingGradeCalculator
            initialTwk={latestResult?.score_twk || 80}
            initialTiu={latestResult?.score_tiu || 90}
            initialTkp={latestResult?.score_tkp || 162}
          />
        </div>
      </section>

      {/* ── SECTION 5: STRATEGI WAKTU & FITUR CEPAT ── */}
      <section id="strategi" className="max-w-[1160px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left: 100-Minute Time Bar Card */}
          <div className="lg:col-span-6 card-academic p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-sky-brand uppercase tracking-wider">
                  Strategi Pengerjaan
                </span>
                <h3 className="text-xl font-bold text-on-surface mt-0.5">
                  Pembagian ideal 100 menit
                </h3>
              </div>
              <span className="px-3 py-1 rounded-full bg-surface-container text-accent-strong text-xs font-bold tabular-nums">
                54 detik / soal
              </span>
            </div>

            {/* Stacked Horizontal Segment Bar */}
            <div className="h-9 rounded-xl overflow-hidden flex text-[11px] font-bold text-white shadow-subtle">
              <div className="bg-tkp flex items-center justify-center" style={{ width: '25%' }}>
                TKP · 25m
              </div>
              <div className="bg-twk flex items-center justify-center" style={{ width: '25%' }}>
                TWK · 25m
              </div>
              <div className="bg-tiu flex items-center justify-center" style={{ width: '40%' }}>
                TIU · 40m
              </div>
              <div className="bg-sun text-[#5A3A00] flex items-center justify-center" style={{ width: '10%' }}>
                10m
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs text-secondary pt-1">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-sm bg-tkp shrink-0" />
                <span><b>TKP (25m):</b> Amankan poin 4–5 lebih awal</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-sm bg-twk shrink-0" />
                <span><b>TWK (25m):</b> Baca cepat inti kasus</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-sm bg-tiu shrink-0" />
                <span><b>TIU (40m):</b> Fokus hitungan &amp; silogisme</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-sm bg-sun shrink-0" />
                <span><b>Cek (10m):</b> Tinjau nomor ragu-ragu</span>
              </div>
            </div>
          </div>

          {/* Right: 4 Quick Feature Cards */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              {
                num: '01',
                title: 'Modul Drill Per Bab',
                desc: 'Latih sub-materi 2026 seperti Penalaran Induktif, Empat Konsensus, Matriks, atau TKP.',
                path: '/latihan',
              },
              {
                num: '02',
                title: 'Mistake Bank Otomatis',
                desc: `${unresolvedMistakes.length} soal keliru tercatat untuk remedial terarah.`,
                path: '/mistake-bank',
              },
              {
                num: '03',
                title: 'Flashcards & SKB',
                desc: 'Hafalan regulasi & latihan SKB terstruktur dengan spaced repetition.',
                path: '/flashcards',
              },
              {
                num: '04',
                title: 'AI Bedah Soal & Duel',
                desc: 'Konsultasi pembahasan AI atau tanding cepat di Duel Arena 1v1.',
                path: '/ai-tutor',
              },
            ].map((card) => (
              <button
                key={card.num}
                type="button"
                onClick={() => navigate(card.path)}
                className="card-academic p-5 text-left hover:border-sky-brand/50 hover:-translate-y-0.5 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xl font-extrabold text-sky-brand/40 group-hover:text-sky-brand transition-colors tabular-nums">
                    {card.num}
                  </span>
                  <span className="material-symbols-outlined text-[18px] text-muted-text group-hover:text-sky-brand">
                    arrow_forward
                  </span>
                </div>
                <h4 className="text-sm font-bold text-on-surface">{card.title}</h4>
                <p className="text-xs text-secondary mt-1 leading-relaxed">{card.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ── SECTION 6: ADAPTIVE PLAN & WEAK SUBTOPICS ── */}
      <section className="max-w-[1160px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 8 cols */}
        <div className="lg:col-span-8 space-y-6">
          {/* Adaptive 7-Day Plan */}
          <div className="card-academic p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-surface-border pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-on-surface">Jadwal Belajar Adaptif 7-Hari</h3>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 bg-tiu-soft text-sky-brand-dark rounded-full tabular-nums">
                    {adaptivePlan2.overallProgressPercentage}% Selesai
                  </span>
                </div>
                <p className="text-xs text-secondary mt-0.5">
                  Target harian: {adaptivePlan2.targetDailyQuestions} soal ({adaptivePlan2.weeklyTargetQuestions} soal/minggu)
                </p>
              </div>

              <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-xl border border-surface-border shrink-0 text-xs">
                {(['LIGHT', 'BALANCED', 'INTENSIVE'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setStudyIntensity(lvl)}
                    className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                      studyIntensity === lvl
                        ? 'bg-surface-container-lowest text-sky-brand shadow-subtle'
                        : 'text-secondary hover:text-on-surface'
                    }`}
                  >
                    {lvl === 'LIGHT' ? 'Santai' : lvl === 'BALANCED' ? 'Standar' : 'Intensif'}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-surface-border">
              {adaptivePlan2.weeklySchedule.map((item) => (
                <div
                  key={item.id}
                  className={`py-3 flex items-center justify-between gap-3 transition-colors ${
                    item.isCompleted ? 'opacity-60' : ''
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={item.isCompleted}
                      onChange={() => toggleTaskCompletion(item.id)}
                      className="mt-1 h-4 w-4 rounded text-sky-brand focus:ring-sky-brand border-surface-border cursor-pointer shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10.5px] font-bold text-sky-brand-dark bg-surface-container px-2 py-0.5 rounded-md">
                          {item.dayName}
                        </span>
                        <h4
                          className={`font-semibold text-xs sm:text-sm truncate ${
                            item.isCompleted ? 'line-through text-secondary' : 'text-on-surface'
                          }`}
                        >
                          {item.title}
                        </h4>
                      </div>
                      <p className="text-[11.5px] text-secondary truncate mt-0.5">
                        {item.priorityRationale} · {item.targetQuestions} soal ({item.estimatedMinutes}m)
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (item.category === 'SIMULATION') {
                        handleStartRandomTryout('SKD');
                      } else if (item.category === 'MISTAKE_REVIEW') {
                        navigate('/mistake-bank');
                      } else {
                        handleLaunchTargetedDrill(item.subtopic);
                      }
                    }}
                    className="btn-secondary py-1.5 px-3.5 text-xs shrink-0"
                  >
                    Mulai
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Weak Areas */}
          <div className="card-academic p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <h3 className="text-base font-bold text-on-surface">Subtopik Perlu Remedial</h3>
              <span className="text-xs text-secondary tabular-nums">{dynamicWeaknesses.length} Teridentifikasi</span>
            </div>

            {dynamicWeaknesses.length > 0 ? (
              <div className="divide-y divide-surface-border">
                {dynamicWeaknesses.slice(0, 3).map((w, idx) => (
                  <div key={idx} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[10.5px] font-bold text-sky-brand uppercase">{w.category}</span>
                      <p className="font-semibold text-sm text-on-surface truncate">{w.subtopic}</p>
                      <span className="text-xs text-secondary tabular-nums">
                        {w.unresolvedMistakeCount} salah belum tuntas · Total: {w.totalEncountered} soal
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`font-bold text-sm tabular-nums ${
                          w.accuracy < 50 ? 'text-status-danger' : w.accuracy < 70 ? 'text-sun' : 'text-tkp'
                        }`}
                      >
                        {w.accuracy}%
                      </span>
                      <button
                        type="button"
                        onClick={() => handleLaunchTargetedDrill(w.subtopic)}
                        className="btn-primary py-1.5 px-3.5 text-xs"
                      >
                        Drill
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-secondary bg-surface-container-low rounded-xl border border-surface-border">
                Selesaikan minimal 1 try out untuk mengaktifkan pemetaan kelemahan subtopik otomatis.
              </div>
            )}
          </div>
        </div>

        {/* Right 4 cols */}
        <div className="lg:col-span-4 space-y-6">
          {/* Bank Soal Lokal Ringkasan */}
          <div className="card-academic p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-sky-brand uppercase tracking-wider">Bank Soal Lokal</span>
              <span className="px-2.5 py-0.5 rounded-full bg-tkp-soft text-tkp text-[11px] font-bold tabular-nums">
                {localSummary.total} Soal Siap
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-twk-soft/60 border border-twk/15">
                <span className="text-twk font-bold block">TWK</span>
                <span className="text-lg font-extrabold text-on-surface tabular-nums">{localSummary.byCategory.TWK}</span>
              </div>
              <div className="p-3 rounded-xl bg-tiu-soft/70 border border-tiu/15">
                <span className="text-tiu font-bold block">TIU</span>
                <span className="text-lg font-extrabold text-on-surface tabular-nums">{localSummary.byCategory.TIU}</span>
              </div>
              <div className="p-3 rounded-xl bg-tkp-soft/60 border border-tkp/15">
                <span className="text-tkp font-bold block">TKP</span>
                <span className="text-lg font-extrabold text-on-surface tabular-nums">{localSummary.byCategory.TKP}</span>
              </div>
              <div className="p-3 rounded-xl bg-surface-container-low border border-surface-border">
                <span className="text-sky-brand font-bold block">SKB</span>
                <span className="text-lg font-extrabold text-on-surface tabular-nums">{localSummary.byCategory.SKB}</span>
              </div>
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="dashboard-skb-formation"
                className="text-[11px] font-bold text-secondary uppercase tracking-wider flex items-center justify-between"
              >
                <span>Formasi SKB Target</span>
                <span className="text-sky-brand font-semibold normal-case">{selectedFormation.agency}</span>
              </label>
              <select
                id="dashboard-skb-formation"
                value={selectedFormationId}
                onChange={(e) => handleFormationChange(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-surface-border bg-surface-container-lowest text-on-surface text-xs font-semibold focus:outline-none focus:border-sky-brand"
              >
                {formations.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.agency})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleStartRandomTryout('SKB')}
                className="btn-secondary flex-1 py-2 text-xs"
              >
                Try Out SKB
              </button>
              <button
                type="button"
                onClick={() => navigate('/bank-soal')}
                className="btn-primary flex-1 py-2 text-xs"
              >
                Buka Bank
              </button>
            </div>
          </div>

          {/* Quick Tools */}
          <div className="card-academic p-5 space-y-2.5">
            <span className="text-xs font-bold text-secondary uppercase tracking-wider block mb-1">
              Fitur Pendukung
            </span>

            {[
              { icon: 'assignment_late', color: 'text-twk', title: 'Mistake Bank', desc: `${unresolvedMistakes.length} soal perlu dituntaskan`, path: '/mistake-bank' },
              { icon: 'auto_awesome', color: 'text-sky-brand', title: 'AI Bedah Soal (BYOK)', desc: 'Pembahasan soal & konsep cepat', path: '/ai-tutor' },
              { icon: 'sports_esports', color: 'text-tkp', title: 'Duel Arena 1v1', desc: 'Tanding cepat lawan bot / teman', path: '/duel' },
              ...(userRole === 'ADMIN'
                ? [
                    { icon: 'admin_panel_settings', color: 'text-sky-brand', title: 'Admin Command Center', desc: 'Analitik, moderasi, & pengumuman', path: '/admin' },
                    { icon: 'upload_file', color: 'text-sky-brand', title: 'Import Soal (Admin)', desc: 'Upload JSON/CSV bank soal', path: '/import' },
                  ]
                : []),
            ].map((tool) => (
              <button
                key={tool.path}
                type="button"
                onClick={() => navigate(tool.path)}
                className="w-full p-3 border border-surface-border rounded-xl bg-surface-container-low hover:bg-surface-container flex items-center justify-between transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <span className={`material-symbols-outlined text-[20px] ${tool.color}`}>{tool.icon}</span>
                  <div>
                    <h5 className="font-semibold text-xs text-on-surface">{tool.title}</h5>
                    <p className="text-[11px] text-secondary">{tool.desc}</p>
                  </div>
                </div>
                <span className="material-symbols-outlined text-[16px] text-muted-text">chevron_right</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ── SECTION 7: BOTTOM GRADIENT CTA BANNER ── */}
      <section className="max-w-[1160px] mx-auto px-4 sm:px-6">
        <div className="rounded-[28px] bg-gradient-to-br from-[#3A9BF0] to-[#1F84E0] p-8 sm:p-10 text-white shadow-ticket flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              Siap mengukur kemampuanmu?
            </h2>
            <p className="text-sm text-white/90 leading-relaxed">
              Mulai simulasi Try Out acak sekarang atau jelajahi bank soal per sub-materi untuk memaksimalkan peluang lolos SKD &amp; SKB 2026.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleStartRandomTryout('SKD')}
              className="px-6 py-3 rounded-xl bg-white text-[#166BBA] font-bold text-sm hover:bg-[#EAF5FF] transition-colors inline-flex items-center gap-2 cursor-pointer shadow-subtle"
            >
              <span>Mulai Try Out Acak</span>
              <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/bank-soal')}
              className="px-5 py-3 rounded-xl bg-white/15 border border-white/30 text-white font-semibold text-sm hover:bg-white/25 transition-colors cursor-pointer"
            >
              Kelola Bank Soal
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
