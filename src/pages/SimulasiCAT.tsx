import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { Question, ExamResult, QuestionPackage, QuestionReportReason } from '../types';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { PostExamDebrief } from '../components/PostExamDebrief';
import { KartuPesertaCard } from '../components/tryout/KartuPesertaCard';
import { generateRandomTryoutPackage } from '../lib/localQuestionBank';
import { getSelectedFormationId } from '../lib/formations';
import { submitQuestionReport } from '../lib/backend';

export const SimulasiCAT: React.FC = () => {
  const { packages, results, activePackage, setActivePackage, submitExam } = useApp();
  const { user } = useAuth();
  const navigate = useNavigate();

  // Ensure there is always a runnable package (fallback to local random SKD bank)
  const [fallbackPkg, setFallbackPkg] = useState<QuestionPackage>(() => generateRandomTryoutPackage('SKD'));

  const currentPkg = useMemo(() => {
    if (activePackage && activePackage.questions && activePackage.questions.length > 0) {
      return activePackage;
    }
    const foundWithQ = packages.find((p) => p.questions && p.questions.length > 0);
    return foundWithQ || fallbackPkg;
  }, [activePackage, packages, fallbackPkg]);

  const questions: Question[] = useMemo(() => {
    return currentPkg?.questions && currentPkg.questions.length > 0 ? currentPkg.questions : [];
  }, [currentPkg]);

  const [isStarted, setIsStarted] = useState(false);
  const [rulesAgreed, setRulesAgreed] = useState(false);
  const [shuffleOptions, setShuffleOptions] = useState(true);
  const [sessionQuestions, setSessionQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [uncertainAnswers, setUncertainAnswers] = useState<Record<string, boolean>>({});
  const [bookmarkedQuestions, setBookmarkedQuestions] = useState<Record<string, boolean>>({});
  const [paletteFilter, setPaletteFilter] = useState<'ALL' | 'UNANSWERED' | 'UNCERTAIN' | 'BOOKMARKED'>('ALL');
  const [timeLeft, setTimeLeft] = useState<number>((currentPkg?.time_limit_minutes || 100) * 60);
  const [isFinished, setIsFinished] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState<QuestionReportReason>('KUNCI_SALAH');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSentToast, setReportSentToast] = useState(false);
  const [showMobileNavigator, setShowMobileNavigator] = useState(false);
  const [examResult, setExamResult] = useState<ExamResult | null>(null);

  const handleSubmitQuestionReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentQuestion) return;
    await submitQuestionReport({
      question_id: currentQuestion.id,
      package_id: currentPkg?.id || null,
      question_preview: currentQuestion.text,
      reason: reportReason,
      details: reportDetails,
      reporter: user,
    });
    setShowReportModal(false);
    setReportDetails('');
    setReportSentToast(true);
    setTimeout(() => setReportSentToast(false), 3000);
  };

  const activeQuestionsList = sessionQuestions.length > 0 ? sessionQuestions : questions;

  // Reset exam state whenever package changes
  useEffect(() => {
    if (currentPkg) {
      setIsStarted(false);
      setRulesAgreed(false);
      setSessionQuestions([]);
      setCurrentIndex(0);
      setUserAnswers({});
      setUncertainAnswers({});
      setBookmarkedQuestions({});
      setPaletteFilter('ALL');
      setIsFinished(false);
      setIsSubmitting(false);
      setExamResult(null);
      setTimeLeft((currentPkg.time_limit_minutes || 100) * 60);
    }
  }, [currentPkg?.id]);

  // Accidental closure protection during active exam
  useEffect(() => {
    if (!isStarted || isFinished) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isStarted, isFinished]);

  const currentQuestion: Question | undefined = activeQuestionsList[currentIndex];

  const handleLoadQuickMode = (mode: 'SKD' | 'SKB') => {
    const pkg = generateRandomTryoutPackage(
      mode,
      mode === 'SKB' ? { formationId: getSelectedFormationId() } : undefined
    );
    setFallbackPkg(pkg);
    setActivePackage(pkg);
  };

  const handleStartExamSession = () => {
    if (!rulesAgreed) return;

    if (shuffleOptions) {
      const letters = ['A', 'B', 'C', 'D', 'E'];
      const randomized = questions.map((q) => {
        const originalCorrectOpt = q.options.find((o) => o.key === q.correct_answer) || q.options[0];
        const shuffled = [...q.options].sort(() => Math.random() - 0.5);

        let newCorrectKey = 'A';
        const finalOptions = shuffled.map((opt, idx) => {
          const newKey = letters[idx] || String.fromCharCode(65 + idx);
          if (opt.key === originalCorrectOpt?.key || (q.category === 'TKP' && opt.score === 5)) {
            newCorrectKey = newKey;
          }
          return {
            ...opt,
            key: newKey,
          };
        });

        return {
          ...q,
          options: finalOptions,
          correct_answer: newCorrectKey,
        };
      });
      setSessionQuestions(randomized);
    } else {
      setSessionQuestions(questions);
    }

    setIsStarted(true);
  };

  const handleFinishExam = useCallback(async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setShowConfirmModal(false);
    setShowMobileNavigator(false);
    setIsFinished(true);
    const timeSpent = (currentPkg?.time_limit_minutes || 100) * 60 - timeLeft;
    const pkgToSubmit = {
      ...currentPkg,
      questions: activeQuestionsList,
    };
    try {
      const result = await submitExam(pkgToSubmit, userAnswers, uncertainAnswers, timeSpent);
      setExamResult(result);
    } finally {
      setIsSubmitting(false);
    }
  }, [currentPkg, activeQuestionsList, submitExam, userAnswers, uncertainAnswers, timeLeft, isSubmitting]);

  // Timer countdown
  useEffect(() => {
    if (!isStarted || isFinished || timeLeft <= 0) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleFinishExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isStarted, isFinished, timeLeft, handleFinishExam]);

  const formatTimer = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return hrs.toString().padStart(2, '0') + ':' + mins.toString().padStart(2, '0') + ':' + secs.toString().padStart(2, '0');
  };

  const handleSelectOption = (key: string) => {
    if (!currentQuestion) return;
    setUserAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: key,
    }));
  };

  const toggleUncertain = () => {
    if (!currentQuestion) return;
    setUncertainAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: !prev[currentQuestion.id],
    }));
  };

  const toggleBookmark = () => {
    if (!currentQuestion) return;
    setBookmarkedQuestions((prev) => ({
      ...prev,
      [currentQuestion.id]: !prev[currentQuestion.id],
    }));
  };

  // Keyboard navigation shortcuts
  useEffect(() => {
    if (!isStarted || isFinished || showConfirmModal) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (['input', 'textarea', 'select'].includes(tag)) return;

      const key = e.key.toUpperCase();
      if (['A', 'B', 'C', 'D', 'E'].includes(key) && currentQuestion) {
        const optionExists = currentQuestion.options.some((o) => o.key.toUpperCase() === key);
        if (optionExists) {
          e.preventDefault();
          handleSelectOption(key);
        }
      }
      if (['1', '2', '3', '4', '5'].includes(key) && currentQuestion) {
        const idx = parseInt(key, 10) - 1;
        if (currentQuestion.options[idx]) {
          e.preventDefault();
          handleSelectOption(currentQuestion.options[idx].key);
        }
      }
      if (e.key === 'ArrowRight' || key === 'N') {
        e.preventDefault();
        if (currentIndex < activeQuestionsList.length - 1) {
          setCurrentIndex((prev) => prev + 1);
        }
      }
      if (e.key === 'ArrowLeft' || key === 'P') {
        e.preventDefault();
        if (currentIndex > 0) {
          setCurrentIndex((prev) => prev - 1);
        }
      }
      if (key === 'R') {
        e.preventDefault();
        toggleUncertain();
      }
      if (key === 'S' || key === 'B') {
        e.preventDefault();
        toggleBookmark();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isStarted, isFinished, showConfirmModal, currentQuestion, currentIndex, activeQuestionsList.length]);

  const subtestBreakdown = useMemo(() => {
    let twk = 0;
    let tiu = 0;
    let tkp = 0;
    let skb = 0;
    for (const q of questions) {
      if (q.category === 'TWK') twk++;
      else if (q.category === 'TIU') tiu++;
      else if (q.category === 'TKP') tkp++;
      else skb++;
    }
    return { twk, tiu, tkp, skb };
  }, [questions]);

  if (!currentQuestion || questions.length === 0) {
    return (
      <div className="max-w-xl mx-auto my-12 px-4">
        <div className="card-academic p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-surface-container text-sky-brand flex items-center justify-center mx-auto">
            <span className="material-symbols-outlined text-3xl">quiz</span>
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-on-surface">
              Belum Ada Soal pada Paket Terpilih
            </h3>
            <p className="text-xs text-secondary max-w-md mx-auto">
              Muat paket Try Out Acak dari Bank Soal Lokal atau pilih paket lain di Bank Soal.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <button onClick={() => handleLoadQuickMode('SKD')} className="btn-primary text-xs">
              Generate Try Out Acak SKD
            </button>
            <button onClick={() => navigate('/bank-soal')} className="btn-secondary text-xs">
              Pilih Paket Soal
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Pre-exam briefing lobby (rekrutmencpns.id Sky-Blue aesthetic)
  if (!isStarted) {
    return (
      <div className="hero-sky-bg min-h-[calc(100vh-74px)] py-8 sm:py-12">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 space-y-8">
          {/* Quick Mode Switcher */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-lowest border border-surface-border text-sky-brand text-xs font-semibold shadow-subtle">
                <span className="material-symbols-outlined text-[15px]">verified</span>
                <span>Simulasi CAT Standar BKN</span>
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface mt-2">
                {currentPkg.title}
              </h1>
              <p className="text-sm text-secondary mt-1 max-w-2xl">
                {currentPkg.description || 'Simulasi Ujian CAT CPNS dengan sistem penilaian, timer mundur otomatis, dan evaluasi passing grade BKN.'}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleLoadQuickMode('SKD')}
                className="btn-secondary text-xs py-2 px-3.5"
              >
                <span className="material-symbols-outlined text-[16px] text-sky-brand">shuffle</span>
                <span>Acak SKD Baru</span>
              </button>
              <button
                type="button"
                onClick={() => handleLoadQuickMode('SKB')}
                className="btn-secondary text-xs py-2 px-3.5"
              >
                <span className="material-symbols-outlined text-[16px] text-tkp">menu_book</span>
                <span>Drill SKB</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/bank-soal')}
                className="btn-secondary text-xs py-2 px-3.5"
              >
                <span>Ganti Paket</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Rules & Start Form */}
            <div className="lg:col-span-7 card-academic p-6 sm:p-7 space-y-5">
              <div className="flex items-center justify-between border-b border-surface-border pb-4">
                <h2 className="text-lg font-bold text-on-surface">Ketentuan &amp; Tata Tertib CAT</h2>
                <span className="px-3 py-1 rounded-full bg-tiu-soft text-sky-brand-dark text-xs font-bold tabular-nums">
                  {questions.length} Soal · {currentPkg.time_limit_minutes || 100} Menit
                </span>
              </div>

              <ul className="space-y-3 text-xs sm:text-[13px] text-secondary leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-[18px] text-sky-brand shrink-0 mt-0.5">timer</span>
                  <span>Ujian berjalan dengan batas waktu mundur otomatis dan langsung dikumpulkan saat timer habis.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-[18px] text-twk shrink-0 mt-0.5">check_circle</span>
                  <span>Soal <b>TWK, TIU, dan SKB</b> bernilai <b>+5</b> jika benar dan <b>0</b> jika salah atau kosong.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-[18px] text-tkp shrink-0 mt-0.5">stars</span>
                  <span>Soal <b>TKP</b> memiliki bobot bertingkat <b>1 s.d. 5 poin</b> per opsi (kosong bernilai 0).</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-[18px] text-sun shrink-0 mt-0.5">flag</span>
                  <span>Gunakan tombol <b>Ragu</b> atau <b>Tandai Sulit</b> serta shortcut keyboard untuk navigasi cepat.</span>
                </li>
              </ul>

              {/* Passing Grade Chips */}
              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="p-3 rounded-xl bg-twk-soft/70 border border-twk/20 text-center">
                  <span className="text-[11px] font-bold text-twk block">PG TWK</span>
                  <span className="text-lg font-extrabold text-on-surface tabular-nums">
                    {currentPkg.passing_grade_twk || 65}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-tiu-soft/80 border border-tiu/20 text-center">
                  <span className="text-[11px] font-bold text-tiu block">PG TIU</span>
                  <span className="text-lg font-extrabold text-on-surface tabular-nums">
                    {currentPkg.passing_grade_tiu || 80}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-tkp-soft/70 border border-tkp/20 text-center">
                  <span className="text-[11px] font-bold text-tkp block">PG TKP</span>
                  <span className="text-lg font-extrabold text-on-surface tabular-nums">
                    {currentPkg.passing_grade_tkp || 166}
                  </span>
                </div>
              </div>

              {/* Checkboxes */}
              <div className="pt-4 border-t border-surface-border space-y-3">
                <label className="flex items-center gap-2.5 text-xs sm:text-[13px] text-on-surface cursor-pointer select-none font-medium">
                  <input
                    type="checkbox"
                    checked={shuffleOptions}
                    onChange={(e) => setShuffleOptions(e.target.checked)}
                    className="text-sky-brand focus:ring-sky-brand h-4 w-4 rounded border-surface-border"
                  />
                  <span>Acak urutan pilihan jawaban (A–E) untuk melatih ketajaman analisis</span>
                </label>

                <label className="flex items-center gap-2.5 text-xs sm:text-[13px] text-on-surface cursor-pointer select-none font-semibold">
                  <input
                    type="checkbox"
                    checked={rulesAgreed}
                    onChange={(e) => setRulesAgreed(e.target.checked)}
                    className="text-sky-brand focus:ring-sky-brand h-4 w-4 rounded border-surface-border"
                  />
                  <span>Saya telah membaca dan memahami tata tertib simulasi CAT ini</span>
                </label>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  disabled={!rulesAgreed}
                  onClick={handleStartExamSession}
                  className="btn-primary w-full sm:w-auto px-7 py-3.5 text-sm shadow-btn-sky"
                >
                  <span>Mulai Ujian Sekarang</span>
                  <span className="material-symbols-outlined text-[18px]">play_arrow</span>
                </button>
              </div>
            </div>

            {/* Right: Kartu Peserta Preview */}
            <div className="lg:col-span-5">
              <KartuPesertaCard
                title={currentPkg.title.slice(0, 28)}
                totalQuestions={questions.length}
                durationMinutes={currentPkg.time_limit_minutes || 100}
                maxScore={questions.length * 5}
                twkCount={subtestBreakdown.twk}
                tiuCount={subtestBreakdown.tiu}
                tkpCount={subtestBreakdown.tkp}
                skbCount={subtestBreakdown.skb}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Active CAT Exam Screen
  const answeredCount = Object.keys(userAnswers).length;
  const uncertainCount = Object.values(uncertainAnswers).filter(Boolean).length;
  const bookmarkedCount = Object.values(bookmarkedQuestions).filter(Boolean).length;
  const unansweredCount = Math.max(0, activeQuestionsList.length - answeredCount);
  const isTimerWarning = timeLeft <= 600 && timeLeft > 0;

  const categoryChipClass =
    currentQuestion.category === 'TWK'
      ? 'bg-twk-soft text-twk border-twk/25'
      : currentQuestion.category === 'TIU'
      ? 'bg-tiu-soft text-tiu border-tiu/25'
      : currentQuestion.category === 'TKP'
      ? 'bg-tkp-soft text-tkp border-tkp/25'
      : 'bg-surface-container text-sky-brand-dark border-surface-border';

  const matchesPaletteFilter = (q: Question) => {
    if (paletteFilter === 'UNANSWERED') return !userAnswers[q.id];
    if (paletteFilter === 'UNCERTAIN') return Boolean(uncertainAnswers[q.id]);
    if (paletteFilter === 'BOOKMARKED') return Boolean(bookmarkedQuestions[q.id]);
    return true;
  };

  return (
    <div className="flex flex-col h-[calc(100vh-74px)] bg-surface overflow-hidden">
      {/* Top Exam Status Bar */}
      <div className="px-4 sm:px-6 py-2.5 bg-surface-container-lowest border-b border-surface-border flex items-center justify-between text-xs text-secondary shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="font-bold text-on-surface truncate max-w-[170px] sm:max-w-xs">
            {currentPkg.title}
          </span>
          <span className={`px-2.5 py-0.5 rounded-full border font-bold text-[10.5px] hidden sm:inline-flex ${categoryChipClass}`}>
            {currentQuestion.category} · {currentQuestion.subtopic || 'Umum'}
          </span>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 tabular-nums">
          <div
            className={`md:hidden px-2.5 py-1 rounded-lg font-bold inline-flex items-center gap-1 ${
              isTimerWarning ? 'bg-twk-soft text-status-danger animate-pulse' : 'bg-surface-container text-sky-brand-dark'
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">timer</span>
            <span>{formatTimer(timeLeft)}</span>
          </div>
          <span className="hidden sm:inline">Dijawab: <b className="text-tkp">{answeredCount}</b></span>
          <span className="hidden sm:inline">Ragu: <b className="text-sun">{uncertainCount}</b></span>
          <span className="hidden sm:inline">Sulit: <b className="text-purple-600">{bookmarkedCount}</b></span>
          <span className="hidden sm:inline">Kosong: <b className="text-secondary">{unansweredCount}</b></span>

          <button
            type="button"
            onClick={() => setShowMobileNavigator(true)}
            className="md:hidden px-3 py-1 bg-primary text-on-primary rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[15px]">grid_view</span>
            <span>No. {currentIndex + 1}</span>
          </button>
        </div>
      </div>

      {/* Main Split Exam Area */}
      <div className="flex flex-1 overflow-hidden">
        {/* LEFT: Question Card & Options */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="card-academic p-5 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-border pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#5BB4FF] to-[#1F84E0] text-white font-bold text-sm flex items-center justify-center tabular-nums shadow-tactile-sm">
                    {currentIndex + 1}
                  </span>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-on-surface leading-tight">
                      Soal No. {currentIndex + 1}{' '}
                      <span className="text-xs font-normal text-muted-text tabular-nums">
                        dari {activeQuestionsList.length}
                      </span>
                    </h2>
                    <span className="text-[11px] text-secondary">{currentQuestion.subtopic || currentQuestion.category}</span>
                  </div>
                  {bookmarkedQuestions[currentQuestion.id] && (
                    <span className="px-2.5 py-0.5 bg-purple-100 text-purple-700 text-[10.5px] font-bold rounded-full border border-purple-200 inline-flex items-center gap-1">
                      <span className="material-symbols-outlined text-[13px]">star</span>
                      <span>Sulit</span>
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className={`px-3 py-1 rounded-full border text-[11px] font-bold ${categoryChipClass}`}>
                    {currentQuestion.category === 'TWK' && 'Tes Wawasan Kebangsaan'}
                    {currentQuestion.category === 'TIU' && 'Tes Inteligensia Umum'}
                    {currentQuestion.category === 'TKP' && 'Tes Karakteristik Pribadi'}
                    {currentQuestion.category === 'SKB' && 'Seleksi Kompetensi Bidang'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowReportModal(true)}
                    className="px-2.5 py-1 rounded-full border border-surface-border text-[11px] font-semibold text-secondary hover:text-status-danger hover:border-status-danger/40 inline-flex items-center gap-1 transition-colors cursor-pointer"
                    title="Laporkan kesalahan pada butir soal ini"
                  >
                    <span className="material-symbols-outlined text-[14px]">flag</span>
                    <span>Laporkan Soal</span>
                  </button>
                </div>
              </div>

              {currentQuestion.image_url && (
                <div className="p-3 bg-surface-container-low border border-surface-border rounded-xl max-w-xl">
                  <img
                    src={currentQuestion.image_url}
                    alt="Gambar Soal"
                    className="max-h-64 object-contain mx-auto rounded-lg"
                  />
                </div>
              )}

              <div className="prose max-w-none text-[15px] sm:text-base text-on-surface leading-relaxed">
                <MarkdownRenderer content={currentQuestion.text} />
              </div>
            </div>

            {/* Answer Options A - E */}
            <div className="space-y-3 pb-6">
              {currentQuestion.options.map((opt) => {
                const isSelected = userAnswers[currentQuestion.id] === opt.key;
                return (
                  <label
                    key={opt.key}
                    onClick={() => handleSelectOption(opt.key)}
                    className={`flex items-start gap-3.5 p-4 border rounded-2xl cursor-pointer transition-all duration-150 ${
                      isSelected
                        ? 'border-sky-brand bg-tiu-soft/80 ring-2 ring-sky-brand/25 shadow-subtle'
                        : 'border-surface-border bg-surface-container-lowest hover:bg-surface-container-low hover:border-sky-brand/40'
                    }`}
                  >
                    <input
                      type="radio"
                      name={'q-' + currentQuestion.id}
                      checked={isSelected}
                      onChange={() => handleSelectOption(opt.key)}
                      className="sr-only"
                    />
                    <span
                      className={`w-8 h-8 rounded-xl font-bold text-xs flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-sky-brand text-white'
                          : 'bg-surface-container text-on-surface-variant border border-surface-border'
                      }`}
                    >
                      {opt.key}
                    </span>
                    <div className="flex-1 pt-0.5 text-sm sm:text-[15px] text-on-surface leading-relaxed">
                      <MarkdownRenderer content={opt.text} />
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT: Timer + Number Grid */}
        <aside className="w-80 bg-surface-container-lowest border-l border-surface-border hidden md:flex flex-col shrink-0">
          {/* Timer Card */}
          <div
            className={`p-5 border-b border-surface-border text-center transition-colors ${
              isTimerWarning
                ? 'bg-twk-soft text-status-danger animate-pulse'
                : 'bg-gradient-to-br from-[#5BB4FF] to-[#1F84E0] text-white'
            }`}
          >
            <span
              className={`text-[11px] font-bold uppercase tracking-widest block mb-1 ${
                isTimerWarning ? 'text-status-danger' : 'text-white/85'
              }`}
            >
              {isTimerWarning ? 'WAKTU HAMPIR HABIS' : 'SISA WAKTU UJIAN'}
            </span>
            <div className="text-3xl font-extrabold tracking-wider tabular-nums font-data-mono">
              {formatTimer(timeLeft)}
            </div>
          </div>

          {/* Filter Pills */}
          <div className="p-2.5 border-b border-surface-border bg-surface-container-low flex gap-1 text-[11px]">
            {[
              { id: 'ALL', label: 'Semua' },
              { id: 'UNANSWERED', label: 'Kosong' },
              { id: 'UNCERTAIN', label: 'Ragu' },
              { id: 'BOOKMARKED', label: 'Sulit' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setPaletteFilter(f.id as typeof paletteFilter)}
                className={`flex-1 py-1 rounded-lg font-semibold cursor-pointer transition-colors ${
                  paletteFilter === f.id
                    ? 'bg-sky-brand text-white'
                    : 'text-secondary hover:bg-surface-container'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Legend */}
          <div className="px-3 py-2.5 border-b border-surface-border flex flex-wrap justify-center gap-3 text-[11px] text-secondary">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-tkp inline-block" /> Hijau: Dijawab
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-sun inline-block" /> Kuning: Ragu
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-surface-container-low border border-surface-border inline-block" /> Kosong
            </span>
          </div>

          {/* Number Grid */}
          <div className="p-4 flex-1 overflow-y-auto">
            <div className="grid grid-cols-5 gap-2">
              {activeQuestionsList.map((q, idx) => {
                if (!matchesPaletteFilter(q)) return null;
                const isAnswered = Boolean(userAnswers[q.id]);
                const isUncertain = Boolean(uncertainAnswers[q.id]);
                const isBookmarked = Boolean(bookmarkedQuestions[q.id]);
                const isCurrent = idx === currentIndex;

                let btnClass = 'bg-surface-container-low text-on-surface border-surface-border hover:border-sky-brand/50';
                if (isUncertain) {
                  btnClass = 'bg-sun text-[#5A3A00] border-sun font-bold';
                } else if (isAnswered) {
                  btnClass = 'bg-tkp text-white border-tkp font-semibold';
                }

                if (isCurrent) {
                  btnClass += ' ring-2 ring-offset-2 ring-sky-brand font-bold';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-10 flex items-center justify-center text-xs rounded-xl border transition-all cursor-pointer relative tabular-nums ${btnClass}`}
                  >
                    {idx + 1}
                    {isBookmarked && (
                      <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-purple-500 rounded-full border-2 border-white" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      {/* MOBILE BOTTOM SHEET NAVIGATOR */}
      {showMobileNavigator && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-[#12304D]/55 backdrop-blur-xs md:hidden">
          <div className="bg-surface-container-lowest border-t border-surface-border rounded-t-3xl max-h-[80vh] flex flex-col p-5 shadow-ticket space-y-4">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-sky-brand text-xl">grid_view</span>
                <span className="font-bold text-sm text-on-surface tabular-nums">
                  Navigasi Soal ({answeredCount}/{activeQuestionsList.length})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowMobileNavigator(false)}
                className="p-1.5 text-secondary hover:text-on-surface rounded-lg cursor-pointer"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>

            <div className="overflow-y-auto max-h-[52vh] p-1">
              <div className="grid grid-cols-5 gap-2">
                {activeQuestionsList.map((q, idx) => {
                  const isAnswered = Boolean(userAnswers[q.id]);
                  const isUncertain = Boolean(uncertainAnswers[q.id]);
                  const isBookmarked = Boolean(bookmarkedQuestions[q.id]);
                  const isCurrent = idx === currentIndex;

                  let btnClass = 'bg-surface-container-low text-on-surface border-surface-border';
                  if (isUncertain) btnClass = 'bg-sun text-[#5A3A00] border-sun font-bold';
                  else if (isAnswered) btnClass = 'bg-tkp text-white border-tkp font-semibold';
                  if (isCurrent) btnClass += ' ring-2 ring-offset-2 ring-sky-brand';

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setCurrentIndex(idx);
                        setShowMobileNavigator(false);
                      }}
                      className={`h-11 flex items-center justify-center text-xs rounded-xl border transition-all cursor-pointer relative tabular-nums ${btnClass}`}
                    >
                      {idx + 1}
                      {isBookmarked && (
                        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-purple-500 rounded-full border border-white" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ACTION FOOTER BAR */}
      <footer className="h-[72px] bg-surface-container-lowest border-t border-surface-border px-4 sm:px-6 flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          disabled={currentIndex === 0}
          onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
          className="btn-secondary py-2 px-3.5 text-xs sm:text-sm"
        >
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          <span className="hidden sm:inline">Sebelumnya</span>
        </button>

        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1.5 px-3 sm:px-4 py-2 border border-sun bg-sun-soft text-[#5A3A00] text-xs sm:text-sm font-bold rounded-xl cursor-pointer select-none">
            <input
              type="checkbox"
              checked={Boolean(uncertainAnswers[currentQuestion.id])}
              onChange={toggleUncertain}
              className="text-sun focus:ring-sun border-sun h-4 w-4 rounded"
            />
            <span>Ragu</span>
          </label>

          <button
            type="button"
            onClick={toggleBookmark}
            className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 border rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              bookmarkedQuestions[currentQuestion.id]
                ? 'bg-purple-100 text-purple-700 border-purple-300'
                : 'border-surface-border bg-surface-container-lowest text-secondary hover:text-purple-600'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">
              {bookmarkedQuestions[currentQuestion.id] ? 'star' : 'star_border'}
            </span>
            <span className="hidden sm:inline">{bookmarkedQuestions[currentQuestion.id] ? 'Sulit' : 'Tandai'}</span>
          </button>

          <button
            type="button"
            disabled={currentIndex === activeQuestionsList.length - 1}
            onClick={() => setCurrentIndex((prev) => Math.min(activeQuestionsList.length - 1, prev + 1))}
            className="btn-primary py-2 px-4 text-xs sm:text-sm"
          >
            <span className="hidden sm:inline">Simpan &amp; Lanjut</span>
            <span className="sm:hidden">Lanjut</span>
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden xl:inline-flex items-center gap-1.5 text-[11px] text-muted-text bg-surface-container-low px-3 py-1.5 rounded-xl border border-surface-border">
            <span className="material-symbols-outlined text-[15px]">keyboard</span>
            <span>[A–E] Jawab · [←/→] Geser · [R] Ragu</span>
          </span>
          <button
            type="button"
            onClick={() => setShowConfirmModal(true)}
            className="px-4 py-2 bg-status-danger hover:bg-red-700 text-white font-bold text-xs sm:text-sm rounded-xl transition-colors cursor-pointer shadow-subtle"
          >
            Selesai
          </button>
        </div>
      </footer>

      {/* CONFIRMATION MODAL */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#12304D]/60 backdrop-blur-xs p-4">
          <div className="card-academic max-w-md w-full p-6 space-y-5 shadow-ticket">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-twk-soft text-status-danger flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[24px]">assignment_turned_in</span>
              </div>
              <div>
                <h3 className="text-lg font-bold text-on-surface">Konfirmasi Selesai Ujian</h3>
                <p className="text-xs text-secondary">Yakin ingin mengakhiri simulasi dan menghitung skor?</p>
              </div>
            </div>

            <div className="p-4 bg-surface-container-low border border-surface-border rounded-2xl text-xs space-y-2 tabular-nums">
              <div className="flex justify-between">
                <span className="text-secondary">Soal Dijawab</span>
                <span className="font-bold text-tkp">{answeredCount} dari {activeQuestionsList.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-secondary">Ditandai Ragu</span>
                <span className="font-bold text-sun">{uncertainCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-secondary">Belum Dijawab</span>
                <span className="font-bold text-status-danger">{unansweredCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-secondary">Sisa Waktu</span>
                <span className="font-bold text-on-surface">{formatTimer(timeLeft)}</span>
              </div>
            </div>

            {unansweredCount > 0 && (
              <div className="p-3 rounded-xl bg-sun-soft text-[#5A3A00] border border-sun/40 text-xs flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">warning</span>
                <span>Masih ada <b>{unansweredCount} soal</b> yang belum terjawab.</span>
              </div>
            )}

            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setShowConfirmModal(false)}
                className="btn-secondary text-xs py-2.5 px-4"
              >
                Kembali
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleFinishExam}
                className="px-5 py-2.5 bg-status-danger hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting && <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                <span>Ya, Kumpulkan</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {reportSentToast && (
        <div className="fixed bottom-20 right-4 z-50 px-4 py-2.5 rounded-xl bg-tkp text-white text-xs font-bold shadow-ticket flex items-center gap-2">
          <span className="material-symbols-outlined text-[16px]">check_circle</span>
          <span>Laporan soal terkirim ke Admin. Terima kasih!</span>
        </div>
      )}

      {/* REPORT QUESTION MODAL */}
      {showReportModal && currentQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#12304D]/60 backdrop-blur-xs p-4">
          <form onSubmit={handleSubmitQuestionReport} className="card-academic max-w-md w-full p-6 space-y-4 shadow-ticket">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <h3 className="text-base font-bold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-status-danger text-[20px]">flag</span>
                <span>Laporkan Soal #{currentIndex + 1}</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="text-secondary hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <label className="font-bold text-secondary block">Jenis Kendala</label>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value as QuestionReportReason)}
                className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-container-lowest text-on-surface"
              >
                <option value="KUNCI_SALAH">Kunci Jawaban / Pembahasan Keliru</option>
                <option value="TYPO">Salah Ketik / Kalimat Tidak Jelas</option>
                <option value="RUMUS_RUSAK">Rumus Matematika / LaTeX Error</option>
                <option value="GAMBAR_ERROR">Gambar Tidak Muncul</option>
                <option value="LAINNYA">Kendala Lainnya</option>
              </select>
            </div>

            <div className="space-y-2 text-xs">
              <label className="font-bold text-secondary block">Detail Tambahan (Opsional)</label>
              <textarea
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Jelaskan bagian soal atau opsi mana yang perlu diperbaiki..."
                className="w-full p-3 rounded-lg border border-surface-border bg-surface-container-lowest text-on-surface"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="btn-secondary py-2 px-4 text-xs"
              >
                Batal
              </button>
              <button type="submit" className="btn-primary py-2 px-4 text-xs">
                Kirim Laporan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* POST EXAM DEBRIEF MODAL */}
      {examResult && (
        <PostExamDebrief
          currentResult={examResult}
          previousResult={results[1]}
          onClose={() => setExamResult(null)}
          onLaunchRemedial={() => {
            setExamResult(null);
            navigate('/mistake-bank');
          }}
        />
      )}
    </div>
  );
};
