import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { calculateExamReadiness } from '../lib/examReadiness';
import { analyzeWeakSubtopics, generateAdaptiveRemedialPackage } from '../lib/remedialEngine';

export const Dashboard: React.FC = () => {
  const { packages, results, mistakes, decks, userRole, setActivePackage, importPackage } = useApp();
  const { user, insforgeConfig } = useAuth();
  const navigate = useNavigate();

  const unresolvedMistakes = mistakes.filter((m) => !m.is_resolved);
  const dueFlashcards = decks.reduce(
    (acc, d) =>
      acc + (d.cards?.filter((c) => new Date(c.next_review_at) <= new Date()).length || 0),
    0
  );

  const latestResult = results[0];
  const activePkg = packages[0];

  // 1. Calculate Exam Readiness
  const readinessReport = useMemo(() => {
    return calculateExamReadiness(results, mistakes, decks);
  }, [results, mistakes, decks]);

  // 2. Calculate Real Dynamic Weak Subtopics
  const allQuestions = useMemo(() => {
    return packages.flatMap((p) => p.questions || []);
  }, [packages]);

  const dynamicWeaknesses = useMemo(() => {
    return analyzeWeakSubtopics(results, mistakes, allQuestions);
  }, [results, mistakes, allQuestions]);

  const handleStartExam = (pkg = activePkg) => {
    if (pkg) {
      setActivePackage(pkg);
      navigate('/simulasi-cat');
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
      {/* Top Greeting & Sync Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-surface-border pb-4">
        <div>
          <h2 className="font-display-lg text-2xl md:text-3xl font-bold text-on-surface">
            Selamat datang kembali{user?.name ? `, ${user.name.split(' ')[0]}` : ''}
          </h2>
          <p className="font-body-md text-secondary text-sm md:text-base">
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
            <span className="text-[10px] text-secondary font-label-caps block">SIMULASI</span>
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

      {/* Grid: 2 Columns (Primary Actions & Stats) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 8 Cols: Continue Learning & Priorities */}
        <div className="lg:col-span-8 space-y-6">
          {/* Continue Learning Card */}
          {activePkg ? (
            <div className="card-util p-5 md:p-6 bg-surface-container-lowest rounded-2xl border border-surface-border flex flex-col justify-between border-l-4 border-l-primary shadow-sm">
              <div className="flex justify-between items-start mb-3">
                <span className="font-label-caps text-label-caps text-primary uppercase tracking-wider font-bold">
                  CONTINUE LEARNING
                </span>
                <span className="px-2.5 py-0.5 text-xs font-data-mono font-bold bg-surface-container text-on-surface rounded-md border border-surface-border">
                  {activePkg.category || 'SKD'}
                </span>
              </div>

              <div className="mb-4">
                <h3 className="font-headline-md text-lg md:text-xl font-bold text-on-surface mb-1">
                  {activePkg.title}
                </h3>
                <p className="font-body-sm text-secondary text-sm">
                  {activePkg.questions?.length || activePkg.total_questions || 0} soal · {activePkg.time_limit_minutes} menit · Standar CAT BKN
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-surface-border">
                <div className="flex items-center gap-4 text-xs text-secondary">
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px] text-primary">quiz</span>
                    {activePkg.questions?.length || activePkg.total_questions || 0} Soal
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px] text-primary">timer</span>
                    {activePkg.time_limit_minutes} Menit
                  </span>
                </div>
                <button
                  onClick={() => handleStartExam(activePkg)}
                  className="px-4 py-2 bg-primary text-on-primary font-bold text-xs rounded-xl hover:bg-surface-tint transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <span>LANJUTKAN</span>
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="card-util p-6 bg-surface-container-lowest rounded-2xl border border-surface-border flex flex-col justify-between shadow-sm">
              <div className="flex justify-between items-start mb-2">
                <span className="font-label-caps text-label-caps text-secondary uppercase tracking-wider font-bold">
                  SIMULASI CAT
                </span>
                <span className="px-2.5 py-0.5 text-xs font-data-mono font-bold bg-surface-container text-secondary rounded border border-surface-border">
                  KOSONG
                </span>
              </div>
              <div className="my-2">
                <h3 className="font-headline-md text-base font-bold text-on-surface mb-1">
                  Belum Ada Paket Soal Tersedia
                </h3>
                <p className="font-body-sm text-secondary text-xs">
                  {userRole === 'ADMIN'
                    ? 'Import file JSON/CSV paket soal untuk mulai mengerjakan simulasi dan latihan.'
                    : 'Paket soal saat ini belum diimpor oleh Administrator.'}
                </p>
              </div>
              <div className="pt-3 border-t border-surface-border flex justify-end">
                {userRole === 'ADMIN' ? (
                  <button
                    onClick={() => navigate('/import')}
                    className="px-4 py-2 bg-primary text-on-primary font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">upload_file</span>
                    <span>Import Soal</span>
                  </button>
                ) : (
                  <button
                    onClick={() => navigate('/bank-soal')}
                    className="px-4 py-2 border border-surface-border bg-surface-container text-xs font-bold rounded-xl text-on-surface cursor-pointer"
                  >
                    Buka Bank Soal
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Today's Priorities */}
          <div className="card-util p-5 md:p-6 bg-surface-container-lowest rounded-2xl border border-surface-border shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-headline-sm text-base font-bold text-on-surface uppercase tracking-wider font-label-caps">
                TODAY'S PRIORITIES
              </h3>
              <span className="text-xs text-secondary font-data-mono">
                {new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' })}
              </span>
            </div>

            <div className="space-y-3">
              {/* Priority 1: Flashcards */}
              <div className="p-3 bg-surface-container-low border border-surface-border rounded-xl flex items-center justify-between hover:bg-surface-container transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-950/40 text-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-[20px]">style</span>
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-on-surface">
                      {dueFlashcards > 0 ? `${dueFlashcards} flashcards jatuh tempo hari ini` : 'Flashcards UU No. 43/2009 siap review'}
                    </h4>
                    <p className="text-xs text-secondary">
                      Regulasi kearsipan &amp; norma ANRI (Spaced Repetition SM-2)
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => navigate('/flashcards')}
                  className="px-3 py-1.5 border border-surface-border bg-surface-container text-on-surface font-bold text-xs rounded-lg hover:border-primary hover:text-primary transition-all cursor-pointer"
                >
                  REVIEW
                </button>
              </div>

              {/* Priority 2: Mistake Bank */}
              <div className="p-3 bg-surface-container-low border border-surface-border rounded-xl flex items-center justify-between hover:bg-surface-container transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-red-100 dark:bg-red-950/40 text-status-danger flex items-center justify-center">
                    <span className="material-symbols-outlined text-[20px]">assignment_late</span>
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-on-surface">
                      {unresolvedMistakes.length > 0
                        ? `${unresolvedMistakes.length} butir soal di Mistake Bank belum tuntas`
                        : 'Mistake Bank tuntas (0 catatan salah)'}
                    </h4>
                    <p className="text-xs text-secondary">
                      Evaluasi kesalahan dan remedial konsep hingga 100%
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => navigate('/mistake-bank')}
                  className="px-3 py-1.5 border border-surface-border bg-surface-container text-on-surface font-bold text-xs rounded-lg hover:border-primary hover:text-primary transition-all cursor-pointer"
                >
                  DRILL
                </button>
              </div>
            </div>
          </div>

          {/* ── TOP WEAK AREAS (ADAPTIVE DIAGNOSTICS) ── */}
          <div className="card-util p-5 md:p-6 bg-surface-container-lowest rounded-2xl border border-surface-border shadow-sm">
            <h3 className="font-headline-sm text-base font-bold text-on-surface mb-4 uppercase tracking-wider font-label-caps">
              TOP WEAK AREAS (DIAGNOSIS KELULUSAN ADAPTIF)
            </h3>

            {dynamicWeaknesses.length > 0 ? (
              <div className="space-y-3">
                {dynamicWeaknesses.slice(0, 3).map((w, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 border border-surface-border rounded-xl bg-surface-container-low">
                    <div>
                      <span className="text-xs font-bold text-secondary font-label-caps">{w.category}</span>
                      <p className="font-semibold text-sm text-on-surface">{w.subtopic}</p>
                      <span className="text-[10px] text-secondary font-data-mono">
                        {w.unresolvedMistakeCount} butir salah belum tuntas
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-data-mono font-bold text-sm text-status-warning">{w.accuracy}%</span>
                      <button
                        onClick={() => handleLaunchTargetedDrill(w.subtopic)}
                        className="px-3 py-1 bg-surface-container hover:bg-surface-container-high border border-surface-border text-on-surface font-bold text-xs rounded-lg hover:border-primary hover:text-primary transition-all cursor-pointer"
                      >
                        DRILL
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-secondary bg-surface-container-low rounded-xl">
                Selesaikan simulasi CAT untuk mengaktifkan pemetaan kelemahan subtopik otomatis.
              </div>
            )}
          </div>
        </div>

        {/* Right 4 Cols: Progress Target & Quick Tools */}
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
                      <h5 className="font-semibold text-xs text-on-surface">Import JSON Soal</h5>
                      <span className="text-[9px] font-bold px-1 rounded bg-primary text-on-primary">ADMIN</span>
                    </div>
                    <p className="text-[11px] text-secondary">Digitasi paket soal Sang Tutor</p>
                  </div>
                </div>
                <span className="material-symbols-outlined text-[16px] text-secondary">chevron_right</span>
              </button>
            )}
          </div>

          {/* Insforge Storage / DB Status */}
          <div className="card-util p-4 bg-surface-container-lowest text-xs text-secondary space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-on-surface">Insforge Cloud</span>
              <span className="font-data-mono">{insforgeConfig.isConnected ? 'Connected' : 'Offline'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Paket Terdaftar</span>
              <span className="font-data-mono font-bold text-on-surface">{packages.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Kartu Flashcards</span>
              <span className="font-data-mono font-bold text-on-surface">
                {decks.reduce((a, d) => a + (d.cards?.length || 0), 0)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
