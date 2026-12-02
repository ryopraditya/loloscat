import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { usePlatform } from '../context/PlatformContext';
import {
  AntiCheatState,
  ExamMode,
  ExamResult,
  PausedExamSession,
  Question,
  QuestionPackage,
  QuestionReportReason,
} from '../types';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { PostExamDebrief } from '../components/PostExamDebrief';
import { KartuPesertaCard } from '../components/tryout/KartuPesertaCard';
import { generateRandomTryoutPackage, getCuratedSkdTryoutPackages } from '../lib/localQuestionBank';
import { getSelectedFormationId } from '../lib/formations';
import {
  clearPausedExamSession,
  getPausedExamSession,
  savePausedExamSession,
  submitQuestionReport,
} from '../lib/backend';
import {
  MAX_FULLSCREEN_EXITS,
  MAX_TAB_SWITCHES,
  createInitialAntiCheatState,
  evaluateAntiCheatIntegrity,
} from '../lib/antiCheat';

export const SimulasiCAT: React.FC = () => {
  const { packages, results, activePackage, setActivePackage, submitExam } = useApp();
  const { user } = useAuth();
  const { appSettings } = usePlatform();
  const navigate = useNavigate();
  const location = useLocation();

  const curatedSkdPackages = useMemo(() => getCuratedSkdTryoutPackages(), []);
  const [fallbackPkg, setFallbackPkg] = useState<QuestionPackage>(() => getCuratedSkdTryoutPackages()[0]);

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

  // Pre-exam setup & modes
  const [examMode, setExamMode] = useState<ExamMode>('RANKED');
  const [startInFullscreen, setStartInFullscreen] = useState(true);
  const [shuffleOptions, setShuffleOptions] = useState(true);
  const [rulesAgreed, setRulesAgreed] = useState(false);

  // Resume per account state
  const [pausedSessionFound, setPausedSessionFound] = useState<PausedExamSession | null>(null);
  const isResumingRef = useRef(false);

  // Active exam state
  const [isStarted, setIsStarted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [sessionQuestions, setSessionQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [uncertainAnswers, setUncertainAnswers] = useState<Record<string, boolean>>({});
  const [bookmarkedQuestions, setBookmarkedQuestions] = useState<Record<string, boolean>>({});
  const [paletteFilter, setPaletteFilter] = useState<'ALL' | 'UNANSWERED' | 'UNCERTAIN' | 'BOOKMARKED'>('ALL');
  const [timeLeft, setTimeLeft] = useState<number>((currentPkg?.time_limit_minutes || 100) * 60);
  const [isFinished, setIsFinished] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modals & notifications
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showPauseConfirmModal, setShowPauseConfirmModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState<QuestionReportReason>('KUNCI_SALAH');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSentToast, setReportSentToast] = useState(false);
  const [showMobileNavigator, setShowMobileNavigator] = useState(false);
  const [zoomImageUrl, setZoomImageUrl] = useState<string | null>(null);
  const [examResult, setExamResult] = useState<ExamResult | null>(null);

  // Anti-cheat live monitoring
  const [antiCheatState, setAntiCheatState] = useState<AntiCheatState>(() =>
    createInitialAntiCheatState('RANKED', false)
  );
  const [antiCheatAlert, setAntiCheatAlert] = useState<string | null>(null);

  const activeQuestionsList = sessionQuestions.length > 0 ? sessionQuestions : questions;
  const currentQuestion: Question | undefined = activeQuestionsList[currentIndex];

  // Fullscreen helpers (non-blocking so slow/disallowed webview promises never freeze UI transitions)
  const requestBrowserFullscreen = useCallback(async (): Promise<boolean> => {
    try {
      const docEl = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void> | void;
      };
      if (document.fullscreenElement) {
        setIsFullscreen(true);
        return true;
      }
      const req = docEl.requestFullscreen
        ? docEl.requestFullscreen()
        : docEl.webkitRequestFullscreen
        ? docEl.webkitRequestFullscreen()
        : null;
      if (req && typeof (req as Promise<void>).then === 'function') {
        await Promise.race([
          (req as Promise<void>).catch(() => undefined),
          new Promise((resolve) => setTimeout(resolve, 180)),
        ]);
      }
      const activeFs = Boolean(document.fullscreenElement);
      setIsFullscreen(activeFs);
      return activeFs;
    } catch {
      // Some webviews or browsers disallow programmatic fullscreen cleanly
    }
    return Boolean(document.fullscreenElement);
  }, []);

  const exitBrowserFullscreen = useCallback(async () => {
    try {
      const doc = document as Document & { webkitExitFullscreen?: () => Promise<void> | void };
      if (document.fullscreenElement) {
        const ex = doc.exitFullscreen
          ? doc.exitFullscreen()
          : doc.webkitExitFullscreen
          ? doc.webkitExitFullscreen()
          : null;
        if (ex && typeof (ex as Promise<void>).then === 'function') {
          await Promise.race([
            (ex as Promise<void>).catch(() => undefined),
            new Promise((resolve) => setTimeout(resolve, 180)),
          ]);
        }
      }
    } catch {
      // ignore exit errors
    } finally {
      setIsFullscreen(false);
    }
  }, []);

  // Build snapshot object cleanly
  const buildPausedSnapshot = useCallback(
    (pausedFlag: boolean, overrideAntiCheat?: AntiCheatState): PausedExamSession | null => {
      if (!currentPkg || activeQuestionsList.length === 0) return null;
      const { questions: _q, ...meta } = currentPkg;
      return {
        id: `sess-${user?.id || 'guest'}`,
        userId: user?.id || 'guest',
        packageId: currentPkg.id,
        packageMeta: meta,
        questions: activeQuestionsList,
        currentIndex,
        userAnswers,
        uncertainAnswers,
        bookmarkedQuestions,
        timeLeftSeconds: timeLeft,
        examMode,
        antiCheatState: overrideAntiCheat || antiCheatState,
        isPaused: pausedFlag,
        updatedAt: new Date().toISOString(),
      };
    },
    [
      currentPkg,
      activeQuestionsList,
      user?.id,
      currentIndex,
      userAnswers,
      uncertainAnswers,
      bookmarkedQuestions,
      timeLeft,
      examMode,
      antiCheatState,
    ]
  );

  // Resume handler
  const handleResumeSession = useCallback(
    async (sess: PausedExamSession) => {
      isResumingRef.current = true;
      const restoredPkg: QuestionPackage = {
        ...sess.packageMeta,
        id: sess.packageId,
        questions: sess.questions,
      };
      setFallbackPkg(restoredPkg);
      setActivePackage(restoredPkg);
      setSessionQuestions(sess.questions);
      setCurrentIndex(Math.min(sess.currentIndex || 0, Math.max(0, sess.questions.length - 1)));
      setUserAnswers(sess.userAnswers || {});
      setUncertainAnswers(sess.uncertainAnswers || {});
      setBookmarkedQuestions(sess.bookmarkedQuestions || {});
      setTimeLeft(Math.max(10, sess.timeLeftSeconds || (restoredPkg.time_limit_minutes || 100) * 60));
      setExamMode(sess.examMode || 'FLEXIBLE');
      setAntiCheatState(sess.antiCheatState || createInitialAntiCheatState(sess.examMode || 'FLEXIBLE', false));
      setIsFinished(false);
      setIsPaused(false);
      setPausedSessionFound(null);
      setRulesAgreed(true);
      setIsStarted(true);

      if (startInFullscreen) {
        await requestBrowserFullscreen();
      }
      setTimeout(() => {
        isResumingRef.current = false;
      }, 100);
    },
    [requestBrowserFullscreen, setActivePackage, startInFullscreen]
  );

  // Check per-account saved session on mount / user switch
  useEffect(() => {
    let active = true;
    const loadSaved = async () => {
      const saved = await getPausedExamSession(user?.id);
      if (!active) return;
      setPausedSessionFound(saved);
      const params = new URLSearchParams(location.search);
      if (saved && params.get('resume') === '1' && !isStarted) {
        await handleResumeSession(saved);
      }
    };
    void loadSaved();
    return () => {
      active = false;
    };
  }, [user?.id, location.search]);

  // Reset exam state whenever package changes intentionally (not when resuming!)
  useEffect(() => {
    if (isResumingRef.current || isStarted) return;
    if (currentPkg) {
      setIsStarted(false);
      setIsPaused(false);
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

  // Periodic & interactive auto-save while active
  useEffect(() => {
    if (!isStarted || isFinished) return;
    const interval = setInterval(() => {
      const snap = buildPausedSnapshot(isPaused);
      if (snap) void savePausedExamSession(snap, user?.id);
    }, 15000);
    return () => clearInterval(interval);
  }, [isStarted, isFinished, isPaused, buildPausedSnapshot, user?.id]);

  // Save on accidental closure
  useEffect(() => {
    if (!isStarted || isFinished) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      const snap = buildPausedSnapshot(true);
      if (snap) void savePausedExamSession(snap, user?.id);
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isStarted, isFinished, buildPausedSnapshot, user?.id]);

  // Live Anti-Cheat: visibilitychange & fullscreenchange
  useEffect(() => {
    if (!isStarted || isFinished || isPaused) return;

    const triggerAlert = (msg: string) => {
      setAntiCheatAlert(msg);
      setTimeout(() => setAntiCheatAlert((curr) => (curr === msg ? null : curr)), 4500);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        setAntiCheatState((prev) => {
          const nextCount = prev.tabSwitchCount + 1;
          if (prev.mode === 'RANKED') {
            triggerAlert(
              `Peringatan Anti-Cheat: Terdeteksi pindah tab/aplikasi (${nextCount}/${MAX_TAB_SWITCHES}).`
            );
          }
          return {
            ...prev,
            tabSwitchCount: nextCount,
            events: [
              ...prev.events,
              {
                type: 'TAB_SWITCH',
                timestamp: new Date().toISOString(),
                detail: `Tab/window disembunyikan (${nextCount}x)`,
              },
            ],
          };
        });
      }
    };

    const handleFsChange = () => {
      const activeFs = Boolean(document.fullscreenElement);
      setIsFullscreen(activeFs);
      if (activeFs) {
        setAntiCheatState((prev) =>
          prev.wasFullscreenStarted ? prev : { ...prev, wasFullscreenStarted: true }
        );
      } else {
        setAntiCheatState((prev) => {
          if (!prev.wasFullscreenStarted) return prev;
          const nextFs = prev.fullscreenExitCount + 1;
          if (prev.mode === 'RANKED') {
            triggerAlert(
              `Keluar mode Layar Penuh (${nextFs}/${MAX_FULLSCREEN_EXITS}). Klik ikon layar penuh untuk fokus.`
            );
          }
          return {
            ...prev,
            fullscreenExitCount: nextFs,
            events: [
              ...prev.events,
              {
                type: 'FULLSCREEN_EXIT',
                timestamp: new Date().toISOString(),
                detail: `Keluar fullscreen (${nextFs}x)`,
              },
            ],
          };
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      document.removeEventListener('fullscreenchange', handleFsChange);
    };
  }, [isStarted, isFinished, isPaused]);

  const handleLoadQuickMode = (mode: 'SKD' | 'SKB') => {
    const pkg = generateRandomTryoutPackage(
      mode,
      mode === 'SKB' ? { formationId: getSelectedFormationId() } : undefined
    );
    setFallbackPkg(pkg);
    setActivePackage(pkg);
    setTimeLeft((pkg.time_limit_minutes || 100) * 60);
  };

  const handleSelectCuratedPkg = (pkg: QuestionPackage) => {
    setFallbackPkg(pkg);
    setActivePackage(pkg);
    setTimeLeft((pkg.time_limit_minutes || 100) * 60);
  };

  const handleStartExamSession = () => {
    if (!rulesAgreed) return;

    let finalQuestions = questions;
    if (shuffleOptions) {
      const letters = ['A', 'B', 'C', 'D', 'E'];
      finalQuestions = questions.map((q) => {
        // Keep A-E option order intact on image/figural items so letter labels inside SVG diagrams never desync
        if (q.image_url) return q;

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
    }

    if (startInFullscreen) {
      void requestBrowserFullscreen();
    }

    const initialAc = createInitialAntiCheatState(examMode, Boolean(document.fullscreenElement));
    setSessionQuestions(finalQuestions);
    setAntiCheatState(initialAc);
    setPausedSessionFound(null);
    setIsPaused(false);
    setIsFinished(false);
    setIsStarted(true);

    const { questions: _q, ...meta } = currentPkg;
    void savePausedExamSession(
      {
        id: `sess-${user?.id || 'guest'}`,
        userId: user?.id || 'guest',
        packageId: currentPkg.id,
        packageMeta: meta,
        questions: finalQuestions,
        currentIndex: 0,
        userAnswers: {},
        uncertainAnswers: {},
        bookmarkedQuestions: {},
        timeLeftSeconds: (currentPkg.time_limit_minutes || 100) * 60,
        examMode,
        antiCheatState: initialAc,
        isPaused: false,
        updatedAt: new Date().toISOString(),
      },
      user?.id
    );
  };

  const executePause = useCallback(async () => {
    setShowPauseConfirmModal(false);
    const updatedAc: AntiCheatState = {
      ...antiCheatState,
      pauseCount: antiCheatState.pauseCount + 1,
      events: [
        ...antiCheatState.events,
        {
          type: 'PAUSED',
          timestamp: new Date().toISOString(),
          detail: 'Sesi tryout dijeda sementara oleh peserta',
        },
      ],
    };
    setAntiCheatState(updatedAc);
    setIsPaused(true);
    const snap = buildPausedSnapshot(true, updatedAc);
    if (snap) {
      await savePausedExamSession(snap, user?.id);
    }
  }, [antiCheatState, buildPausedSnapshot, user?.id]);

  const handlePauseRequest = () => {
    if (examMode === 'RANKED' && antiCheatState.pauseCount === 0) {
      setShowPauseConfirmModal(true);
    } else {
      void executePause();
    }
  };

  const handleContinueFromPause = async () => {
    setIsPaused(false);
    if (startInFullscreen && !document.fullscreenElement) {
      await requestBrowserFullscreen();
    }
    const snap = buildPausedSnapshot(false);
    if (snap) void savePausedExamSession(snap, user?.id);
  };

  const handleSaveAndExitToDashboard = async () => {
    const snap = buildPausedSnapshot(true);
    if (snap) {
      await savePausedExamSession(snap, user?.id);
    }
    await exitBrowserFullscreen();
    navigate('/');
  };

  const handleFinishExam = useCallback(async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setShowConfirmModal(false);
    setShowMobileNavigator(false);
    setIsPaused(false);
    setIsFinished(true);
    await exitBrowserFullscreen();

    const durationTotal = (currentPkg?.time_limit_minutes || 100) * 60;
    const timeSpent = Math.max(1, durationTotal - timeLeft);

    // Pre-calculate raw score & evaluate Anti-Cheat Integrity
    const rawCorrectRatio = activeQuestionsList.reduce((acc, q) => {
      const ans = userAnswers[q.id];
      if (!ans) return acc;
      if (q.category === 'TKP') {
        const opt = q.options.find((o) => o.key === ans);
        return acc + (opt?.score || 0);
      }
      return acc + (ans === q.correct_answer ? 5 : 0);
    }, 0);

    const antiCheatReport = evaluateAntiCheatIntegrity(antiCheatState, {
      totalQuestions: activeQuestionsList.length,
      totalScore: rawCorrectRatio,
      timeSpentSeconds: timeSpent,
    });

    const pkgToSubmit = {
      ...currentPkg,
      questions: activeQuestionsList,
    };

    try {
      const result = await submitExam(
        pkgToSubmit,
        userAnswers,
        uncertainAnswers,
        timeSpent,
        antiCheatReport
      );
      await clearPausedExamSession(user?.id);
      setExamResult(result);
    } finally {
      setIsSubmitting(false);
    }
  }, [
    isSubmitting,
    exitBrowserFullscreen,
    currentPkg,
    timeLeft,
    activeQuestionsList,
    userAnswers,
    antiCheatState,
    submitExam,
    uncertainAnswers,
    user?.id,
  ]);

  // Timer countdown (pauses automatically when isPaused is true!)
  useEffect(() => {
    if (!isStarted || isFinished || isPaused || timeLeft <= 0) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          void handleFinishExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isStarted, isFinished, isPaused, timeLeft, handleFinishExam]);

  const formatTimer = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs
      .toString()
      .padStart(2, '0')}`;
  };

  const handleSelectOption = (key: string) => {
    if (!currentQuestion || isPaused) return;
    setUserAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: key,
    }));
  };

  const toggleUncertain = () => {
    if (!currentQuestion || isPaused) return;
    setUncertainAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: !prev[currentQuestion.id],
    }));
  };

  const toggleBookmark = () => {
    if (!currentQuestion || isPaused) return;
    setBookmarkedQuestions((prev) => ({
      ...prev,
      [currentQuestion.id]: !prev[currentQuestion.id],
    }));
  };

  const handleCopyBlock = (e: React.SyntheticEvent) => {
    if (examMode !== 'RANKED') return;
    e.preventDefault();
    setAntiCheatState((prev) => {
      const nextCount = prev.copyAttemptCount + 1;
      setAntiCheatAlert(
        `Anti-Cheat: Menyalin/klik kanan soal diblokir pada Mode Resmi (${nextCount}x).`
      );
      return {
        ...prev,
        copyAttemptCount: nextCount,
        events: [
          ...prev.events,
          {
            type: 'COPY_ATTEMPT',
            timestamp: new Date().toISOString(),
            detail: `Percobaan salin/contextmenu (${nextCount}x)`,
          },
        ],
      };
    });
  };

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

  // Keyboard navigation shortcuts & zoom Escape
  useEffect(() => {
    if (zoomImageUrl) {
      const onEsc = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setZoomImageUrl(null);
      };
      window.addEventListener('keydown', onEsc);
      return () => window.removeEventListener('keydown', onEsc);
    }
    if (!isStarted || isFinished || isPaused || showConfirmModal || showPauseConfirmModal || showReportModal) {
      return;
    }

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
  }, [
    isStarted,
    isFinished,
    isPaused,
    zoomImageUrl,
    showConfirmModal,
    showPauseConfirmModal,
    showReportModal,
    currentQuestion,
    currentIndex,
    activeQuestionsList.length,
  ]);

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
            <h3 className="text-lg font-bold text-on-surface">Belum Ada Soal pada Paket Terpilih</h3>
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

  // Pre-exam briefing lobby
  if (!isStarted) {
    const pgTwk = currentPkg.passing_grade_twk ?? appSettings.passing_grade_twk ?? 65;
    const pgTiu = currentPkg.passing_grade_tiu ?? appSettings.passing_grade_tiu ?? 80;
    const pgTkp = currentPkg.passing_grade_tkp ?? appSettings.passing_grade_tkp ?? 166;

    return (
      <div className="hero-sky-bg min-h-[calc(100vh-64px)] py-6 sm:py-10">
        <div className="max-w-[1160px] mx-auto px-3 sm:px-6 space-y-6">
          {/* Paused Session Banner */}
          {pausedSessionFound && (
            <div className="card-academic p-4 sm:p-5 border-2 border-sky-brand/35 bg-gradient-to-r from-[#EAF5FF] via-surface-container-lowest to-surface-container-lowest dark:from-[#152840] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-sky-brand text-white flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[22px]">pause_circle</span>
                </div>
                <div className="space-y-0.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-on-surface">Sesi Try Out Tertunda Ditemukan</span>
                    <span className="px-2 py-0.5 rounded-full bg-surface-container text-sky-brand font-bold text-[10px]">
                      {pausedSessionFound.examMode === 'RANKED' ? 'Mode Resmi (Terjeda)' : 'Mode Fleksibel'}
                    </span>
                  </div>
                  <p className="text-secondary">
                    <b className="text-on-surface">{pausedSessionFound.packageMeta.title}</b> ·{' '}
                    {Object.keys(pausedSessionFound.userAnswers || {}).length}/
                    {pausedSessionFound.questions.length} dijawab · Sisa waktu{' '}
                    <b className="font-data-mono text-sky-brand">
                      {formatTimer(pausedSessionFound.timeLeftSeconds)}
                    </b>
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleResumeSession(pausedSessionFound)}
                  className="btn-primary py-2 px-4 text-xs"
                >
                  <span className="material-symbols-outlined text-[16px]">play_arrow</span>
                  <span>Lanjutkan Sesi (Resume)</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await clearPausedExamSession(user?.id);
                    setPausedSessionFound(null);
                  }}
                  className="btn-secondary py-2 px-3.5 text-xs text-status-danger"
                >
                  Hapus Sesi
                </button>
              </div>
            </div>
          )}

          {/* Quick Mode Switcher */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-lowest border border-surface-border text-sky-brand text-xs font-semibold shadow-subtle">
                <span className="material-symbols-outlined text-[15px]">verified</span>
                <span>Simulasi CAT Standar BKN</span>
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface mt-2 break-words">
                {currentPkg.title}
              </h1>
              <p className="text-xs sm:text-sm text-secondary mt-1 max-w-2xl">
                {currentPkg.description ||
                  'Simulasi Ujian CAT CPNS dengan sistem penilaian, timer mundur otomatis, mode fokus fullscreen, dan proteksi anti-cheat.'}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              {curatedSkdPackages.map((cp, idx) => {
                const isSelected = currentPkg.id === cp.id;
                return (
                  <button
                    key={cp.id}
                    type="button"
                    onClick={() => handleSelectCuratedPkg(cp)}
                    className={`text-xs py-2 px-3 rounded-xl font-semibold border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-sky-brand text-white border-sky-brand shadow-subtle'
                        : 'bg-surface-container-lowest text-on-surface-variant border-surface-border hover:border-sky-brand/50'
                    }`}
                  >
                    Paket {idx + 1} (110)
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => handleLoadQuickMode('SKD')}
                className="btn-secondary text-xs py-2 px-3.5"
              >
                <span className="material-symbols-outlined text-[16px] text-sky-brand">shuffle</span>
                <span>Acak SKD</span>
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

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Left: Rules & Mode Selection */}
            <div className="lg:col-span-7 card-academic p-5 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-border pb-4">
                <h2 className="text-base sm:text-lg font-bold text-on-surface">
                  Pengaturan Mode &amp; Tata Tertib CAT
                </h2>
                <span className="px-3 py-1 rounded-full bg-tiu-soft text-sky-brand-dark text-xs font-bold tabular-nums whitespace-nowrap">
                  {questions.length} Soal · {currentPkg.time_limit_minutes || 100} Menit
                </span>
              </div>

              {/* Exam Mode Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => setExamMode('RANKED')}
                  className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer space-y-1.5 ${
                    examMode === 'RANKED'
                      ? 'border-sky-brand bg-tiu-soft/60 shadow-subtle'
                      : 'border-surface-border bg-surface-container-low hover:border-sky-brand/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-on-surface flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[18px] text-tkp">verified_user</span>
                      <span>Mode Resmi Leaderboard</span>
                    </span>
                    {examMode === 'RANKED' && (
                      <span className="px-2 py-0.5 rounded-full bg-tkp text-white text-[10px] font-bold">
                        Aktif
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-secondary leading-relaxed">
                    Anti-Cheat aktif (Fullscreen, deteksi pindah tab maks 3x, blokir copas, tanpa jeda). Skor terverifikasi masuk ke <b>Leaderboard</b>.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setExamMode('FLEXIBLE')}
                  className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer space-y-1.5 ${
                    examMode === 'FLEXIBLE'
                      ? 'border-sky-brand bg-tiu-soft/60 shadow-subtle'
                      : 'border-surface-border bg-surface-container-low hover:border-sky-brand/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-on-surface flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[18px] text-sky-brand">pause_circle</span>
                      <span>Mode Latihan Fleksibel</span>
                    </span>
                    {examMode === 'FLEXIBLE' && (
                      <span className="px-2 py-0.5 rounded-full bg-sky-brand text-white text-[10px] font-bold">
                        Aktif
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-secondary leading-relaxed">
                    Bebas <b>Jeda (Pause)</b> &amp; lanjutkan kapan saja antar perangkat per akun. Skor disimpan ke Riwayat &amp; Mistake Bank, tidak masuk Leaderboard.
                  </p>
                </button>
              </div>

              <ul className="space-y-2.5 text-xs sm:text-[13px] text-secondary leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-[18px] text-sky-brand shrink-0 mt-0.5">timer</span>
                  <span>Ujian berjalan dengan timer mundur otomatis dan progres tersimpan otomatis per akun.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-[18px] text-twk shrink-0 mt-0.5">check_circle</span>
                  <span>Soal <b>TWK, TIU, dan SKB</b> bernilai <b>+5</b> benar / <b>0</b> salah; <b>TKP</b> bernilai <b>1–5 poin</b>.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-[18px] text-tkp shrink-0 mt-0.5">shield</span>
                  <span>Skor <b>Leaderboard</b> memverifikasi integritas pengerjaan agar peringkat antar peserta tetap adil.</span>
                </li>
              </ul>

              {/* Passing Grade Chips */}
              <div className="grid grid-cols-3 gap-2.5 pt-1">
                <div className="p-3 rounded-xl bg-twk-soft/70 border border-twk/20 text-center">
                  <span className="text-[11px] font-bold text-twk block">PG TWK</span>
                  <span className="text-lg font-extrabold text-on-surface tabular-nums">{pgTwk}</span>
                </div>
                <div className="p-3 rounded-xl bg-tiu-soft/80 border border-tiu/20 text-center">
                  <span className="text-[11px] font-bold text-tiu block">PG TIU</span>
                  <span className="text-lg font-extrabold text-on-surface tabular-nums">{pgTiu}</span>
                </div>
                <div className="p-3 rounded-xl bg-tkp-soft/70 border border-tkp/20 text-center">
                  <span className="text-[11px] font-bold text-tkp block">PG TKP</span>
                  <span className="text-lg font-extrabold text-on-surface tabular-nums">{pgTkp}</span>
                </div>
              </div>

              {/* Checkboxes */}
              <div className="pt-4 border-t border-surface-border space-y-3">
                <label className="flex items-center gap-2.5 text-xs sm:text-[13px] text-on-surface cursor-pointer select-none font-medium">
                  <input
                    type="checkbox"
                    checked={startInFullscreen}
                    onChange={(e) => setStartInFullscreen(e.target.checked)}
                    className="text-sky-brand focus:ring-sky-brand h-4 w-4 rounded border-surface-border shrink-0"
                  />
                  <span>Buka otomatis dalam <b>Mode Layar Penuh (Fullscreen)</b> agar lebih fokus</span>
                </label>

                <label className="flex items-center gap-2.5 text-xs sm:text-[13px] text-on-surface cursor-pointer select-none font-medium">
                  <input
                    type="checkbox"
                    checked={shuffleOptions}
                    onChange={(e) => setShuffleOptions(e.target.checked)}
                    className="text-sky-brand focus:ring-sky-brand h-4 w-4 rounded border-surface-border shrink-0"
                  />
                  <span>Acak urutan pilihan jawaban (A–E) untuk melatih ketajaman analisis</span>
                </label>

                <label className="flex items-center gap-2.5 text-xs sm:text-[13px] text-on-surface cursor-pointer select-none font-semibold">
                  <input
                    type="checkbox"
                    checked={rulesAgreed}
                    onChange={(e) => setRulesAgreed(e.target.checked)}
                    className="text-sky-brand focus:ring-sky-brand h-4 w-4 rounded border-surface-border shrink-0"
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

  // Active CAT Exam Screen (Immersive Fullscreen-capable viewport: zero clipping on mobile & desktop!)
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

  const rankedViolated =
    examMode === 'RANKED' &&
    (antiCheatState.pauseCount > 0 ||
      antiCheatState.tabSwitchCount > MAX_TAB_SWITCHES ||
      antiCheatState.fullscreenExitCount > MAX_FULLSCREEN_EXITS);

  return (
    <div className="fixed inset-0 z-40 flex flex-col h-[100dvh] w-full bg-surface overflow-hidden">
      {/* Compact Single Top Bar */}
      <div className="px-3 sm:px-5 py-2 bg-surface-container-lowest border-b border-surface-border flex items-center justify-between gap-2 text-xs text-secondary shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-bold text-on-surface truncate max-w-[130px] sm:max-w-xs">
            {currentPkg.title}
          </span>
          <span
            className={`px-2 py-0.5 rounded-full border font-bold text-[10px] whitespace-nowrap inline-flex items-center gap-1 ${
              examMode === 'FLEXIBLE'
                ? 'bg-surface-container text-secondary border-surface-border'
                : rankedViolated
                ? 'bg-twk-soft text-status-danger border-status-danger/25'
                : antiCheatState.tabSwitchCount > 0
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-tkp-soft text-tkp border-tkp/25'
            }`}
            title="Status Proteksi Anti-Cheat"
          >
            <span className="material-symbols-outlined text-[13px]">
              {examMode === 'FLEXIBLE' ? 'pause_circle' : rankedViolated ? 'gpp_bad' : 'verified_user'}
            </span>
            <span className="hidden sm:inline">
              {examMode === 'FLEXIBLE'
                ? 'Mode Fleksibel'
                : rankedViolated
                ? 'Non-Leaderboard'
                : antiCheatState.tabSwitchCount > 0
                ? `Peringatan (${antiCheatState.tabSwitchCount}/${MAX_TAB_SWITCHES})`
                : 'Anti-Cheat Aktif'}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 tabular-nums shrink-0">
          <div
            className={`md:hidden px-2 py-1 rounded-lg font-bold inline-flex items-center gap-1 text-[11px] ${
              isTimerWarning ? 'bg-twk-soft text-status-danger animate-pulse' : 'bg-surface-container text-sky-brand-dark'
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">timer</span>
            <span>{formatTimer(timeLeft)}</span>
          </div>

          <span className="hidden lg:inline">Dijawab: <b className="text-tkp">{answeredCount}</b></span>
          <span className="hidden lg:inline">Ragu: <b className="text-sun">{uncertainCount}</b></span>
          <span className="hidden lg:inline">Kosong: <b className="text-secondary">{unansweredCount}</b></span>

          {/* Pause Button */}
          <button
            type="button"
            onClick={handlePauseRequest}
            className="px-2 sm:px-2.5 py-1 rounded-lg border border-surface-border bg-surface-container-low hover:bg-surface-container text-on-surface font-semibold inline-flex items-center gap-1 cursor-pointer"
            title="Jeda & Simpan Sesi"
          >
            <span className="material-symbols-outlined text-[15px] text-sky-brand">pause_circle</span>
            <span className="hidden sm:inline">Jeda</span>
          </button>

          {/* Fullscreen Toggle Button */}
          <button
            type="button"
            onClick={() => (isFullscreen ? void exitBrowserFullscreen() : void requestBrowserFullscreen())}
            className="p-1.5 rounded-lg border border-surface-border bg-surface-container-low hover:bg-surface-container text-on-surface cursor-pointer"
            title={isFullscreen ? 'Keluar Layar Penuh' : 'Masuk Layar Penuh'}
            aria-label="Toggle Layar Penuh"
          >
            <span className="material-symbols-outlined text-[16px]">
              {isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowMobileNavigator(true)}
            className="md:hidden px-2.5 py-1 bg-primary text-on-primary rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[14px]">grid_view</span>
            <span>No. {currentIndex + 1}</span>
          </button>
        </div>
      </div>

      {/* Anti-Cheat Live Warning Bar */}
      {antiCheatAlert && (
        <div className="px-3 sm:px-6 py-2 bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-100 text-[11px] sm:text-xs font-semibold flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="material-symbols-outlined text-[16px] shrink-0 text-amber-600">warning</span>
            <span className="truncate">{antiCheatAlert}</span>
          </div>
          {!isFullscreen && startInFullscreen && (
            <button
              type="button"
              onClick={() => {
                setAntiCheatAlert(null);
                void requestBrowserFullscreen();
              }}
              className="px-2.5 py-1 rounded-lg bg-amber-600 text-white text-[10.5px] font-bold shrink-0 cursor-pointer"
            >
              Layar Penuh
            </button>
          )}
        </div>
      )}

      {/* Main Content Split */}
      <div className="flex flex-1 min-h-0 overflow-hidden relative">
        {/* LEFT: Question & Options */}
        <div
          onCopy={handleCopyBlock}
          onCut={handleCopyBlock}
          onContextMenu={(e) => {
            if (examMode === 'RANKED') handleCopyBlock(e);
          }}
          className={`flex-1 min-w-0 overflow-y-auto overscroll-contain p-3 sm:p-6 md:p-8 space-y-4 sm:space-y-5 ${
            examMode === 'RANKED' ? 'select-none-exam' : ''
          }`}
        >
          <div className="max-w-3xl mx-auto space-y-4 sm:space-y-5">
            {/* Question Header & Stem */}
            <div className="card-academic p-4 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-2.5 border-b border-surface-border pb-3.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-sky-brand text-white font-bold text-sm flex items-center justify-center shrink-0 tabular-nums">
                    {currentIndex + 1}
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-bold text-on-surface flex items-center gap-1.5 flex-wrap">
                      <span className="whitespace-nowrap">Soal No. {currentIndex + 1}</span>
                      <span className="text-xs font-medium text-muted-text tabular-nums whitespace-nowrap">
                        dari {activeQuestionsList.length}
                      </span>
                    </h2>
                    <span className="text-[11px] text-secondary block truncate">
                      {currentQuestion.subtopic || currentQuestion.category}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`px-2.5 py-1 rounded-full border text-[10.5px] sm:text-[11px] font-bold whitespace-nowrap ${categoryChipClass}`}
                  >
                    <span className="sm:hidden">{currentQuestion.category}</span>
                    <span className="hidden sm:inline">
                      {currentQuestion.category === 'TWK' && 'Tes Wawasan Kebangsaan'}
                      {currentQuestion.category === 'TIU' && 'Tes Inteligensia Umum'}
                      {currentQuestion.category === 'TKP' && 'Tes Karakteristik Pribadi'}
                      {currentQuestion.category === 'SKB' && 'Seleksi Kompetensi Bidang'}
                    </span>
                  </span>

                  <button
                    type="button"
                    onClick={() => setShowReportModal(true)}
                    className="px-2.5 py-1 rounded-full border border-surface-border text-[10.5px] sm:text-[11px] font-semibold text-secondary hover:text-status-danger hover:border-status-danger/40 inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                    title="Laporkan kesalahan pada butir soal ini"
                  >
                    <span className="material-symbols-outlined text-[13px]">flag</span>
                    <span className="hidden sm:inline">Laporkan</span>
                  </button>
                </div>
              </div>

              {currentQuestion.image_url && (
                <div className="space-y-1.5 max-w-2xl">
                  <button
                    type="button"
                    onClick={() => setZoomImageUrl(currentQuestion.image_url!)}
                    className="w-full p-2 sm:p-3 bg-white border border-surface-border rounded-2xl shadow-subtle hover:border-sky-brand transition-colors cursor-zoom-in block group"
                    title="Ketuk untuk memperbesar gambar figural"
                  >
                    <img
                      src={currentQuestion.image_url}
                      alt="Ilustrasi Soal Figural"
                      className="w-full max-h-[360px] object-contain mx-auto rounded-lg"
                    />
                  </button>
                  <div className="flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => setZoomImageUrl(currentQuestion.image_url!)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-brand hover:underline cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[14px]">zoom_in</span>
                      <span>Perbesar Gambar</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="prose max-w-none text-sm sm:text-base text-on-surface leading-relaxed break-words">
                <MarkdownRenderer content={currentQuestion.text} />
              </div>
            </div>

            {/* Answer Options A - E */}
            <div className="space-y-2.5 sm:space-y-3 pb-4">
              {currentQuestion.options.map((opt) => {
                const isSelected = userAnswers[currentQuestion.id] === opt.key;
                return (
                  <label
                    key={opt.key}
                    onClick={() => handleSelectOption(opt.key)}
                    className={`flex items-start gap-3 p-3.5 sm:p-4 border rounded-2xl cursor-pointer transition-all duration-150 ${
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
                      className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl font-bold text-xs flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-sky-brand text-white'
                          : 'bg-surface-container text-on-surface-variant border border-surface-border'
                      }`}
                    >
                      {opt.key}
                    </span>
                    <div className="flex-1 min-w-0 pt-0.5 text-[13.5px] sm:text-[15px] text-on-surface leading-relaxed break-words">
                      <MarkdownRenderer content={opt.text} />
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT: Timer + Number Grid (Desktop) */}
        <aside className="w-72 lg:w-80 bg-surface-container-lowest border-l border-surface-border hidden md:flex flex-col shrink-0">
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

          <div className="px-3 py-2 border-b border-surface-border flex flex-wrap justify-center gap-3 text-[11px] text-secondary">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-tkp inline-block" /> Dijawab
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-sun inline-block" /> Ragu
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-surface-container-low border border-surface-border inline-block" /> Kosong
            </span>
          </div>

          <div className="p-4 flex-1 overflow-y-auto">
            <div className="grid grid-cols-5 gap-2">
              {activeQuestionsList.map((q, idx) => {
                if (!matchesPaletteFilter(q)) return null;
                const isAnswered = Boolean(userAnswers[q.id]);
                const isUncertain = Boolean(uncertainAnswers[q.id]);
                const isBookmarked = Boolean(bookmarkedQuestions[q.id]);
                const isCurrent = idx === currentIndex;

                let btnClass =
                  'bg-surface-container-low text-on-surface border-surface-border hover:border-sky-brand/50';
                if (isUncertain) btnClass = 'bg-sun text-[#5A3A00] border-sun font-bold';
                else if (isAnswered) btnClass = 'bg-tkp text-white border-tkp font-semibold';
                if (isCurrent) btnClass += ' ring-2 ring-offset-2 ring-sky-brand font-bold';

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

        {/* PAUSED OVERLAY (Masks question & pauses timer cleanly) */}
        {isPaused && (
          <div className="absolute inset-0 z-30 bg-[#0E1D31]/90 backdrop-blur-md flex items-center justify-center p-4">
            <div className="card-academic max-w-md w-full p-6 sm:p-7 text-center space-y-4 shadow-ticket">
              <div className="w-14 h-14 rounded-2xl bg-tiu-soft text-sky-brand mx-auto flex items-center justify-center">
                <span className="material-symbols-outlined text-3xl">pause_circle</span>
              </div>
              <div className="space-y-1">
                <h3 className="text-xl font-extrabold text-on-surface">Simulasi CAT Dijeda</h3>
                <p className="text-xs text-secondary leading-relaxed">
                  Timer dihentikan dan progres Anda ({answeredCount}/{activeQuestionsList.length} dijawab · sisa {formatTimer(timeLeft)}) telah tersimpan ke akun Anda.
                </p>
              </div>
              <div className="flex flex-col gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleContinueFromPause}
                  className="btn-primary w-full py-3 text-xs sm:text-sm"
                >
                  <span className="material-symbols-outlined text-[18px]">play_arrow</span>
                  <span>Lanjutkan Ujian Sekarang</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveAndExitToDashboard}
                  className="btn-secondary w-full py-2.5 text-xs sm:text-sm"
                >
                  <span className="material-symbols-outlined text-[17px]">save</span>
                  <span>Simpan &amp; Kembali ke Beranda</span>
                </button>
              </div>
            </div>
          </div>
        )}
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

      {/* ACTION FOOTER BAR (Never clipped on 360px phones or desktop) */}
      <footer className="min-h-[64px] pb-safe bg-surface-container-lowest border-t border-surface-border px-2.5 sm:px-6 py-2 flex items-center justify-between gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          disabled={currentIndex === 0}
          onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
          className="btn-secondary py-2 px-2.5 sm:px-3.5 text-xs sm:text-sm shrink-0"
          aria-label="Soal Sebelumnya"
        >
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          <span className="hidden sm:inline">Sebelumnya</span>
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <label className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 border border-sun bg-sun-soft text-[#5A3A00] text-xs sm:text-sm font-bold rounded-xl cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={Boolean(uncertainAnswers[currentQuestion.id])}
              onChange={toggleUncertain}
              className="text-sun focus:ring-sun border-sun h-3.5 w-3.5 sm:h-4 sm:w-4 rounded"
            />
            <span>Ragu</span>
          </label>

          <button
            type="button"
            onClick={toggleBookmark}
            className={`flex items-center gap-1 px-2.5 sm:px-3.5 py-2 border rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer shrink-0 ${
              bookmarkedQuestions[currentQuestion.id]
                ? 'bg-purple-100 text-purple-700 border-purple-300'
                : 'border-surface-border bg-surface-container-lowest text-secondary hover:text-purple-600'
            }`}
            title="Tandai Soal Sulit"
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
            className="btn-primary py-2 px-2.5 sm:px-4 text-xs sm:text-sm shrink-0"
            aria-label="Soal Selanjutnya"
          >
            <span className="hidden sm:inline">Selanjutnya</span>
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowConfirmModal(true)}
          className="px-3 sm:px-4 py-2 bg-status-danger hover:bg-red-700 text-white font-bold text-xs sm:text-sm rounded-xl transition-colors cursor-pointer shadow-subtle shrink-0 whitespace-nowrap"
        >
          Selesai
        </button>
      </footer>

      {/* PAUSE CONFIRMATION MODAL (RANKED MODE) */}
      {showPauseConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#12304D]/60 backdrop-blur-xs p-4">
          <div className="card-academic max-w-md w-full p-5 sm:p-6 space-y-4 shadow-ticket">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[24px]">pause_circle</span>
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-on-surface">Jeda Simulasi Mode Resmi?</h3>
                <p className="text-xs text-secondary">Konfirmasi perubahan status Leaderboard</p>
              </div>
            </div>

            <p className="text-xs text-secondary leading-relaxed">
              Anda dapat menjeda dan melanjutkan ujian ini nanti secara fleksibel. Namun sesuai aturan <b>Anti-Cheat</b>, menjeda sesi Mode Resmi akan membuat skor akhirnya <b>tidak dimasukkan ke Leaderboard Publik</b> (tetap tersimpan di Riwayat &amp; Mistake Bank Anda).
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowPauseConfirmModal(false)}
                className="btn-secondary text-xs py-2 px-4"
              >
                Lanjut Ujian
              </button>
              <button
                type="button"
                onClick={() => void executePause()}
                className="btn-primary text-xs py-2 px-4"
              >
                Ya, Jeda &amp; Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FINISH CONFIRMATION MODAL */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#12304D]/60 backdrop-blur-xs p-4">
          <div className="card-academic max-w-md w-full p-5 sm:p-6 space-y-5 shadow-ticket">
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
                {isSubmitting && (
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                )}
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
          <form onSubmit={handleSubmitQuestionReport} className="card-academic max-w-md w-full p-5 sm:p-6 space-y-4 shadow-ticket">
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

      {/* IMAGE ZOOM LIGHTBOX MODAL */}
      {zoomImageUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-xs p-3 sm:p-6"
          onClick={() => setZoomImageUrl(null)}
        >
          <div
            className="relative bg-white rounded-2xl p-3 sm:p-5 max-w-4xl w-full shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-sky-brand">image_search</span>
                <span>Tampilan Penuh Diagram Figural</span>
              </span>
              <button
                type="button"
                onClick={() => setZoomImageUrl(null)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
                <span>Tutup</span>
              </button>
            </div>
            <img
              src={zoomImageUrl}
              alt="Zoom Gambar Soal Figural"
              className="w-full max-h-[80vh] object-contain mx-auto rounded-lg"
            />
          </div>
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
