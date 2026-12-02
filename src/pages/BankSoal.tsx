import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { QuestionPackage, Question, QuestionOption, ExamCategory, QuestionCategory } from '../types';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { auditQuestionPackageQuality, validateLatexSyntax } from '../lib/questionQuality';
import { rankRecommendedPackages } from '../lib/contentDiscovery';
import {
  generateRandomTryoutPackage,
  getCuratedSkdTryoutPackages,
  getLocalBankSummary,
} from '../lib/localQuestionBank';
import { getSelectedFormationId } from '../lib/formations';

export const BankSoal: React.FC = () => {
  const { 
    packages, 
    results, 
    mistakes,
    activePackage, 
    setActivePackage, 
    userRole, 
    importPackage,
    updatePackage,
    deletePackage,
    updateQuestion,
    deleteQuestion,
    createQuestion,
  } = useApp();
  const navigate = useNavigate();

  const localSummary = useMemo(() => getLocalBankSummary(), []);
  const curatedTryouts = useMemo(() => getCuratedSkdTryoutPackages(), []);
  const [isImportingLocal, setIsImportingLocal] = useState(false);

  const handleLaunchCuratedTryout = (pkg: QuestionPackage) => {
    setActivePackage(pkg);
    navigate('/simulasi-cat');
  };

  const handleLaunchLocalRandom = (mode: 'SKD' | 'SKB') => {
    const generated = generateRandomTryoutPackage(
      mode,
      mode === 'SKB' ? { formationId: getSelectedFormationId() } : undefined
    );
    setActivePackage(generated);
    navigate('/simulasi-cat');
  };

  const handleSaveLocalToPackages = async (mode: 'SKD' | 'SKB') => {
    if (isImportingLocal) return;
    setIsImportingLocal(true);
    try {
      const generated = generateRandomTryoutPackage(
        mode,
        mode === 'SKB' ? { formationId: getSelectedFormationId() } : undefined
      );
      const { id: _id, questions: qs = [], ...meta } = generated;
      const saved = await importPackage(meta, qs);
      setSelectedPkgId(saved.id);
    } finally {
      setIsImportingLocal(false);
    }
  };

  const [selectedPkgId, setSelectedPkgId] = useState<string>(packages[0]?.id || '');
  const [filterCategory, setFilterCategory] = useState<'ALL' | 'SKD' | 'SKB' | 'DRILL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showQualityReportModal, setShowQualityReportModal] = useState(false);

  const recommendedRankings = useMemo(() => {
    return rankRecommendedPackages(packages, results, mistakes);
  }, [packages, results, mistakes]);

  const filteredPackages = useMemo(() => {
    return packages.filter((pkg) => {
      const matchCat =
        filterCategory === 'ALL' ||
        (filterCategory === 'SKB' ? (pkg.category || '').startsWith('SKB') : pkg.category === filterCategory);
      const matchSearch =
        pkg.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (pkg.description && pkg.description.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchCat && matchSearch;
    });
  }, [packages, filterCategory, searchQuery]);

  const currentPkg = packages.find((p) => p.id === selectedPkgId) || filteredPackages[0] || packages[0];
  const questions = currentPkg?.questions || [];

  const qualityReport = useMemo(() => {
    return auditQuestionPackageQuality(questions);
  }, [questions]);

  // Gating rule: Admin can always view, Peserta only if completed at least once
  const hasCompletedExam = currentPkg ? results.some((r) => r.package_id === currentPkg.id) : false;
  const canViewDiscussion = userRole === 'ADMIN' || hasCompletedExam;

  // Modals state
  const [editingPkg, setEditingPkg] = useState<QuestionPackage | null>(null);
  const [pkgToDelete, setPkgToDelete] = useState<QuestionPackage | null>(null);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [isAddingQuestion, setIsAddingQuestion] = useState(false);
  const [questionToDelete, setQuestionToDelete] = useState<Question | null>(null);

  // New Question Form state
  const [newQText, setNewQText] = useState('');
  const [newQCategory, setNewQCategory] = useState<QuestionCategory>('TWK');
  const [newQSubtopic, setNewQSubtopic] = useState('');
  const [newQCorrectAnswer, setNewQCorrectAnswer] = useState('A');
  const [newQDiscussion, setNewQDiscussion] = useState('');
  const [newQImageUrl, setNewQImageUrl] = useState('');
  const [newQOptions, setNewQOptions] = useState<QuestionOption[]>([
    { key: 'A', text: '', score: 5 },
    { key: 'B', text: '', score: 0 },
    { key: 'C', text: '', score: 0 },
    { key: 'D', text: '', score: 0 },
    { key: 'E', text: '', score: 0 },
  ]);

  // Handle Edit Package submit
  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPkg) return;
    await updatePackage(editingPkg.id, {
      title: editingPkg.title,
      category: editingPkg.category,
      description: editingPkg.description,
      time_limit_minutes: Number(editingPkg.time_limit_minutes),
      passing_grade_twk: Number(editingPkg.passing_grade_twk),
      passing_grade_tiu: Number(editingPkg.passing_grade_tiu),
      passing_grade_tkp: Number(editingPkg.passing_grade_tkp),
    });
    setEditingPkg(null);
  };

  // Handle Delete Package
  const handleConfirmDeletePackage = async () => {
    if (!pkgToDelete) return;
    await deletePackage(pkgToDelete.id);
    setPkgToDelete(null);
    if (packages.length > 1) {
      setSelectedPkgId(packages.find((p) => p.id !== pkgToDelete.id)?.id || '');
    }
  };

  // Handle Edit Question submit
  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion) return;
    await updateQuestion(editingQuestion.id, {
      text: editingQuestion.text,
      category: editingQuestion.category,
      subtopic: editingQuestion.subtopic,
      correct_answer: editingQuestion.correct_answer,
      discussion_text: editingQuestion.discussion_text,
      image_url: editingQuestion.image_url || null,
      options: editingQuestion.options,
    });
    setEditingQuestion(null);
  };

  // Handle Add Question submit
  const handleCreateQuestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPkg || !newQText.trim()) return;

    await createQuestion(currentPkg.id, {
      question_number: questions.length + 1,
      category: newQCategory,
      subtopic: newQSubtopic || 'Umum',
      text: newQText,
      image_url: newQImageUrl || null,
      options: newQOptions,
      correct_answer: newQCorrectAnswer,
      discussion_text: newQDiscussion,
      tags: [newQCategory, newQSubtopic || 'Soal'],
    });

    setIsAddingQuestion(false);
    setNewQText('');
    setNewQDiscussion('');
    setNewQImageUrl('');
  };

  // Handle Delete Question
  const handleConfirmDeleteQuestion = async () => {
    if (!questionToDelete) return;
    await deleteQuestion(questionToDelete.id);
    setQuestionToDelete(null);
  };

  return (
    <div className="p-4 md:p-container-padding max-w-max-width-content mx-auto space-y-6">
      {/* Top Header with Role Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-surface-border pb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-label-caps text-[10px] font-bold px-2 py-0.5 rounded-sm border uppercase text-secondary bg-surface-container border-surface-border">
              Repository Soal & Pembahasan
            </span>
            <span className="text-xs text-secondary font-data-mono">
              {packages.length} Paket Tersimpan
            </span>
          </div>
          <h2 className="font-display-lg text-2xl md:text-3xl font-bold text-on-surface">
            Bank Soal & Paket
          </h2>
          <p className="font-body-md text-secondary text-xs sm:text-sm">
            Tinjau dan kelola seluruh butir soal simulasi CAT SKD &amp; SKB Multi-Formasi (Statistisi BPS &amp; Umum)
          </p>
        </div>

        {/* Authenticated Role Status & Import Button */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="px-3 py-1.5 rounded-md border text-xs font-bold flex items-center gap-1.5 bg-surface-container text-on-surface border-surface-border">
            <span className="material-symbols-outlined text-[16px] text-primary">
              {userRole === 'ADMIN' ? 'admin_panel_settings' : 'school'}
            </span>
            <span>{userRole === 'ADMIN' ? 'Akses: Administrator' : 'Akses: Peserta'}</span>
          </div>

          {userRole === 'ADMIN' && (
            <button
              onClick={() => navigate('/import')}
              className="btn-primary py-1.5 px-3.5 text-xs"
            >
              <span className="material-symbols-outlined text-[16px]">upload_file</span>
              <span>Import JSON</span>
            </button>
          )}
        </div>
      </div>

      {/* Local JSON Bank Quick Banner */}
      <div className="card-academic p-5 bg-gradient-to-r from-[#EAF5FF] via-surface-container-lowest to-surface-container-lowest dark:from-[#152840] border border-surface-border flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-sky-brand text-white text-[11px] font-bold">
              Bank Lokal Siap Pakai
            </span>
            <span className="text-xs font-semibold text-secondary tabular-nums">
              {localSummary.total} Soal ({localSummary.byCategory.TWK} TWK · {localSummary.byCategory.TIU} TIU · {localSummary.byCategory.TKP} TKP · {localSummary.byCategory.SKB} SKB)
            </span>
          </div>
          <h3 className="text-base font-bold text-on-surface">
            Rakit Paket Try Out Acak dari Bank Soal JSON Lokal
          </h3>
          <p className="text-xs text-secondary">
            Langsung kerjakan simulasi acak atau simpan sebagai paket permanen ke daftar Bank Soal Anda.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleLaunchLocalRandom('SKD')}
            className="btn-primary py-2 px-4 text-xs"
          >
            <span className="material-symbols-outlined text-[16px]">shuffle</span>
            <span>Mulai Try Out Acak SKD</span>
          </button>
          <button
            type="button"
            disabled={isImportingLocal}
            onClick={() => handleSaveLocalToPackages('SKD')}
            className="btn-secondary py-2 px-3.5 text-xs"
          >
            <span className="material-symbols-outlined text-[16px] text-sky-brand">bookmark_add</span>
            <span>{isImportingLocal ? 'Menyimpan...' : 'Simpan Paket SKD'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleLaunchLocalRandom('SKB')}
            className="btn-secondary py-2 px-3.5 text-xs"
          >
            <span>Drill SKB ({localSummary.byCategory.SKB})</span>
          </button>
        </div>
      </div>

      {/* 3 Curated Full SKD CPNS 2026 Tryouts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {curatedTryouts.map((cp, idx) => (
          <div key={cp.id} className="card-academic p-4 flex flex-col justify-between gap-3 bg-surface-container-lowest">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded-full bg-tiu-soft text-sky-brand-dark text-[10px] font-bold">
                  SKD CPNS 2026 · Paket {idx + 1}
                </span>
                <span className="text-[11px] font-semibold text-secondary tabular-nums">
                  {cp.total_questions} Soal · {cp.time_limit_minutes}m
                </span>
              </div>
              <h4 className="text-sm font-bold text-on-surface leading-snug">{cp.title}</h4>
              <p className="text-[11.5px] text-secondary line-clamp-2 leading-relaxed">{cp.description}</p>
            </div>
            <button
              type="button"
              onClick={() => handleLaunchCuratedTryout(cp)}
              className="btn-primary w-full py-2 text-xs justify-center"
            >
              <span className="material-symbols-outlined text-[16px]">play_arrow</span>
              <span>Mulai Paket {idx + 1}</span>
            </button>
          </div>
        ))}
      </div>

      {/* Package Selector Cards & Details */}
      {packages.length === 0 ? (
        <div className="card-academic p-10 text-center bg-surface-container-lowest space-y-4 max-w-xl mx-auto border-dashed my-4">
          <div className="w-14 h-14 rounded-2xl bg-surface-container text-sky-brand mx-auto flex items-center justify-center">
            <span className="material-symbols-outlined text-3xl">library_books</span>
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-on-surface">
              Belum Ada Paket Tersimpan di Daftar Pribadi
            </h3>
            <p className="text-xs text-secondary max-w-md mx-auto leading-relaxed">
              Klik <b>Simpan Paket SKD</b> di atas untuk menyimpan paket acak dari {localSummary.total} soal lokal, atau import file JSON baru.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              disabled={isImportingLocal}
              onClick={() => handleSaveLocalToPackages('SKD')}
              className="btn-primary py-2 px-4 text-xs"
            >
              <span>Simpan Paket SKD Lokal</span>
            </button>
            {userRole === 'ADMIN' && (
              <button
                onClick={() => navigate('/import')}
                className="btn-secondary py-2 px-4 text-xs"
              >
                <span className="material-symbols-outlined text-[16px]">upload_file</span>
                <span>Import JSON Baru</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* ── PERSONALIZED CONTENT DISCOVERY BANNER ── */}
          {recommendedRankings.length > 0 && (
            <div className="card-academic p-4 bg-surface-container-lowest space-y-3">
              <div className="flex items-center justify-between border-b border-surface-border pb-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-lg">auto_awesome</span>
                  <h3 className="font-headline-sm text-xs md:text-sm font-bold text-on-surface uppercase tracking-wider font-label-caps">
                    REKOMENDASI PAKET SOAL UNTUK ANDA
                  </h3>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.2 rounded bg-surface-container text-secondary font-data-mono">
                  Adaptive Ranking
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {recommendedRankings.slice(0, 3).map((rec) => (
                  <div
                    key={rec.package.id}
                    onClick={() => setSelectedPkgId(rec.package.id)}
                    className={`p-3.5 rounded-md cursor-pointer transition-colors border ${
                      selectedPkgId === rec.package.id
                        ? 'border-primary bg-surface-container-low shadow-sm'
                        : 'border-surface-border bg-surface-container-lowest hover:bg-surface-container-low/60'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[9px] font-bold px-1.5 py-0.2 rounded uppercase bg-primary text-on-primary">
                        {rec.badgeLabel}
                      </span>
                      <span className="text-[10px] font-data-mono font-bold text-secondary">
                        {rec.package.total_questions} Soal
                      </span>
                    </div>
                    <h4 className="font-bold text-xs text-on-surface line-clamp-1 mb-1">
                      {rec.package.title}
                    </h4>
                    <p className="text-[11px] text-secondary line-clamp-2 leading-relaxed">
                      {rec.rationale}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Discovery Filter Bar */}
          <div className="card-academic p-3 bg-surface-container-lowest flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1">
              {(['ALL', 'SKD', 'SKB', 'DRILL'] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setFilterCategory(cat)}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                    filterCategory === cat
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-low text-secondary hover:bg-surface-container border border-surface-border'
                  }`}
                >
                  {cat === 'ALL' ? 'Semua Paket' : cat === 'SKB' ? 'SKB Multi-Formasi' : cat}
                </button>
              ))}
            </div>

            <div className="relative flex-1 min-w-[200px] max-w-md">
              <span className="material-symbols-outlined absolute left-2.5 top-1.5 text-secondary text-[16px]">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama paket simulasi..."
                className="w-full pl-8 pr-3 py-1.5 border border-surface-border rounded-md text-xs bg-surface-container-lowest text-on-surface focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {filteredPackages.map((pkg) => {
              const isSelected = pkg.id === selectedPkgId;
              const pkgCompleted = results.some((r) => r.package_id === pkg.id);

              return (
                <div
                  key={pkg.id}
                  onClick={() => setSelectedPkgId(pkg.id)}
                  className={`card-academic p-4 bg-surface-container-lowest cursor-pointer transition-colors relative ${
                    isSelected
                      ? 'border-primary ring-1 ring-primary/40'
                      : 'hover:border-slate-400'
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className="font-label-caps text-[10px] font-bold px-1.5 py-0.2 bg-surface-container border border-surface-border rounded uppercase text-secondary">
                      {pkg.category}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {pkgCompleted && (
                        <span className="text-[10px] font-bold text-status-success bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded flex items-center gap-0.5">
                          <span className="material-symbols-outlined text-[12px]">check</span>
                          <span>Dikerjakan</span>
                        </span>
                      )}
                      <span className="font-data-mono text-xs font-bold text-on-surface">
                        {pkg.questions?.length || pkg.total_questions || 0} Soal
                      </span>
                    </div>
                  </div>

                  <h4 className="font-headline-sm text-sm font-bold text-on-surface mb-1 line-clamp-1">
                    {pkg.title}
                  </h4>
                  <p className="text-xs text-secondary line-clamp-2 mb-3">
                    {pkg.description || 'Paket latihan soal dan simulasi CAT BKN.'}
                  </p>

                  <div className="flex justify-between items-center pt-2 border-t border-surface-border text-xs">
                    <span className="text-[11px] text-secondary font-data-mono">
                      Waktu: {pkg.time_limit_minutes}m
                    </span>

                    <div className="flex items-center gap-1.5">
                      {userRole === 'ADMIN' && (
                        <>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingPkg(pkg);
                            }}
                            className="p-1 text-secondary hover:text-primary rounded hover:bg-surface-container cursor-pointer"
                            title="Edit Paket"
                          >
                            <span className="material-symbols-outlined text-[16px]">edit</span>
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setPkgToDelete(pkg);
                            }}
                            className="p-1 text-secondary hover:text-status-danger rounded hover:bg-surface-container cursor-pointer"
                            title="Hapus Paket"
                          >
                            <span className="material-symbols-outlined text-[16px]">delete</span>
                          </button>
                        </>
                      )}

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setActivePackage(pkg);
                          navigate('/simulasi-cat');
                        }}
                        className="px-3 py-1 bg-primary text-on-primary text-xs font-bold rounded-lg hover:bg-surface-tint cursor-pointer shadow-sm"
                      >
                        Mulai Ujian
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Selected Package Details & Questions List */}
          {currentPkg && (
            <div className="card-util p-5 bg-surface-container-lowest rounded-2xl border border-surface-border space-y-4 shadow-sm">
              {/* Package Header Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-surface-border pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-headline-md text-lg font-bold text-on-surface">
                      {currentPkg.title}
                    </h3>
                    <span className="font-label-caps text-[10px] font-bold px-2 py-0.5 bg-surface-container-low border border-surface-border rounded text-secondary uppercase">
                      {currentPkg.category}
                    </span>
                  </div>
                  <p className="text-xs text-secondary mt-0.5">
                    Total {questions.length} butir soal · Durasi: {currentPkg.time_limit_minutes} menit
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setShowQualityReportModal(true)}
                    className="px-3 py-1.5 border border-surface-border bg-surface-container-low text-xs font-bold rounded-lg hover:bg-surface-container flex items-center gap-1.5 text-on-surface cursor-pointer"
                    title="Audit Kualitas & Duplikasi Soal"
                  >
                    <span className="material-symbols-outlined text-[16px] text-amber-500">fact_check</span>
                    <span>Audit QA ({qualityReport.errorCount} Err, {qualityReport.warningCount} Warn)</span>
                  </button>

                  {userRole === 'ADMIN' && (
                    <>
                      <button
                        onClick={() => setEditingPkg(currentPkg)}
                        className="px-3 py-1.5 border border-surface-border bg-surface-container-low text-xs font-bold rounded-lg hover:bg-surface-container flex items-center gap-1 text-on-surface cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]">edit</span>
                        <span>Edit Paket</span>
                      </button>
                      <button
                        onClick={() => setIsAddingQuestion(true)}
                        className="px-3 py-1.5 bg-primary text-on-primary text-xs font-bold rounded-lg hover:bg-surface-tint flex items-center gap-1 shadow-sm cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]">add</span>
                        <span>Tambah Soal</span>
                      </button>
                    </>
                  )}

                  <button
                    onClick={() => {
                      setActivePackage(currentPkg);
                      navigate('/simulasi-cat');
                    }}
                    className="px-4 py-1.5 bg-primary text-on-primary font-bold text-xs rounded-lg hover:bg-surface-tint flex items-center gap-1 shadow-sm cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">play_arrow</span>
                    <span>Kerjakan Paket Ini</span>
                  </button>
                </div>
              </div>

          {/* Gating Notice for Peserta */}
          {!canViewDiscussion && (
            <div className="p-3.5 bg-yellow-50 border border-yellow-200 rounded flex items-start gap-2.5 text-xs text-yellow-900 animate-in fade-in-50">
              <span className="material-symbols-outlined text-yellow-700 text-[20px] shrink-0 mt-0.5">
                lock
              </span>
              <div>
                <p className="font-bold">Kunci Jawaban & Pembahasan Disembunyikan</p>
                <p className="mt-0.5 text-yellow-800 leading-relaxed">
                  Untuk menjaga integritas belajar mandiri, kunci dan pembahasan soal disembunyikan bagi Peserta hingga Anda menyelesaikan simulasi paket ini minimal <b>1 kali</b>.
                  (Atau beralih ke <b>Mode Admin</b> di sudut kanan atas).
                </p>
              </div>
            </div>
          )}

          {canViewDiscussion && userRole === 'PESERTA' && (
            <div className="p-3 bg-green-50 border border-green-200 rounded flex items-center gap-2 text-xs text-status-success">
              <span className="material-symbols-outlined text-[18px]">verified</span>
              <span><b>Pembahasan Terbuka:</b> Anda telah menyelesaikan simulasi paket ini sebelumnya.</span>
            </div>
          )}

          {/* Question List */}
          <div className="space-y-3">
            {questions.map((q, idx) => (
              <div
                key={q.id}
                className="p-4 bg-surface-container-low border border-surface-border rounded text-sm space-y-2.5 transition-all"
              >
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-on-surface">
                      No. {q.question_number || idx + 1}
                    </span>
                    <span className="font-label-caps text-[10px] font-bold px-1.5 py-0.5 bg-surface-container-lowest border border-surface-border rounded text-secondary">
                      {q.category} · {q.subtopic || 'Umum'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {canViewDiscussion ? (
                      <span className="font-data-mono font-bold text-status-success text-xs bg-green-50 border border-green-200 px-2 py-0.5 rounded">
                        Kunci: Opsi {q.correct_answer}
                      </span>
                    ) : (
                      <span className="font-data-mono text-secondary text-xs bg-surface-container-lowest border border-surface-border px-2 py-0.5 rounded flex items-center gap-1">
                        <span className="material-symbols-outlined text-[14px]">lock</span>
                        <span>Terkunci</span>
                      </span>
                    )}

                    {userRole === 'ADMIN' && (
                      <div className="flex items-center gap-1 border-l border-surface-border pl-2 ml-1">
                        <button
                          onClick={() => setEditingQuestion(q)}
                          className="p-1 text-secondary hover:text-primary rounded hover:bg-surface-container"
                          title="Edit Butir Soal"
                        >
                          <span className="material-symbols-outlined text-[16px]">edit</span>
                        </button>
                        <button
                          onClick={() => setQuestionToDelete(q)}
                          className="p-1 text-secondary hover:text-status-danger rounded hover:bg-surface-container"
                          title="Hapus Butir Soal"
                        >
                          <span className="material-symbols-outlined text-[16px]">delete</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Question Text */}
                <p className="text-on-surface whitespace-pre-line leading-relaxed">{q.text}</p>
                
                {q.image_url && (
                  <div className="py-2">
                    <img src={q.image_url} alt="Gambar Soal" className="max-h-48 rounded border border-surface-border" />
                  </div>
                )}

                {/* Options List */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-xs text-secondary pt-2 border-t border-surface-border">
                  {q.options.map((opt) => {
                    const isCorrect = canViewDiscussion && opt.key === q.correct_answer;
                    return (
                      <div
                        key={opt.key}
                        className={`p-2 rounded border ${
                          isCorrect
                            ? 'bg-green-50/70 border-green-200 text-status-success font-medium'
                            : 'bg-surface-container-lowest border-surface-border text-on-surface'
                        }`}
                      >
                        <b>{opt.key}.</b> {opt.text} {canViewDiscussion && opt.score !== undefined ? `(Skor: ${opt.score})` : ''}
                      </div>
                    );
                  })}
                </div>

                {/* Discussion Text (Only if unlocked) */}
                {canViewDiscussion && q.discussion_text && (
                  <div className="p-3 bg-white rounded border border-surface-border text-xs text-on-surface space-y-1 mt-2">
                    <b className="text-secondary font-label-caps text-[10px] block mb-0.5">PEMBAHASAN:</b>
                    <div className="leading-relaxed">
                      <MarkdownRenderer content={q.discussion_text} />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      </>
      )}

      {/* ============================================================= */}
      {/* MODAL: EDIT PAKET SOAL */}
      {/* ============================================================= */}
      {editingPkg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="bg-surface-container-lowest border border-surface-border rounded-DEFAULT max-w-lg w-full p-6 shadow-2xl space-y-4 my-8 animate-in zoom-in-95">
            <div className="flex justify-between items-center border-b border-surface-border pb-3">
              <h3 className="font-headline-md text-base font-bold text-on-surface">
                Edit Informasi Paket Soal
              </h3>
              <button onClick={() => setEditingPkg(null)} className="text-secondary hover:text-on-surface">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleSavePackage} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-on-surface mb-1">Judul Paket</label>
                <input
                  type="text"
                  value={editingPkg.title}
                  onChange={(e) => setEditingPkg({ ...editingPkg, title: e.target.value })}
                  className="w-full px-3 py-2 border border-surface-border rounded bg-surface-bright text-on-surface"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-on-surface mb-1">Kategori Ujian</label>
                  <select
                    value={editingPkg.category}
                    onChange={(e) => setEditingPkg({ ...editingPkg, category: e.target.value as ExamCategory })}
                    className="w-full px-3 py-2 border border-surface-border rounded bg-surface-bright text-on-surface"
                  >
                    <option value="SKD">SKD (Standar CAT BKN)</option>
                    <option value="SKB">SKB Multi-Formasi (Statistisi BPS / Umum)</option>
                    <option value="DRILL">Drill Sub-bab</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-on-surface mb-1">Durasi Waktu (Menit)</label>
                  <input
                    type="number"
                    value={editingPkg.time_limit_minutes}
                    onChange={(e) => setEditingPkg({ ...editingPkg, time_limit_minutes: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-surface-border rounded bg-surface-bright text-on-surface"
                    min={1}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-on-surface mb-1">Deskripsi</label>
                <textarea
                  value={editingPkg.description || ''}
                  onChange={(e) => setEditingPkg({ ...editingPkg, description: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border border-surface-border rounded bg-surface-bright text-on-surface"
                />
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 border-t border-surface-border">
                <div>
                  <label className="block text-[10px] font-bold text-secondary mb-1">PG TWK</label>
                  <input
                    type="number"
                    value={editingPkg.passing_grade_twk}
                    onChange={(e) => setEditingPkg({ ...editingPkg, passing_grade_twk: Number(e.target.value) })}
                    className="w-full px-2 py-1.5 border border-surface-border rounded bg-surface-bright"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-secondary mb-1">PG TIU</label>
                  <input
                    type="number"
                    value={editingPkg.passing_grade_tiu}
                    onChange={(e) => setEditingPkg({ ...editingPkg, passing_grade_tiu: Number(e.target.value) })}
                    className="w-full px-2 py-1.5 border border-surface-border rounded bg-surface-bright"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-secondary mb-1">PG TKP</label>
                  <input
                    type="number"
                    value={editingPkg.passing_grade_tkp}
                    onChange={(e) => setEditingPkg({ ...editingPkg, passing_grade_tkp: Number(e.target.value) })}
                    className="w-full px-2 py-1.5 border border-surface-border rounded bg-surface-bright"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-surface-border">
                <button
                  type="button"
                  onClick={() => setEditingPkg(null)}
                  className="px-4 py-2 border border-surface-border rounded font-bold hover:bg-surface-container"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary text-on-primary font-bold rounded hover:bg-surface-tint"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* MODAL: HAPUS PAKET CONFIRMATION */}
      {/* ============================================================= */}
      {pkgToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-surface-container-lowest border border-surface-border rounded-DEFAULT max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-status-danger">
              <span className="material-symbols-outlined text-3xl">warning</span>
              <h3 className="font-headline-md text-base font-bold text-on-surface">
                Hapus Paket Soal?
              </h3>
            </div>
            <p className="text-xs text-secondary leading-relaxed">
              Anda yakin ingin menghapus paket <b>{pkgToDelete.title}</b> beserta seluruh butir soal di dalamnya? Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-surface-border">
              <button
                onClick={() => setPkgToDelete(null)}
                className="px-4 py-2 border border-surface-border rounded text-xs font-bold hover:bg-surface-container"
              >
                Batal
              </button>
              <button
                onClick={handleConfirmDeletePackage}
                className="px-4 py-2 bg-status-danger text-white rounded text-xs font-bold hover:bg-red-800"
              >
                Ya, Hapus Paket
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* MODAL: EDIT BUTIR SOAL */}
      {/* ============================================================= */}
      {editingQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="bg-surface-container-lowest border border-surface-border rounded-DEFAULT max-w-xl w-full p-6 shadow-2xl space-y-4 my-8 animate-in zoom-in-95">
            <div className="flex justify-between items-center border-b border-surface-border pb-3">
              <h3 className="font-headline-md text-base font-bold text-on-surface">
                Edit Butir Soal No. {editingQuestion.question_number}
              </h3>
              <button onClick={() => setEditingQuestion(null)} className="text-secondary hover:text-on-surface">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveQuestion} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-on-surface mb-1">Kategori</label>
                  <select
                    value={editingQuestion.category}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, category: e.target.value as QuestionCategory })}
                    className="w-full px-3 py-2 border border-surface-border rounded bg-surface-bright text-on-surface"
                  >
                    <option value="TWK">TWK</option>
                    <option value="TIU">TIU</option>
                    <option value="TKP">TKP</option>
                    <option value="SKB">SKB</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-on-surface mb-1">Subtopik / Bab</label>
                  <input
                    type="text"
                    value={editingQuestion.subtopic || ''}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, subtopic: e.target.value })}
                    className="w-full px-3 py-2 border border-surface-border rounded bg-surface-bright text-on-surface"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-on-surface mb-1">Teks Soal</label>
                <textarea
                  value={editingQuestion.text}
                  onChange={(e) => setEditingQuestion({ ...editingQuestion, text: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-surface-border rounded bg-surface-bright text-on-surface"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-on-surface mb-1">URL Gambar (Opsional)</label>
                <input
                  type="text"
                  value={editingQuestion.image_url || ''}
                  onChange={(e) => setEditingQuestion({ ...editingQuestion, image_url: e.target.value })}
                  className="w-full px-3 py-2 border border-surface-border rounded bg-surface-bright text-on-surface font-data-mono"
                  placeholder="https://..."
                />
              </div>

              {/* Options */}
              <div className="space-y-2">
                <label className="block font-bold text-on-surface">Pilihan Opsi Jawaban</label>
                {editingQuestion.options.map((opt, idx) => (
                  <div key={opt.key} className="flex items-center gap-2">
                    <span className="font-bold font-data-mono w-6 text-center">{opt.key}.</span>
                    <input
                      type="text"
                      value={opt.text}
                      onChange={(e) => {
                        const newOpts = [...editingQuestion.options];
                        newOpts[idx] = { ...opt, text: e.target.value };
                        setEditingQuestion({ ...editingQuestion, options: newOpts });
                      }}
                      className="flex-1 px-3 py-1.5 border border-surface-border rounded bg-surface-bright text-xs"
                      required
                    />
                    {editingQuestion.category === 'TKP' && (
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={opt.score || 1}
                        onChange={(e) => {
                          const newOpts = [...editingQuestion.options];
                          newOpts[idx] = { ...opt, score: Number(e.target.value) };
                          setEditingQuestion({ ...editingQuestion, options: newOpts });
                        }}
                        className="w-14 px-2 py-1.5 border border-surface-border rounded bg-surface-bright text-xs text-center font-data-mono"
                        title="Skor TKP (1-5)"
                      />
                    )}
                  </div>
                ))}
              </div>

              <div>
                <label className="block font-bold text-on-surface mb-1">Kunci Jawaban Benar</label>
                <select
                  value={editingQuestion.correct_answer}
                  onChange={(e) => setEditingQuestion({ ...editingQuestion, correct_answer: e.target.value })}
                  className="w-full px-3 py-2 border border-surface-border rounded bg-surface-bright text-on-surface font-bold text-status-success font-data-mono"
                >
                  {editingQuestion.options.map((o) => (
                    <option key={o.key} value={o.key}>
                      Opsi {o.key}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-on-surface mb-1">Teks Pembahasan</label>
                <textarea
                  value={editingQuestion.discussion_text || ''}
                  onChange={(e) => setEditingQuestion({ ...editingQuestion, discussion_text: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-surface-border rounded bg-surface-bright text-on-surface"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-surface-border">
                <button
                  type="button"
                  onClick={() => setEditingQuestion(null)}
                  className="px-4 py-2 border border-surface-border rounded font-bold hover:bg-surface-container"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary text-on-primary font-bold rounded hover:bg-surface-tint"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* MODAL: TAMBAH BUTIR SOAL BARU */}
      {/* ============================================================= */}
      {isAddingQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="bg-surface-container-lowest border border-surface-border rounded-DEFAULT max-w-xl w-full p-6 shadow-2xl space-y-4 my-8 animate-in zoom-in-95">
            <div className="flex justify-between items-center border-b border-surface-border pb-3">
              <h3 className="font-headline-md text-base font-bold text-on-surface">
                Tambah Soal Baru ke Paket
              </h3>
              <button onClick={() => setIsAddingQuestion(false)} className="text-secondary hover:text-on-surface">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleCreateQuestionSubmit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-on-surface mb-1">Kategori</label>
                  <select
                    value={newQCategory}
                    onChange={(e) => setNewQCategory(e.target.value as QuestionCategory)}
                    className="w-full px-3 py-2 border border-surface-border rounded bg-surface-bright text-on-surface"
                  >
                    <option value="TWK">TWK</option>
                    <option value="TIU">TIU</option>
                    <option value="TKP">TKP</option>
                    <option value="SKB">SKB</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-on-surface mb-1">Subtopik / Bab</label>
                  <input
                    type="text"
                    value={newQSubtopic}
                    onChange={(e) => setNewQSubtopic(e.target.value)}
                    placeholder="misal: Deret Bilangan / Integritas"
                    className="w-full px-3 py-2 border border-surface-border rounded bg-surface-bright text-on-surface"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-on-surface mb-1">Teks Soal</label>
                <textarea
                  value={newQText}
                  onChange={(e) => setNewQText(e.target.value)}
                  placeholder="Ketik butir pertanyaan di sini..."
                  rows={3}
                  className="w-full px-3 py-2 border border-surface-border rounded bg-surface-bright text-on-surface"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-on-surface mb-1">URL Gambar (Opsional)</label>
                <input
                  type="text"
                  value={newQImageUrl}
                  onChange={(e) => setNewQImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 border border-surface-border rounded bg-surface-bright text-on-surface font-data-mono"
                />
              </div>

              {/* Options */}
              <div className="space-y-2">
                <label className="block font-bold text-on-surface">Pilihan Jawaban (A-E)</label>
                {newQOptions.map((opt, idx) => (
                  <div key={opt.key} className="flex items-center gap-2">
                    <span className="font-bold font-data-mono w-6 text-center">{opt.key}.</span>
                    <input
                      type="text"
                      value={opt.text}
                      placeholder={`Pilihan jawaban ${opt.key}`}
                      onChange={(e) => {
                        const newOpts = [...newQOptions];
                        newOpts[idx] = { ...opt, text: e.target.value };
                        setNewQOptions(newOpts);
                      }}
                      className="flex-1 px-3 py-1.5 border border-surface-border rounded bg-surface-bright text-xs"
                      required
                    />
                    {newQCategory === 'TKP' && (
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={opt.score || 1}
                        onChange={(e) => {
                          const newOpts = [...newQOptions];
                          newOpts[idx] = { ...opt, score: Number(e.target.value) };
                          setNewQOptions(newOpts);
                        }}
                        className="w-14 px-2 py-1.5 border border-surface-border rounded bg-surface-bright text-xs text-center font-data-mono"
                        title="Skor TKP (1-5)"
                      />
                    )}
                  </div>
                ))}
              </div>

              <div>
                <label className="block font-bold text-on-surface mb-1">Kunci Jawaban Benar</label>
                <select
                  value={newQCorrectAnswer}
                  onChange={(e) => setNewQCorrectAnswer(e.target.value)}
                  className="w-full px-3 py-2 border border-surface-border rounded bg-surface-bright text-on-surface font-bold text-status-success font-data-mono"
                >
                  {newQOptions.map((o) => (
                    <option key={o.key} value={o.key}>
                      Opsi {o.key}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-on-surface mb-1">Teks Pembahasan</label>
                <textarea
                  value={newQDiscussion}
                  onChange={(e) => setNewQDiscussion(e.target.value)}
                  placeholder="Ketik ringkasan pembahasan soal..."
                  rows={3}
                  className="w-full px-3 py-2 border border-surface-border rounded bg-surface-bright text-on-surface"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-surface-border">
                <button
                  type="button"
                  onClick={() => setIsAddingQuestion(false)}
                  className="px-4 py-2 border border-surface-border rounded font-bold hover:bg-surface-container"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary text-on-primary font-bold rounded hover:bg-surface-tint"
                >
                  Tambah Butir Soal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* MODAL: HAPUS BUTIR SOAL CONFIRMATION */}
      {/* ============================================================= */}
      {questionToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-surface-container-lowest border border-surface-border rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-status-danger">
              <span className="material-symbols-outlined text-3xl">warning</span>
              <h3 className="font-headline-md text-base font-bold text-on-surface">
                Hapus Soal No. {questionToDelete.question_number}?
              </h3>
            </div>
            <p className="text-xs text-secondary leading-relaxed">
              Anda yakin ingin menghapus butir soal ini dari paket? Tindakan ini akan menghapus soal dari database.
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-surface-border">
              <button
                onClick={() => setQuestionToDelete(null)}
                className="px-4 py-2 border border-surface-border rounded-xl text-xs font-bold hover:bg-surface-container cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleConfirmDeleteQuestion}
                className="px-4 py-2 bg-status-danger text-white rounded-xl text-xs font-bold hover:bg-red-800 cursor-pointer"
              >
                Ya, Hapus Soal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* MODAL: QUESTION QUALITY & DUPLICATE AUDIT REPORT */}
      {/* ============================================================= */}
      {showQualityReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 overflow-y-auto">
          <div className="bg-surface-container-lowest border border-surface-border rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150 my-8">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-amber-500 text-2xl">fact_check</span>
                <div>
                  <h3 className="font-headline-md text-lg font-bold text-on-surface">
                    Laporan Audit Kualitas Soal (QA)
                  </h3>
                  <p className="text-xs text-secondary">
                    {currentPkg.title} ({questions.length} Butir Soal)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowQualityReportModal(false)}
                className="p-1.5 text-secondary hover:text-on-surface rounded-lg hover:bg-surface-container cursor-pointer"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>

            {/* Quality Summary Metric Badges */}
            <div className="grid grid-cols-3 gap-3">
              <div className={`p-3.5 rounded-xl border text-center ${
                qualityReport.errorCount === 0
                  ? 'bg-green-50 border-green-200 text-status-success'
                  : 'bg-red-50 border-red-200 text-status-danger'
              }`}>
                <span className="text-[10px] font-bold uppercase tracking-wider block font-label-caps">Fatal Errors</span>
                <span className="font-data-mono text-2xl font-bold">{qualityReport.errorCount}</span>
                <span className="text-[10px] block opacity-80">{qualityReport.errorCount === 0 ? 'Semua Valid' : 'Wajib Diperbaiki'}</span>
              </div>

              <div className={`p-3.5 rounded-xl border text-center ${
                qualityReport.warningCount === 0
                  ? 'bg-surface-container-low border-surface-border text-secondary'
                  : 'bg-amber-50 border-amber-200 text-amber-700'
              }`}>
                <span className="text-[10px] font-bold uppercase tracking-wider block font-label-caps">Peringatan</span>
                <span className="font-data-mono text-2xl font-bold">{qualityReport.warningCount}</span>
                <span className="text-[10px] block opacity-80">Pembahasan / Format</span>
              </div>

              <div className={`p-3.5 rounded-xl border text-center ${
                qualityReport.duplicatePairs.length === 0
                  ? 'bg-surface-container-low border-surface-border text-secondary'
                  : 'bg-purple-50 border-purple-200 text-purple-700'
              }`}>
                <span className="text-[10px] font-bold uppercase tracking-wider block font-label-caps">Potensi Duplikat</span>
                <span className="font-data-mono text-2xl font-bold">{qualityReport.duplicatePairs.length}</span>
                <span className="text-[10px] block opacity-80">&gt;85% Kemiripan</span>
              </div>
            </div>

            {/* Issues List */}
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              <h4 className="font-headline-sm text-xs font-bold text-on-surface uppercase tracking-wider font-label-caps">
                Daftar Temuan ({qualityReport.issues.length} catatan)
              </h4>

              {qualityReport.issues.length === 0 ? (
                <div className="p-4 bg-green-50/60 border border-green-200 rounded-xl text-xs text-status-success flex items-center gap-2">
                  <span className="material-symbols-outlined text-base">check_circle</span>
                  <span>Luar biasa! Seluruh {questions.length} butir soal memenuhi standar format BKN dan tidak ditemukan cacat struktur.</span>
                </div>
              ) : (
                qualityReport.issues.map((issue, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                      issue.type === 'ERROR'
                        ? 'bg-red-50/50 border-red-200 text-status-danger'
                        : issue.code === 'POTENTIAL_DUPLICATE'
                        ? 'bg-purple-50/50 border-purple-200 text-purple-800'
                        : 'bg-amber-50/50 border-amber-200 text-amber-800'
                    }`}
                  >
                    <span className="material-symbols-outlined text-base shrink-0 mt-0.5">
                      {issue.type === 'ERROR' ? 'error' : issue.code === 'POTENTIAL_DUPLICATE' ? 'content_copy' : 'warning'}
                    </span>
                    <div className="flex-1 leading-relaxed">
                      <span className="font-bold font-data-mono mr-1.5">[{issue.code}]</span>
                      <span>{issue.message}</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-surface-border">
              <button
                onClick={() => setShowQualityReportModal(false)}
                className="px-5 py-2 bg-primary text-on-primary text-xs font-bold rounded-xl hover:bg-surface-tint cursor-pointer"
              >
                Tutup Laporan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
