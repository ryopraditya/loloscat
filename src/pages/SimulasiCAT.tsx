import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Question, ExamResult } from '../types';
import { MarkdownRenderer } from '../components/MarkdownRenderer';

export const SimulasiCAT: React.FC = () => {
  const { packages, activePackage, submitExam } = useApp();
  const navigate = useNavigate();

  // Find a package that has questions
  const currentPkg = useMemo(() => {
    if (activePackage && activePackage.questions && activePackage.questions.length > 0) {
      return activePackage;
    }
    const foundWithQ = packages.find((p) => p.questions && p.questions.length > 0);
    return foundWithQ || activePackage || packages[0];
  }, [activePackage, packages]);

  const questions: Question[] = useMemo(() => {
    return currentPkg?.questions && currentPkg.questions.length > 0
      ? currentPkg.questions
      : [];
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
  const [timeLeft, setTimeLeft] = useState<number>((currentPkg?.time_limit_minutes || 110) * 60);
  const [isFinished, setIsFinished] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showMobileNavigator, setShowMobileNavigator] = useState(false);
  const [examResult, setExamResult] = useState<ExamResult | null>(null);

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
      setTimeLeft((currentPkg.time_limit_minutes || 110) * 60);
    }
  }, [currentPkg?.id]);

  // Accidental closure / reload protection during active exam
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
    const timeSpent = (currentPkg?.time_limit_minutes || 110) * 60 - timeLeft;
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
      // Don't trigger if user is focused inside input/textarea
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (['input', 'textarea', 'select'].includes(tag)) return;

      const key = e.key.toUpperCase();
      // Select option A, B, C, D, E
      if (['A', 'B', 'C', 'D', 'E'].includes(key) && currentQuestion) {
        const optionExists = currentQuestion.options.some((o) => o.key.toUpperCase() === key);
        if (optionExists) {
          e.preventDefault();
          handleSelectOption(key);
        }
      }
      // Numeric 1-5 keys
      if (['1', '2', '3', '4', '5'].includes(key) && currentQuestion) {
        const idx = parseInt(key, 10) - 1;
        if (currentQuestion.options[idx]) {
          e.preventDefault();
          handleSelectOption(currentQuestion.options[idx].key);
        }
      }
      // Next: ArrowRight or N
      if (e.key === 'ArrowRight' || key === 'N') {
        e.preventDefault();
        if (currentIndex < activeQuestionsList.length - 1) {
          setCurrentIndex((prev) => prev + 1);
        }
      }
      // Prev: ArrowLeft or P
      if (e.key === 'ArrowLeft' || key === 'P') {
        e.preventDefault();
        if (currentIndex > 0) {
          setCurrentIndex((prev) => prev - 1);
        }
      }
      // R: Toggle Ragu-ragu
      if (key === 'R') {
        e.preventDefault();
        toggleUncertain();
      }
      // S or B: Toggle Bookmark
      if (key === 'S' || key === 'B') {
        e.preventDefault();
        toggleBookmark();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isStarted, isFinished, showConfirmModal, currentQuestion, currentIndex, activeQuestionsList.length]);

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

  if (!currentQuestion || questions.length === 0) {
    return (
      <div className="p-8 text-center max-w-xl mx-auto space-y-5 my-12 bg-surface-container-lowest border border-surface-border rounded-2xl shadow-sm">
        <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
          <span className="material-symbols-outlined text-3xl">quiz</span>
        </div>
        <div className="space-y-1">
          <h3 className="font-headline-md text-lg font-bold text-on-surface">
            Belum Ada Soal pada Paket Terpilih ({currentPkg?.title || 'Paket Kosong'})
          </h3>
          <p className="font-body-md text-xs text-secondary max-w-md mx-auto">
            Silakan pilih paket lain pada menu Bank Soal atau lakukan import soal dari file JSON/CSV buku Sang Tutor.
          </p>
        </div>
        <div className="pt-2 flex justify-center gap-3">
          <button
            onClick={() => navigate('/bank-soal')}
            className="px-4 py-2 border border-surface-border bg-surface-container-low hover:bg-surface-container rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            Pilih Paket Soal
          </button>
          <button
            onClick={() => navigate('/import')}
            className="px-4 py-2 bg-primary text-on-primary rounded-xl text-xs font-bold hover:bg-surface-tint transition-colors cursor-pointer"
          >
            Import Soal
          </button>
        </div>
      </div>
    );
  }

  // Pre-exam briefing view
  if (!isStarted) {
    return (
      <div className="p-4 md:p-container-padding max-w-4xl mx-auto space-y-6">
        <div className="border-b border-surface-border pb-4">
          <span className="font-label-caps text-[11px] font-bold text-primary uppercase bg-primary/10 px-2.5 py-0.5 rounded border border-primary/20">
            SIMULASI CAT STANDAR BKN (OFFICIAL TIMER)
          </span>
          <h2 className="font-display-lg text-2xl md:text-3xl font-bold text-on-surface mt-1.5">
            {currentPkg.title}
          </h2>
          <p className="font-body-md text-secondary text-sm">
            {currentPkg.description || 'Simulasi Ujian CAT CPNS dengan sistem penilaian, timer, dan passing grade BKN.'}
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          <div className="card-util p-4 bg-surface-container-lowest rounded-2xl border border-surface-border text-center shadow-sm">
            <span className="block text-secondary font-label-caps text-[11px] uppercase font-bold">Jumlah Soal</span>
            <span className="font-data-mono text-2xl font-bold text-on-surface">
              {questions.length}
            </span>
            <span className="block text-[10px] text-secondary">Butir Soal</span>
          </div>

          <div className="card-util p-4 bg-surface-container-lowest rounded-2xl border border-surface-border text-center shadow-sm">
            <span className="block text-secondary font-label-caps text-[11px] uppercase font-bold">Batas Waktu</span>
            <span className="font-data-mono text-2xl font-bold text-on-surface">
              {currentPkg.time_limit_minutes || 110}
            </span>
            <span className="block text-[10px] text-secondary">Menit</span>
          </div>

          <div className="card-util p-4 bg-surface-container-lowest rounded-2xl border border-surface-border text-center shadow-sm">
            <span className="block text-secondary font-label-caps text-[11px] uppercase font-bold">Passing Grade TWK/TIU</span>
            <span className="font-data-mono text-2xl font-bold text-status-success">
              {currentPkg.passing_grade_twk || 65} / {currentPkg.passing_grade_tiu || 80}
            </span>
            <span className="block text-[10px] text-secondary">Poin Minimal</span>
          </div>

          <div className="card-util p-4 bg-surface-container-lowest rounded-2xl border border-surface-border text-center shadow-sm">
            <span className="block text-secondary font-label-caps text-[11px] uppercase font-bold">Passing Grade TKP</span>
            <span className="font-data-mono text-2xl font-bold text-status-success">
              {currentPkg.passing_grade_tkp || 166}
            </span>
            <span className="block text-[10px] text-secondary">Poin Minimal</span>
          </div>
        </div>

        <div className="card-util p-6 bg-surface-container-lowest rounded-2xl border border-surface-border space-y-4 shadow-sm">
          <h3 className="font-headline-md text-base font-bold text-on-surface">
            Ketentuan &amp; Tata Tertib CAT
          </h3>
          <ul className="space-y-2 text-xs font-body-md text-secondary list-disc pl-5 leading-relaxed">
            <li>Ujian berjalan dengan batas waktu mundur otomatis dan tidak dapat dijeda (real-time exam atmosphere).</li>
            <li>Soal TWK dan TIU bernilai <b>+5</b> jika benar dan <b>0</b> jika salah atau tidak dijawab.</li>
            <li>Soal TKP memiliki bobot nilai bertingkat antara <b>1 s.d. 5 poin</b> (tidak ada nilai 0 jika dijawab).</li>
            <li>Gunakan fitur <b>Ragu-ragu</b> atau <b>Tandai Sulit (⭐)</b> untuk menandai soal penting yang ingin ditinjau kembali.</li>
            <li>Setelah waktu habis atau Anda menekan tombol Selesai Ujian, hasil evaluasi dan soal salah akan otomatis dicatat ke dalam <b>Mistake Bank</b>.</li>
          </ul>

          <div className="pt-4 border-t border-surface-border space-y-3">
            <label className="flex items-center gap-2 text-xs text-on-surface cursor-pointer select-none font-medium">
              <input
                type="checkbox"
                checked={shuffleOptions}
                onChange={(e) => setShuffleOptions(e.target.checked)}
                className="text-primary focus:ring-primary h-4 w-4 rounded border-surface-border"
              />
              <span>Acak Urutan Pilihan Jawaban (A-E) untuk melatih ketajaman analisis</span>
            </label>

            <label className="flex items-center gap-2 text-xs text-on-surface cursor-pointer select-none font-semibold">
              <input
                type="checkbox"
                checked={rulesAgreed}
                onChange={(e) => setRulesAgreed(e.target.checked)}
                className="text-primary focus:ring-primary h-4 w-4 rounded border-surface-border"
              />
              <span>Saya telah membaca dan memahami tata tertib simulasi CAT ini</span>
            </label>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              disabled={!rulesAgreed}
              onClick={handleStartExamSession}
              className="w-full sm:w-auto px-8 py-2.5 bg-primary text-on-primary font-bold text-xs rounded-xl hover:bg-surface-tint disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>MULAI UJIAN SEKARANG</span>
              <span className="material-symbols-outlined text-[16px]">play_arrow</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Calculate counts for legend
  const answeredCount = Object.keys(userAnswers).length;
  const uncertainCount = Object.values(uncertainAnswers).filter(Boolean).length;
  const bookmarkedCount = Object.values(bookmarkedQuestions).filter(Boolean).length;
  const unansweredCount = Math.max(0, activeQuestionsList.length - answeredCount);
  const isTimerWarning = timeLeft <= 600 && timeLeft > 0; // Less than 10 minutes

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] bg-surface overflow-hidden">
      {/* Top Banner on Exam: Package Title & Stats */}
      <div className="px-3 md:px-container-padding py-2 bg-surface-container-low border-b border-surface-border flex items-center justify-between text-xs text-secondary shrink-0">
        <div className="flex items-center gap-2 md:gap-3">
          <span className="font-semibold text-on-surface truncate max-w-[140px] md:max-w-none">
            {currentPkg.title}
          </span>
          <span className="px-2 py-0.5 bg-surface-container text-on-surface font-label-caps rounded uppercase font-bold text-[10px] hidden sm:inline-block">
            {currentQuestion.category} · {currentQuestion.subtopic || 'Umum'}
          </span>
        </div>

        <div className="flex items-center gap-2 md:gap-4 font-data-mono">
          <div className={'md:hidden px-2 py-0.5 rounded-lg font-bold ' + (isTimerWarning ? 'bg-red-100 text-status-danger animate-pulse' : 'bg-surface-container text-on-surface')}>
            ⏱️ {formatTimer(timeLeft)}
          </div>
          <span className="hidden sm:inline">Dijawab: <b className="text-on-surface">{answeredCount}</b></span>
          <span className="hidden sm:inline">Ragu: <b className="text-exam-uncertain">{uncertainCount}</b></span>
          <span className="hidden sm:inline">Sulit: <b className="text-purple-600 font-bold">{bookmarkedCount}</b></span>
          <span className="hidden sm:inline">Sisa: <b className="text-secondary">{unansweredCount}</b></span>

          {/* Mobile Question Grid Trigger */}
          <button
            onClick={() => setShowMobileNavigator(true)}
            className="md:hidden px-2.5 py-1 bg-primary text-on-primary rounded-lg text-xs font-bold flex items-center gap-1 shadow-sm cursor-pointer"
          >
            <span className="material-symbols-outlined text-[14px]">grid_view</span>
            <span>No. {currentIndex + 1}</span>
          </button>
        </div>
      </div>

      {/* Main Exam Area: Left Question Zone + Right Navigator Zone */}
      <div className="flex flex-1 overflow-hidden">
        {/* LEFT / CENTER QUESTION ZONE */}
        <div className="flex-1 overflow-y-auto p-4 md:p-container-padding border-r border-surface-border bg-surface">
          <div className="mb-4 flex justify-between items-center border-b border-surface-border pb-3">
            <div className="flex items-center gap-2">
              <h2 className="font-headline-md text-xl md:text-2xl font-bold text-on-surface">
                Soal No. {currentIndex + 1} <span className="text-xs text-secondary font-normal">dari {activeQuestionsList.length}</span>
              </h2>
              {bookmarkedQuestions[currentQuestion.id] && (
                <span className="px-2 py-0.5 bg-purple-100 text-purple-700 text-[10px] font-bold rounded-full border border-purple-200 flex items-center gap-0.5">
                  <span className="material-symbols-outlined text-[12px]">star</span>
                  <span>Ditandai Sulit</span>
                </span>
              )}
            </div>
            <span className="font-label-caps text-xs text-secondary bg-surface-container-low px-2.5 py-1 rounded border border-surface-border uppercase tracking-wider font-bold">
              {currentQuestion.category === 'TWK' && 'Tes Wawasan Kebangsaan (TWK)'}
              {currentQuestion.category === 'TIU' && 'Tes Inteligensia Umum (TIU)'}
              {currentQuestion.category === 'TKP' && 'Tes Karakteristik Pribadi (TKP)'}
              {currentQuestion.category === 'SKB' && 'Seleksi Kompetensi Bidang (SKB)'}
            </span>
          </div>

          {/* Question Image (if any) */}
          {currentQuestion.image_url && (
            <div className="mb-4 p-2 bg-white border border-surface-border rounded-xl max-w-xl shadow-sm">
              <img
                src={currentQuestion.image_url}
                alt="Gambar Soal"
                className="max-h-64 object-contain mx-auto rounded-lg"
              />
            </div>
          )}

          {/* Question Text */}
          <div className="prose max-w-none font-body-lg text-base md:text-lg text-on-surface mb-4 leading-relaxed">
            <MarkdownRenderer content={currentQuestion.text} />
          </div>

          {/* Answer Options A - E */}
          <div className="space-y-2.5 max-w-4xl pb-8">
            {currentQuestion.options.map((opt) => {
              const isSelected = userAnswers[currentQuestion.id] === opt.key;
              return (
                <label
                  key={opt.key}
                  onClick={() => handleSelectOption(opt.key)}
                  className={'flex items-start p-3 md:p-3.5 border rounded-xl cursor-pointer transition-all duration-150 ' + (
                    isSelected
                      ? 'border-primary bg-primary/5 font-medium shadow-sm ring-1 ring-primary'
                      : 'border-surface-border bg-surface-container-lowest hover:bg-surface-container-low'
                  )}
                >
                  <input
                    type="radio"
                    name={'q-' + currentQuestion.id}
                    checked={isSelected}
                    onChange={() => handleSelectOption(opt.key)}
                    className="mt-0.5 text-primary focus:ring-primary border-outline-variant h-4 w-4"
                  />
                  <div className="ml-3 flex-1">
                    <span className="font-body-md text-sm md:text-base text-on-surface block">
                      <span className="font-bold mr-2 font-data-mono">[{opt.key}]</span>
                      <span className="inline-block"><MarkdownRenderer content={opt.text} /></span>
                    </span>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* RIGHT CONTROL ZONE (Timer + Grid Navigator) — Desktop & Tablet */}
        <div className="w-72 md:w-80 bg-surface flex flex-col shrink-0 border-l border-surface-border hidden md:flex">
          {/* Timer Card */}
          <div className={'p-5 border-b border-surface-border flex flex-col items-center justify-center transition-colors ' + (
            isTimerWarning ? 'bg-red-50 text-status-danger animate-pulse' : 'bg-surface-container-lowest text-on-surface'
          )}>
            <span className="font-label-caps text-xs text-secondary mb-1.5 uppercase tracking-widest font-bold">
              {isTimerWarning ? '⚠️ WAKTU HAMPIR HABIS' : 'SISA WAKTU'}
            </span>
            <div className="font-timer-lg text-3xl font-bold tracking-wider font-data-mono">
              {formatTimer(timeLeft)}
            </div>
          </div>

          {/* Navigator Legend */}
          <div className="p-2.5 border-b border-surface-border bg-surface-container-low flex flex-wrap justify-center gap-2.5 font-body-sm text-[11px]">
            <div className="flex items-center gap-1">
              <div className="w-2.5 h-2.5 bg-primary border border-primary rounded-sm" />
              <span className="text-secondary">Dijawab</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2.5 h-2.5 bg-surface-container-lowest border border-outline-variant rounded-sm" />
              <span className="text-secondary">Belum</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2.5 h-2.5 bg-exam-uncertain border border-exam-uncertain rounded-sm" />
              <span className="text-secondary">Ragu</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2.5 h-2.5 bg-purple-100 border border-purple-500 rounded-sm" />
              <span className="text-secondary">Sulit ⭐</span>
            </div>
          </div>

          {/* Number Grid */}
          <div className="p-4 flex-1 overflow-y-auto bg-surface-container-lowest">
            <div className="grid grid-cols-5 gap-2">
              {activeQuestionsList.map((q, idx) => {
                const isAnswered = Boolean(userAnswers[q.id]);
                const isUncertain = Boolean(uncertainAnswers[q.id]);
                const isBookmarked = Boolean(bookmarkedQuestions[q.id]);
                const isCurrent = idx === currentIndex;

                let btnClass = 'bg-surface-container-lowest text-on-surface border-outline-variant';
                if (isUncertain) {
                  btnClass = 'bg-exam-uncertain text-white border-exam-uncertain';
                } else if (isAnswered) {
                  btnClass = 'bg-primary text-on-primary border-primary';
                }

                if (isBookmarked) {
                  btnClass += ' ring-2 ring-purple-500';
                }

                if (isCurrent) {
                  btnClass += ' ring-2 ring-offset-2 ring-primary font-bold';
                }

                return (
                  <button
                    key={q.id}
                    onClick={() => setCurrentIndex(idx)}
                    className={'w-10 h-10 flex items-center justify-center font-data-mono text-xs rounded-lg border transition-all cursor-pointer relative ' + btnClass}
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

      {/* MOBILE BOTTOM SHEET / MODAL QUESTION NAVIGATOR */}
      {showMobileNavigator && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/60 md:hidden animate-in fade-in duration-150">
          <div className="bg-surface-container-lowest border-t border-surface-border rounded-t-2xl max-h-[80vh] flex flex-col p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-surface-border pb-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-lg">grid_view</span>
                <span className="font-headline-md font-bold text-sm text-on-surface">
                  Navigasi Soal ({answeredCount}/{activeQuestionsList.length} Terjawab)
                </span>
              </div>
              <button
                onClick={() => setShowMobileNavigator(false)}
                className="p-1 text-secondary hover:text-on-surface rounded cursor-pointer"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>

            {/* Mobile Legend */}
            <div className="flex justify-center gap-3 text-xs py-1 border-b border-surface-border">
              <div className="flex items-center gap-1">
                <div className="w-2.5 h-2.5 bg-primary rounded-sm" />
                <span className="text-secondary">Dijawab</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2.5 h-2.5 bg-surface-container-lowest border border-outline-variant rounded-sm" />
                <span className="text-secondary">Belum</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2.5 h-2.5 bg-exam-uncertain rounded-sm" />
                <span className="text-secondary">Ragu</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2.5 h-2.5 bg-purple-500 rounded-sm" />
                <span className="text-secondary">Sulit ⭐</span>
              </div>
            </div>

            {/* Grid */}
            <div className="overflow-y-auto max-h-[50vh] p-2">
              <div className="grid grid-cols-5 gap-2">
                {activeQuestionsList.map((q, idx) => {
                  const isAnswered = Boolean(userAnswers[q.id]);
                  const isUncertain = Boolean(uncertainAnswers[q.id]);
                  const isBookmarked = Boolean(bookmarkedQuestions[q.id]);
                  const isCurrent = idx === currentIndex;

                  let btnClass = 'bg-surface-container-lowest text-on-surface border-outline-variant';
                  if (isUncertain) {
                    btnClass = 'bg-exam-uncertain text-white border-exam-uncertain';
                  } else if (isAnswered) {
                    btnClass = 'bg-primary text-on-primary border-primary';
                  }

                  if (isBookmarked) {
                    btnClass += ' ring-2 ring-purple-500';
                  }

                  if (isCurrent) {
                    btnClass += ' ring-2 ring-offset-2 ring-primary font-bold';
                  }

                  return (
                    <button
                      key={q.id}
                      onClick={() => {
                        setCurrentIndex(idx);
                        setShowMobileNavigator(false);
                      }}
                      className={'h-11 flex items-center justify-center font-data-mono text-xs rounded-xl border transition-all cursor-pointer relative ' + btnClass}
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

      {/* FIXED ACTION FOOTER */}
      <footer className="h-16 md:h-20 bg-surface-container-lowest border-t border-surface-border px-3 md:px-container-padding flex items-center justify-between shrink-0">
        <div className="flex gap-2">
          <button
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            className="px-3 md:px-6 py-2 border border-surface-border bg-surface-container-lowest text-on-surface font-body-md text-xs md:text-sm font-bold rounded-xl hover:bg-surface-container-low transition-colors flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">arrow_back</span>
            <span className="hidden sm:inline">Sebelumnya</span>
          </button>
        </div>

        <div className="flex items-center gap-2 md:gap-3">
          <label className="flex items-center gap-1.5 md:gap-2 px-3 md:px-5 py-2 border border-exam-uncertain bg-yellow-50 dark:bg-yellow-950/20 text-exam-uncertain font-body-md text-xs md:text-sm font-bold rounded-xl cursor-pointer hover:bg-yellow-100 transition-colors select-none">
            <input
              type="checkbox"
              checked={Boolean(uncertainAnswers[currentQuestion.id])}
              onChange={toggleUncertain}
              className="text-exam-uncertain focus:ring-exam-uncertain border-exam-uncertain h-4 w-4 rounded"
            />
            <span>Ragu</span>
          </label>

          {/* One-Click Bookmark Difficult Question */}
          <button
            type="button"
            onClick={toggleBookmark}
            className={`flex items-center gap-1.5 px-3 md:px-4 py-2 border rounded-xl text-xs md:text-sm font-bold transition-all cursor-pointer ${
              bookmarkedQuestions[currentQuestion.id]
                ? 'bg-purple-100 dark:bg-purple-950/30 text-purple-700 dark:text-purple-300 border-purple-300 shadow-sm'
                : 'border-surface-border bg-surface-container-lowest text-secondary hover:text-purple-600 hover:bg-purple-50/50'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">
              {bookmarkedQuestions[currentQuestion.id] ? 'star' : 'star_border'}
            </span>
            <span className="hidden sm:inline">{bookmarkedQuestions[currentQuestion.id] ? 'Ditandai Sulit' : 'Tandai Sulit'}</span>
          </button>

          <button
            disabled={currentIndex === activeQuestionsList.length - 1}
            onClick={() => setCurrentIndex((prev) => Math.min(activeQuestionsList.length - 1, prev + 1))}
            className="px-3 md:px-6 py-2 bg-primary text-on-primary font-body-md text-xs md:text-sm font-bold rounded-xl hover:bg-surface-tint transition-colors flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <span className="hidden sm:inline">Selanjutnya</span>
            <span className="material-symbols-outlined text-sm">arrow_forward</span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden xl:flex items-center gap-1.5 text-[11px] text-secondary font-data-mono bg-surface-container-low px-3 py-1.5 rounded-lg border border-surface-border select-none">
            <span>⌨️ [A-E/1-5] Opsi · [←/→] Navigasi · [R] Ragu · [S] Sulit</span>
          </div>

          <button
            onClick={() => setShowConfirmModal(true)}
            className="px-3 md:px-6 py-2 bg-status-danger text-white font-body-md text-xs md:text-sm font-bold rounded-xl hover:bg-red-800 transition-colors focus:ring-2 focus:ring-offset-2 focus:ring-status-danger border border-status-danger cursor-pointer shadow-sm"
          >
            Selesai
          </button>
        </div>
      </footer>

      {/* CONFIRMATION SUBMISSION MODAL */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-surface-container-lowest border border-surface-border rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 text-status-danger flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]">assignment_turned_in</span>
              </div>
              <div>
                <h3 className="font-headline-md text-lg font-bold text-on-surface">
                  Konfirmasi Selesai Ujian
                </h3>
                <p className="text-xs text-secondary">
                  Apakah Anda yakin ingin mengakhiri simulasi ini?
                </p>
              </div>
            </div>

            <div className="p-3.5 bg-surface-container-low border border-surface-border rounded-xl text-xs space-y-1.5">
              <div className="flex justify-between">
                <span>Soal Dijawab:</span>
                <span className="font-data-mono font-bold text-on-surface">{answeredCount} dari {activeQuestionsList.length}</span>
              </div>
              <div className="flex justify-between">
                <span>Soal Masih Ragu:</span>
                <span className="font-data-mono font-bold text-exam-uncertain">{uncertainCount}</span>
              </div>
              <div className="flex justify-between">
                <span>Soal Belum Dijawab:</span>
                <span className="font-data-mono font-bold text-status-danger">{unansweredCount}</span>
              </div>
              <div className="flex justify-between">
                <span>Sisa Waktu:</span>
                <span className="font-data-mono font-bold text-on-surface">{formatTimer(timeLeft)}</span>
              </div>
            </div>

            {unansweredCount > 0 && (
              <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 border border-amber-200 text-xs flex items-center gap-2">
                <span className="material-symbols-outlined text-sm">warning</span>
                <span>Masih ada <b>{unansweredCount} soal</b> yang belum Anda jawab!</span>
              </div>
            )}

            <p className="text-xs text-secondary">
              Setelah selesai, skor Anda akan dihitung otomatis sesuai rumus BKN dan soal salah akan dimasukkan ke <b>Mistake Bank</b>.
            </p>

            <div className="flex justify-end gap-3 pt-2">
              <button
                disabled={isSubmitting}
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 border border-surface-border rounded-xl text-xs font-bold hover:bg-surface-container cursor-pointer"
              >
                Kembali Pengerjaan
              </button>
              <button
                disabled={isSubmitting}
                onClick={handleFinishExam}
                className="px-4 py-2 bg-status-danger text-white rounded-xl text-xs font-bold hover:bg-red-800 flex items-center gap-2 disabled:opacity-50 cursor-pointer shadow-sm"
              >
                {isSubmitting && <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                <span>Ya, Kumpulkan Sekarang</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EXAM RESULT & EVALUATION MODAL */}
      {examResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 overflow-y-auto">
          <div className="bg-surface-container-lowest border border-surface-border rounded-DEFAULT max-w-2xl w-full p-6 shadow-2xl my-8 space-y-6 animate-in zoom-in-95 duration-200">
            {/* Header Result */}
            <div className="text-center pb-4 border-b border-surface-border">
              <span className={'inline-block px-3 py-1 rounded text-xs font-bold uppercase mb-2 ' + (
                examResult.is_passed ? 'bg-green-100 text-status-success' : 'bg-red-100 text-status-danger'
              )}>
                {examResult.is_passed ? '✓ MEMENUHI PASSING GRADE BKN' : '✗ BELUM MEMENUHI PASSING GRADE'}
              </span>
              <h3 className="font-display-lg text-3xl font-bold text-on-surface">
                {examResult.total_score} <span className="text-base text-secondary font-normal font-data-mono">/ {activeQuestionsList.length * 5}</span>
              </h3>
              <p className="text-xs text-secondary mt-1">
                {examResult.package_title} · Waktu: {Math.round(examResult.time_spent_seconds / 60)} menit
              </p>
            </div>

            {/* Score Breakdown Cards */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 bg-surface-container-low border border-surface-border rounded text-center">
                <span className="block text-[11px] font-bold text-secondary font-label-caps">TWK</span>
                <span className="font-data-mono text-xl font-bold text-on-surface">
                  {examResult.score_twk}
                </span>
                <span className="block text-[10px] text-secondary">
                  PG: 65 ({examResult.score_twk >= 65 ? 'Lolos' : 'Gagal'})
                </span>
              </div>
              <div className="p-3 bg-surface-container-low border border-surface-border rounded text-center">
                <span className="block text-[11px] font-bold text-secondary font-label-caps">TIU</span>
                <span className="font-data-mono text-xl font-bold text-on-surface">
                  {examResult.score_tiu}
                </span>
                <span className="block text-[10px] text-secondary">
                  PG: 80 ({examResult.score_tiu >= 80 ? 'Lolos' : 'Gagal'})
                </span>
              </div>
              <div className="p-3 bg-surface-container-low border border-surface-border rounded text-center">
                <span className="block text-[11px] font-bold text-secondary font-label-caps">TKP</span>
                <span className="font-data-mono text-xl font-bold text-on-surface">
                  {examResult.score_tkp}
                </span>
                <span className="block text-[10px] text-secondary">
                  PG: 166 ({examResult.score_tkp >= 166 ? 'Lolos' : 'Gagal'})
                </span>
              </div>
            </div>

            {/* Weak Subtopics & Action */}
            {examResult.breakdown.weak_subtopics.length > 0 && (
              <div className="p-4 bg-surface-container-low border border-surface-border rounded space-y-2">
                <h4 className="font-headline-sm text-xs font-bold text-on-surface uppercase tracking-wider font-label-caps">
                  TOP TOPIC TO IMPROVE (MISTAKE BANK DIISI)
                </h4>
                <div className="space-y-1.5">
                  {examResult.breakdown.weak_subtopics.map((st, idx) => (
                    <div key={idx} className="flex justify-between text-xs items-center bg-white p-2 rounded border border-surface-border">
                      <span className="font-semibold text-on-surface">{st.category} — {st.name}</span>
                      <span className="font-data-mono font-bold text-status-warning">{st.accuracy}% akurasi</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-surface-border">
              {examResult.wrong_count > 0 ? (
                <button
                  onClick={() => navigate('/mistake-bank')}
                  className="px-4 py-2 bg-error-container text-error font-bold text-xs rounded hover:bg-error/20 flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">assignment_late</span>
                  <span>Drill Mistake Bank ({examResult.wrong_count} Soal)</span>
                </button>
              ) : (
                <div />
              )}

              <div className="flex gap-2">
                <button
                  onClick={() => navigate('/riwayat-ujian')}
                  className="px-4 py-2 border border-surface-border rounded text-xs font-bold hover:bg-surface-container"
                >
                  Lihat Riwayat
                </button>
                <button
                  onClick={() => navigate('/')}
                  className="px-4 py-2 bg-primary text-on-primary rounded text-xs font-bold hover:bg-surface-tint"
                >
                  Kembali ke Dashboard
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
