import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { 
  QuestionPackage, 
  ExamResult, 
  MistakeItem, 
  FlashcardDeck, 
  Question,
  UserRole,
  AntiCheatReport
} from '../types';
import { 
  getQuestionPackages, 
  getExamResults, 
  getMistakeBank, 
  getFlashcardDecks,
  saveExamResult,
  saveLeaderboardEntry,
  recordMistakes,
  resolveMistakeItem,
  updateMistakeItem,
  updateFlashcardRating,
  saveQuestionPackageWithQuestions,
  isVerifiedAdmin,
  updateQuestionPackage as updateQuestionPackageInDb,
  deleteQuestionPackage as deleteQuestionPackageInDb,
  updateQuestion as updateQuestionInDb,
  deleteQuestion as deleteQuestionInDb,
  createQuestion as createQuestionInDb,
  clearLeaderboardAndExamResults,
  deleteExamResult as deleteExamResultInDb,
  deleteLeaderboardEntry as deleteLeaderboardEntryInDb,
  clearDuelStats,
} from '../lib/backend';
import { calculateExamScore } from '../lib/scoring';
import { calculateSM2, FlashcardRating } from '../lib/spacedRepetition';

import { useAuth } from './AuthContext';

interface AppContextType {
  packages: QuestionPackage[];
  results: ExamResult[];
  mistakes: MistakeItem[];
  decks: FlashcardDeck[];
  isLoading: boolean;
  activePackage: QuestionPackage | null;
  userRole: UserRole;
  setActivePackage: (pkg: QuestionPackage | null) => void;
  refreshData: () => Promise<void>;
  submitExam: (
    pkg: QuestionPackage,
    userAnswers: Record<string, string>,
    uncertainAnswers: Record<string, boolean>,
    timeSpentSeconds: number,
    antiCheat?: AntiCheatReport
  ) => Promise<ExamResult>;
  resolveMistake: (mistakeId: string) => Promise<void>;
  updateMistake: (
    mistakeId: string,
    patch: Partial<Pick<MistakeItem, 'is_resolved' | 'mistake_reason' | 'notes'>>
  ) => Promise<void>;
  rateFlashcard: (deckId: string, cardId: string, rating: FlashcardRating) => Promise<void>;
  importPackage: (
    pkg: Omit<QuestionPackage, 'id'>, 
    questions: Omit<Question, 'id' | 'package_id'>[]
  ) => Promise<QuestionPackage>;
  updatePackage: (packageId: string, updates: Partial<QuestionPackage>) => Promise<void>;
  deletePackage: (packageId: string) => Promise<void>;
  updateQuestion: (questionId: string, updates: Partial<Question>) => Promise<void>;
  deleteQuestion: (questionId: string) => Promise<void>;
  createQuestion: (packageId: string, q: Omit<Question, 'id' | 'package_id'>) => Promise<Question>;
  clearAllResultsAndLeaderboard: () => Promise<void>;
  deleteResult: (resultId: string) => Promise<void>;
  deleteLeaderboardItem: (entryId: string) => Promise<void>;
  clearDuelHistory: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [packages, setPackages] = useState<QuestionPackage[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [mistakes, setMistakes] = useState<MistakeItem[]>([]);
  const [decks, setDecks] = useState<FlashcardDeck[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activePackage, setActivePackage] = useState<QuestionPackage | null>(null);
  const userRole: UserRole = isVerifiedAdmin(user) ? 'ADMIN' : 'PESERTA';

  const refreshData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [pkgs, res, mst, dks] = await Promise.all([
        getQuestionPackages(),
        getExamResults(),
        getMistakeBank(),
        getFlashcardDecks(),
      ]);
      setPackages(pkgs);
      setResults(res);
      setMistakes(mst);
      setDecks(dks);

      setActivePackage((prev) => {
        if (prev) {
          const found = pkgs.find((p) => p.id === prev.id || p.title === prev.title);
          if (found && found.questions && found.questions.length > 0) {
            return found;
          }
          return prev;
        }
        return pkgs.find((p) => p.questions && p.questions.length > 0) || pkgs[0] || null;
      });
    } catch (err) {
      console.error('Error refreshing app data:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) {
      // Clear in-memory user state immediately on logout so no prior session data lingers
      setPackages([]);
      setResults([]);
      setMistakes([]);
      setDecks([]);
      setActivePackage(null);
    }
    refreshData();
  }, [user?.id, refreshData]);

  const submitExam = useCallback(async (
    pkg: QuestionPackage,
    userAnswers: Record<string, string>,
    uncertainAnswers: Record<string, boolean>,
    timeSpentSeconds: number,
    antiCheat?: AntiCheatReport
  ): Promise<ExamResult> => {
    const scoreResult = calculateExamScore({
      pkg,
      userAnswers,
      uncertainAnswers,
      timeSpentSeconds,
    });

    const result = await saveExamResult({
      package_id: pkg.id,
      package_title: pkg.title,
      category: pkg.category,
      total_score: scoreResult.totalScore,
      score_twk: scoreResult.scoreTwk,
      score_tiu: scoreResult.scoreTiu,
      score_tkp: scoreResult.scoreTkp,
      is_passed: scoreResult.isPassed,
      correct_count: scoreResult.correctCount,
      wrong_count: scoreResult.wrongCount,
      total_questions: scoreResult.totalQuestions,
      time_spent_seconds: timeSpentSeconds,
      user_answers: userAnswers,
      uncertain_answers: uncertainAnswers,
      completed_at: new Date().toISOString(),
      breakdown: {
        twk_correct: scoreResult.twkCorrect,
        twk_total: scoreResult.twkTotal,
        tiu_correct: scoreResult.tiuCorrect,
        tiu_total: scoreResult.tiuTotal,
        tkp_total: scoreResult.tkpTotal,
        weak_subtopics: scoreResult.weakSubtopics,
        ...(antiCheat ? { anticheat: antiCheat } : {}),
      },
    });

    if (antiCheat && antiCheat.leaderboardEligible && user?.id && !user.id.startsWith('usr-')) {
      try {
        await saveLeaderboardEntry({
          user_id: user.id,
          user_name: user.name || 'Peserta CAT',
          user_avatar: user.name ? user.name[0].toUpperCase() : 'P',
          user_role: userRole,
          package_id: pkg.id,
          package_title: pkg.title,
          category: pkg.category,
          score_twk: scoreResult.scoreTwk,
          score_tiu: scoreResult.scoreTiu,
          score_tkp: scoreResult.scoreTkp,
          total_score: scoreResult.totalScore,
          is_passed: scoreResult.isPassed,
          time_spent_seconds: timeSpentSeconds,
          completed_at: result.completed_at || new Date().toISOString(),
          anticheat_verified: antiCheat.verified,
          integrity_score: antiCheat.integrityScore,
          tab_switch_count: antiCheat.tabSwitchCount,
          fullscreen_exit_count: antiCheat.fullscreenExitCount,
          pause_count: antiCheat.pauseCount,
        });
      } catch (err) {
        console.warn('Leaderboard publish skipped:', err);
      }
    }

    if (scoreResult.wrongQuestions.length > 0) {
      await recordMistakes(scoreResult.wrongQuestions);
    }

    await refreshData();
    return result;
  }, [refreshData, user?.id, user?.name, userRole]);

  const resolveMistake = useCallback(async (mistakeId: string) => {
    // Optimistic update
    setMistakes((prev) =>
      prev.map((m) =>
        m.id === mistakeId
          ? { ...m, is_resolved: true, resolved_at: new Date().toISOString() }
          : m
      )
    );
    await resolveMistakeItem(mistakeId);
  }, []);

  const updateMistake = useCallback(async (
    mistakeId: string,
    patch: Partial<Pick<MistakeItem, 'is_resolved' | 'mistake_reason' | 'notes'>>
  ) => {
    setMistakes((prev) =>
      prev.map((m) =>
        m.id === mistakeId
          ? {
              ...m,
              ...patch,
              ...(patch.is_resolved !== undefined
                ? { resolved_at: patch.is_resolved ? new Date().toISOString() : null }
                : {}),
            }
          : m
      )
    );
    await updateMistakeItem(mistakeId, patch);
  }, []);

  const rateFlashcard = useCallback(async (
    deckId: string,
    cardId: string,
    rating: FlashcardRating
  ) => {
    // Optimistic update using pure SM-2 calculation
    setDecks((prevDecks) => {
      return prevDecks.map((deck) => {
        if (deck.id !== deckId || !deck.cards) return deck;
        const targetCard = deck.cards.find((c) => c.id === cardId);
        if (!targetCard) return deck;

        const { updatedCard, updatedDeckMasteryPercentage } = calculateSM2(
          targetCard,
          rating,
          deck.cards
        );

        return {
          ...deck,
          mastery_percentage: updatedDeckMasteryPercentage,
          cards: deck.cards.map((c) => (c.id === cardId ? updatedCard : c)),
        };
      });
    });

    await updateFlashcardRating(deckId, cardId, rating);
  }, []);

  const importPackage = useCallback(async (
    pkg: Omit<QuestionPackage, 'id'>,
    questions: Omit<Question, 'id' | 'package_id'>[]
  ) => {
    const created = await saveQuestionPackageWithQuestions(pkg, questions);
    setActivePackage(created);
    await refreshData();
    return created;
  }, [refreshData]);

  const updatePackage = useCallback(async (packageId: string, updates: Partial<QuestionPackage>) => {
    await updateQuestionPackageInDb(packageId, updates);
    await refreshData();
  }, [refreshData]);

  const deletePackage = useCallback(async (packageId: string) => {
    await deleteQuestionPackageInDb(packageId);
    setActivePackage((prev) => (prev?.id === packageId ? null : prev));
    await refreshData();
  }, [refreshData]);

  const updateQuestion = useCallback(async (questionId: string, updates: Partial<Question>) => {
    await updateQuestionInDb(questionId, updates);
    await refreshData();
  }, [refreshData]);

  const deleteQuestion = useCallback(async (questionId: string) => {
    await deleteQuestionInDb(questionId);
    await refreshData();
  }, [refreshData]);

  const createQuestion = useCallback(async (packageId: string, q: Omit<Question, 'id' | 'package_id'>) => {
    const created = await createQuestionInDb(packageId, q);
    await refreshData();
    return created;
  }, [refreshData]);

  const clearAllResultsAndLeaderboard = useCallback(async () => {
    await clearLeaderboardAndExamResults();
    await refreshData();
  }, [refreshData]);

  const deleteResult = useCallback(async (resultId: string) => {
    await deleteExamResultInDb(resultId);
    await refreshData();
  }, [refreshData]);

  const deleteLeaderboardItem = useCallback(async (entryId: string) => {
    await deleteLeaderboardEntryInDb(entryId);
    await refreshData();
  }, [refreshData]);

  const clearDuelHistory = useCallback(async () => {
    await clearDuelStats();
  }, []);

  const contextValue = useMemo<AppContextType>(() => ({
    packages,
    results,
    mistakes,
    decks,
    isLoading,
    activePackage,
    userRole,
    setActivePackage,
    refreshData,
    submitExam,
    resolveMistake,
    updateMistake,
    rateFlashcard,
    importPackage,
    updatePackage,
    deletePackage,
    updateQuestion,
    deleteQuestion,
    createQuestion,
    clearAllResultsAndLeaderboard,
    deleteResult,
    deleteLeaderboardItem,
    clearDuelHistory,
  }), [
    packages,
    results,
    mistakes,
    decks,
    isLoading,
    activePackage,
    userRole,
    setActivePackage,
    refreshData,
    submitExam,
    resolveMistake,
    updateMistake,
    rateFlashcard,
    importPackage,
    updatePackage,
    deletePackage,
    updateQuestion,
    deleteQuestion,
    createQuestion,
    clearAllResultsAndLeaderboard,
    deleteResult,
    deleteLeaderboardItem,
    clearDuelHistory,
  ]);

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
