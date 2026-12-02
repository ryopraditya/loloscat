import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { SANG_TUTOR_SYLLABUS, SubChapter, Chapter } from '../lib/syllabus';

type StudyState = 'MASTERED' | 'IN_PROGRESS' | 'NEEDS_REVIEW' | 'HAS_MISTAKES' | 'UNSTARTED';

interface SubChapterMetrics {
  totalQuestions: number;
  attemptedQuestions: number;
  unresolvedMistakes: number;
  progressPercentage: number;
  status: StudyState;
}

export const Latihan: React.FC = () => {
  const { packages, results, mistakes, setActivePackage } = useApp();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const allQuestions = useMemo(() => packages.flatMap((p) => p.questions || []), [packages]);

  // Compute intelligent metrics per sub-chapter
  const getSubChapterMetrics = (sc: SubChapter): SubChapterMetrics => {
    // Priority 1: exact or partial subtopic match (case-insensitive)
    // Priority 2: tag match that includes the sub-chapter name
    // Priority 3: ONLY if a question has NO subtopic at all → fall back to category match
    const matchingQuestions = allQuestions.filter((q) => {
      const qSub = (q.subtopic || '').trim().toLowerCase();
      const scName = sc.name.toLowerCase();

      // Exact match
      if (qSub === scName) return true;
      // Partial match either direction
      if (qSub && (qSub.includes(scName) || scName.includes(qSub))) return true;
      // Tag match
      if (q.tags?.some((t) => scName.includes(t.toLowerCase()) || t.toLowerCase().includes(scName))) return true;
      // Fallback: question has NO subtopic and same category
      if (!qSub && q.category === sc.category) return true;

      return false;
    });

    const totalQuestions = matchingQuestions.length;

    // Check mistake bank for this subtopic
    const subMistakes = mistakes.filter((m) => {
      const q = m.question || allQuestions.find((item) => item.id === m.question_id);
      if (!q) return false;
      const qSub = (q.subtopic || '').trim().toLowerCase();
      const scName = sc.name.toLowerCase();
      return (
        qSub === scName ||
        (qSub && (qSub.includes(scName) || scName.includes(qSub))) ||
        (q.category === sc.category && q.tags?.some((t) => scName.includes(t.toLowerCase())))
      );
    });
    const unresolvedMistakes = subMistakes.filter((m) => !m.is_resolved).length;

    // Check past results to see if user has done drills/exams on this
    const relevantResults = results.filter(
      (r) =>
        r.package_title?.toLowerCase().includes(sc.name.toLowerCase()) ||
        r.package_title?.toLowerCase().includes(sc.category.toLowerCase())
    );

    if (relevantResults.length === 0 && subMistakes.length === 0) {
      return {
        totalQuestions,
        attemptedQuestions: 0,
        unresolvedMistakes: 0,
        progressPercentage: 0,
        status: 'UNSTARTED',
      };
    }

    if (unresolvedMistakes > 2) {
      return {
        totalQuestions,
        attemptedQuestions: relevantResults.length * 10,
        unresolvedMistakes,
        progressPercentage: Math.max(25, Math.min(60, 40 + relevantResults.length * 5)),
        status: 'HAS_MISTAKES',
      };
    }

    if (unresolvedMistakes > 0) {
      return {
        totalQuestions,
        attemptedQuestions: relevantResults.length * 10,
        unresolvedMistakes,
        progressPercentage: Math.max(35, Math.min(75, 50 + relevantResults.length * 5)),
        status: 'NEEDS_REVIEW',
      };
    }

    // High accuracy or multiple completed drills with no mistakes
    if (relevantResults.length >= 2) {
      return {
        totalQuestions,
        attemptedQuestions: relevantResults.length * 10,
        unresolvedMistakes: 0,
        progressPercentage: 100,
        status: 'MASTERED',
      };
    }

    return {
      totalQuestions,
      attemptedQuestions: relevantResults.length * 10,
      unresolvedMistakes: 0,
      progressPercentage: 65,
      status: 'IN_PROGRESS',
    };
  };

  const handleStartDrill = (subChapter: SubChapter) => {
    // Use same precise matching as metrics
    const matchingQuestions = allQuestions.filter((q) => {
      const qSub = (q.subtopic || '').trim().toLowerCase();
      const scName = subChapter.name.toLowerCase();
      if (qSub === scName) return true;
      if (qSub && (qSub.includes(scName) || scName.includes(qSub))) return true;
      if (q.tags?.some((t) => scName.includes(t.toLowerCase()) || t.toLowerCase().includes(scName))) return true;
      if (!qSub && q.category === subChapter.category) return true;
      return false;
    });

    // Only fall back to full category pool if truly no subtopic-matched questions exist
    const questionsToUse = matchingQuestions.length > 0
      ? matchingQuestions
      : allQuestions.filter((q) => q.category === subChapter.category);


    const drillPkg = {
      id: 'pkg-drill-' + subChapter.id + '-' + Date.now(),
      title: `Drill: ${subChapter.name} (${subChapter.code})`,
      category: 'DRILL' as any,
      description: `Latihan fokus sub-bab ${subChapter.name} sesuai silabus buku cetak Sang Tutor (Halaman ${subChapter.pageStart || '-'}).`,
      total_questions: questionsToUse.length,
      time_limit_minutes: Math.max(10, Math.ceil(questionsToUse.length * 1.5)),
      passing_grade_twk: 65,
      passing_grade_tiu: 80,
      passing_grade_tkp: 166,
      questions: questionsToUse,
    };

    setActivePackage(drillPkg);
    navigate('/simulasi-cat');
  };

  const handleConsultAI = (subChapter: SubChapter) => {
    navigate('/ai-tutor', {
      state: {
        prefillPrompt: `Halo AI Tutor, tolong bedah dan jelaskan ringkasan materi serta konsep inti untuk bab **${subChapter.name} (${subChapter.code})** pada buku Sang Tutor. Berikan juga 2 contoh tipe soal jebakan yang sering keluar di CAT BKN beserta trik cepat mengerjakannya.`,
        subChapter,
      },
    });
  };

  const handleImportForSubChapter = (subChapter: SubChapter) => {
    navigate('/import', {
      state: {
        prefillSubChapter: subChapter,
      },
    });
  };

  const filteredChapters = SANG_TUTOR_SYLLABUS.filter((ch) => {
    if (activeTab !== 'ALL' && ch.category !== activeTab) return false;
    return true;
  });

  const renderStateBadge = (status: StudyState) => {
    switch (status) {
      case 'MASTERED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold font-data-mono bg-state-mastered/15 text-state-mastered border border-state-mastered/30">
            <span className="material-symbols-outlined text-[12px]">check_circle</span>
            Sudah Dikuasai
          </span>
        );
      case 'IN_PROGRESS':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold font-data-mono bg-state-in-progress/15 text-state-in-progress border border-state-in-progress/30">
            <span className="material-symbols-outlined text-[12px]">trending_up</span>
            Sedang Dipelajari
          </span>
        );
      case 'NEEDS_REVIEW':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold font-data-mono bg-state-review/15 text-state-review border border-state-review/30">
            <span className="material-symbols-outlined text-[12px]">replay</span>
            Perlu Diulang
          </span>
        );
      case 'HAS_MISTAKES':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold font-data-mono bg-state-mistake/15 text-state-mistake border border-state-mistake/30">
            <span className="material-symbols-outlined text-[12px]">warning</span>
            Ada Kesalahan
          </span>
        );
      case 'UNSTARTED':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold font-data-mono bg-state-neutral/15 text-state-neutral border border-state-neutral/30">
            <span className="material-symbols-outlined text-[12px]">schedule</span>
            Belum Mulai
          </span>
        );
    }
  };

  const getProgressColor = (status: StudyState) => {
    switch (status) {
      case 'MASTERED':
        return 'bg-state-mastered';
      case 'IN_PROGRESS':
        return 'bg-accent';
      case 'NEEDS_REVIEW':
        return 'bg-state-review';
      case 'HAS_MISTAKES':
        return 'bg-state-mistake';
      default:
        return 'bg-muted-text/30';
    }
  };

  return (
    <div className="p-4 md:p-container-padding max-w-max-width-content mx-auto space-y-6">
      {/* Top Banner: Study Pathway Overview */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-surface-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-label-caps text-[10px] font-bold text-accent uppercase bg-surface-container px-2 py-0.5 rounded-sm border border-surface-border tracking-wider">
              SILABUS RESMI SANG TUTOR
            </span>
            <span className="font-data-mono text-xs text-secondary">Silabus Lengkap CPNS 2026</span>
          </div>
          <h2 className="font-display-lg text-2xl md:text-3xl font-bold text-on-surface mt-1">
            Modul Belajar & Pathway
          </h2>
          <p className="font-body-md text-secondary text-xs sm:text-sm">
            Pantau progres penguasaan setiap bab secara bertahap, drill soal terarah, dan bedah konsep bersama AI Tutor
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => navigate('/import')}
            className="btn-secondary py-2 px-3 text-xs"
          >
            <span className="material-symbols-outlined text-[16px]">upload_file</span>
            <span>Import JSON</span>
          </button>
          <button
            onClick={() => navigate('/simulasi-cat')}
            className="btn-primary py-2 px-4 text-xs"
          >
            <span className="material-symbols-outlined text-[16px]">play_circle</span>
            <span>Simulasi Ujian</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'ALL', label: 'Semua Modul' },
            { id: 'TWK', label: 'Bagian I: TWK' },
            { id: 'TIU', label: 'Bagian II: TIU' },
            { id: 'TKP', label: 'Bagian III: TKP' },
            { id: 'SKB', label: 'SKB Statistisi BPS' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low text-secondary hover:bg-surface-container border border-surface-border'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <input
            type="text"
            placeholder="Cari sub-bab materi..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="px-3 py-1.5 pl-8 border border-surface-border rounded-md text-xs bg-surface-container-lowest text-on-surface focus:outline-none focus:border-primary w-full sm:w-60 transition-colors"
          />
          <span className="material-symbols-outlined absolute left-2.5 top-1.5 text-[16px] text-secondary">
            search
          </span>
        </div>
      </div>

      {/* Chapters Progressive Pathway */}
      <div className="space-y-8">
        {filteredChapters.map((chapter: Chapter) => {
          const filteredSubChapters = chapter.subChapters.filter(
            (sc) =>
              sc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
              sc.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
              sc.code.toLowerCase().includes(searchQuery.toLowerCase())
          );

          if (filteredSubChapters.length === 0) return null;

          // Calculate chapter stats
          const subMetricsList = filteredSubChapters.map((sc) => getSubChapterMetrics(sc));
          const masteredCount = subMetricsList.filter((m) => m.status === 'MASTERED').length;
          const inProgressCount = subMetricsList.filter((m) => m.status === 'IN_PROGRESS').length;
          const needsReviewCount = subMetricsList.filter((m) => m.status === 'NEEDS_REVIEW' || m.status === 'HAS_MISTAKES').length;
          const unstartedCount = subMetricsList.filter((m) => m.status === 'UNSTARTED').length;

          const totalProgressSum = subMetricsList.reduce((acc, m) => acc + m.progressPercentage, 0);
          const overallChapterProgress = Math.round(totalProgressSum / filteredSubChapters.length);

          const cleanTitle = chapter.title
            .replace(/^Ringkasan Materi & Soal (TWK|TIU|TKP|SKB) \((.*?)\)$/, '$2')
            .replace(/^Ringkasan Materi & Soal /, '');

          return (
            <div key={chapter.id} className="space-y-3">
              {/* PROGRESSIVE STUDY CHAPTER HEADER */}
              <div className="card-academic p-5 bg-surface-container-lowest space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-label-caps text-[10px] font-bold tracking-widest text-accent uppercase bg-surface-container px-2 py-0.5 rounded-sm border border-surface-border">
                        MODUL BELAJAR
                      </span>
                      <span className="text-xs text-secondary font-data-mono font-medium">
                        {chapter.part}
                      </span>
                    </div>
                    <h3 className="font-headline-md text-base md:text-lg font-bold text-on-surface mt-1">
                      {chapter.category} — {cleanTitle}
                    </h3>
                    <p className="text-xs text-secondary mt-0.5 max-w-2xl">
                      {chapter.description}
                    </p>
                  </div>

                  {/* Visual Progress Box */}
                  <div className="flex items-center gap-4 bg-surface-container-low px-4 py-2.5 rounded-md border border-surface-border shrink-0">
                    <div className="text-right">
                      <span className="font-label-caps text-[9px] text-secondary uppercase tracking-wider block font-bold">
                        PROGRES BAB
                      </span>
                      <span className="font-data-mono text-lg font-bold text-on-surface">
                        {overallChapterProgress}%
                      </span>
                    </div>
                    <div className="w-24 sm:w-28 bg-surface-container h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-primary h-full rounded-full transition-all duration-300"
                        style={{ width: `${overallChapterProgress}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Summary State Counts Bar */}
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-surface-border text-xs">
                  <span className="font-bold text-on-surface">
                    {filteredSubChapters.length} Sub-bab
                  </span>
                  <span className="text-secondary">·</span>
                  <span className="flex items-center gap-1.5 text-status-success font-medium">
                    <span className="w-2 h-2 rounded-full bg-status-success" />
                    <b>{masteredCount}</b> tuntas
                  </span>
                  <span className="text-secondary">·</span>
                  <span className="flex items-center gap-1.5 text-accent font-medium">
                    <span className="w-2 h-2 rounded-full bg-accent" />
                    <b>{inProgressCount}</b> berjalan
                  </span>
                  {needsReviewCount > 0 && (
                    <>
                      <span className="text-secondary">·</span>
                      <span className="flex items-center gap-1.5 text-status-danger font-medium">
                        <span className="w-2 h-2 rounded-full bg-status-danger" />
                        <b>{needsReviewCount}</b> perlu review
                      </span>
                    </>
                  )}
                  <span className="text-secondary">·</span>
                  <span className="flex items-center gap-1.5 text-secondary font-medium">
                    <span className="w-2 h-2 rounded-full bg-surface-border" />
                    <b>{unstartedCount}</b> belum
                  </span>
                </div>
              </div>

              {/* Sub-chapters Pathway Cards */}
              <div className="grid grid-cols-1 gap-2.5">
                {filteredSubChapters.map((sc, idx) => {
                  const metrics = subMetricsList[idx];

                  return (
                    <div
                      key={sc.id}
                      className="card-academic p-4 bg-surface-container-lowest hover:border-slate-400 transition-colors space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {/* Code Badge */}
                            <span className="font-data-mono text-[11px] font-bold px-1.5 py-0.2 rounded bg-surface-container text-on-surface border border-surface-border">
                              {sc.code}
                            </span>
                            {sc.pageStart && (
                              <span className="font-data-mono text-[10px] text-secondary bg-surface-container-low px-1.5 py-0.2 rounded">
                                Hal. {sc.pageStart}
                              </span>
                            )}
                            <h4 className="font-headline-sm text-sm sm:text-base font-bold text-on-surface">
                              {sc.name}
                            </h4>

                            {/* Semantic State Badge */}
                            {renderStateBadge(metrics.status)}
                          </div>

                          <p className="text-xs text-secondary leading-relaxed max-w-3xl">
                            {sc.description}
                          </p>
                        </div>

                        {/* Right Status / Progress Indicator */}
                        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-1.5 shrink-0 bg-surface-container-low/60 sm:bg-transparent p-2 sm:p-0 rounded-md">
                          <div className="flex items-center gap-2">
                            <span className="font-data-mono text-xs font-bold text-on-surface">
                              {metrics.progressPercentage}%
                            </span>
                            <div className="w-16 bg-surface-container h-1.5 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${getProgressColor(metrics.status)}`}
                                style={{ width: `${metrics.progressPercentage}%` }}
                              />
                            </div>
                          </div>
                          <span className="text-[11px] text-secondary font-data-mono">
                            {metrics.totalQuestions > 0 ? `${metrics.totalQuestions} Soal Tersedia` : 'Belum Ada Soal'}
                            {metrics.unresolvedMistakes > 0 && ` · ${metrics.unresolvedMistakes} salah`}
                          </span>
                        </div>
                      </div>

                      {/* Action Buttons: Clean Study Hierarchy */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-surface-border">
                        <div className="flex items-center gap-1.5">
                          {/* Secondary: Bedah AI */}
                          <button
                            onClick={() => handleConsultAI(sc)}
                            className="btn-secondary py-1 px-2.5 text-xs flex items-center gap-1"
                            title="Bedah materi dan konsep bab ini dengan AI Tutor"
                          >
                            <span className="material-symbols-outlined text-[15px] text-primary">psychology</span>
                            <span>Bedah AI</span>
                          </button>

                          {/* Secondary: Import Soal */}
                          <button
                            onClick={() => handleImportForSubChapter(sc)}
                            className="btn-ghost py-1 px-2 text-xs flex items-center gap-1 text-secondary"
                            title="Upload file JSON soal untuk bab ini"
                          >
                            <span className="material-symbols-outlined text-[15px]">upload</span>
                            <span>Import Soal</span>
                          </button>
                        </div>

                        {/* Primary Study Action: Lanjutkan / Mulai Latihan */}
                        <button
                          onClick={() => handleStartDrill(sc)}
                          className="btn-primary py-1 px-3.5 text-xs font-bold flex items-center gap-1"
                        >
                          <span>{metrics.progressPercentage > 0 ? 'Lanjutkan Drill' : 'Mulai Drill'}</span>
                          <span className="material-symbols-outlined text-[15px]">
                            arrow_forward
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
