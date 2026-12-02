import { Question, QuestionPackage, ExamResult, SubtopicStat } from '../types';

export interface ScoringInput {
  pkg: QuestionPackage;
  userAnswers: Record<string, string>;
  uncertainAnswers: Record<string, boolean>;
  timeSpentSeconds: number;
}

export interface CalculatedExamScore {
  totalScore: number;
  scoreTwk: number;
  scoreTiu: number;
  scoreTkp: number;
  scoreSkb: number;
  isPassed: boolean;
  correctCount: number;
  wrongCount: number;
  totalQuestions: number;
  twkCorrect: number;
  twkTotal: number;
  tiuCorrect: number;
  tiuTotal: number;
  tkpTotal: number;
  skbCorrect: number;
  skbTotal: number;
  weakSubtopics: SubtopicStat[];
  wrongQuestions: { question: Question; userAnswer: string }[];
}

/**
 * Pure mathematical scoring engine for CAT exams.
 * Accurately handles BKN scoring formulas for SKD, SKB, and Drill categories.
 */
export function calculateExamScore(input: ScoringInput): CalculatedExamScore {
  const { pkg, userAnswers } = input;
  const questions = pkg.questions || [];

  let scoreTwk = 0;
  let scoreTiu = 0;
  let scoreTkp = 0;
  let scoreSkb = 0;

  let twkCorrect = 0;
  let twkTotal = 0;
  let tiuCorrect = 0;
  let tiuTotal = 0;
  let tkpTotal = 0;
  let skbCorrect = 0;
  let skbTotal = 0;

  let correctCount = 0;
  let wrongCount = 0;

  const wrongQuestions: { question: Question; userAnswer: string }[] = [];
  const subtopicStats: Record<string, { total: number; correct: number; category: any }> = {};

  questions.forEach((q) => {
    const userAns = userAnswers[q.id];
    const opt = q.options?.find((o) => o.key === userAns);
    const isCorrect = Boolean(userAns && userAns === q.correct_answer);

    const subtopicKey = q.subtopic || 'Umum';
    if (!subtopicStats[subtopicKey]) {
      subtopicStats[subtopicKey] = { total: 0, correct: 0, category: q.category };
    }
    subtopicStats[subtopicKey].total += 1;

    if (q.category === 'TKP') {
      tkpTotal += 1;
      // TKP: Options have scores from 1 to 5 points. Unanswered gets 0.
      let pts = 0;
      if (userAns && opt) {
        pts = opt.score !== undefined ? opt.score : (isCorrect ? 5 : 1);
      }
      scoreTkp += pts;

      if (pts === 5) {
        correctCount += 1;
        subtopicStats[subtopicKey].correct += 1;
      } else {
        wrongCount += 1;
        wrongQuestions.push({ question: q, userAnswer: userAns || '-' });
      }
    } else if (q.category === 'TWK') {
      twkTotal += 1;
      if (isCorrect) {
        scoreTwk += 5;
        correctCount += 1;
        twkCorrect += 1;
        subtopicStats[subtopicKey].correct += 1;
      } else {
        wrongCount += 1;
        wrongQuestions.push({ question: q, userAnswer: userAns || '-' });
      }
    } else if (q.category === 'TIU') {
      tiuTotal += 1;
      if (isCorrect) {
        scoreTiu += 5;
        correctCount += 1;
        tiuCorrect += 1;
        subtopicStats[subtopicKey].correct += 1;
      } else {
        wrongCount += 1;
        wrongQuestions.push({ question: q, userAnswer: userAns || '-' });
      }
    } else {
      // SKB (e.g. SKB Statistisi Ahli Pertama BPS or other technical formations)
      skbTotal += 1;
      if (isCorrect) {
        scoreSkb += 5;
        correctCount += 1;
        skbCorrect += 1;
        subtopicStats[subtopicKey].correct += 1;
      } else {
        wrongCount += 1;
        wrongQuestions.push({ question: q, userAnswer: userAns || '-' });
      }
    }
  });

  const totalScore = scoreTwk + scoreTiu + scoreTkp + scoreSkb;

  // Passing Grade Decision Strategy
  let defaultTwk = 65;
  let defaultTiu = 80;
  let defaultTkp = 166;
  let defaultSkbPct = 65;
  try {
    if (typeof localStorage !== 'undefined') {
      const rawSettings = localStorage.getItem('loloscat_app_settings');
      if (rawSettings) {
        const parsed = JSON.parse(rawSettings);
        if (typeof parsed.passing_grade_twk === 'number') defaultTwk = parsed.passing_grade_twk;
        if (typeof parsed.passing_grade_tiu === 'number') defaultTiu = parsed.passing_grade_tiu;
        if (typeof parsed.passing_grade_tkp === 'number') defaultTkp = parsed.passing_grade_tkp;
        if (typeof parsed.passing_grade_skb_pct === 'number') defaultSkbPct = parsed.passing_grade_skb_pct;
      }
    }
  } catch {}

  let isPassed = false;
  if (pkg.category === 'SKD' || (!pkg.category && tkpTotal > 0 && tiuTotal > 0 && twkTotal > 0)) {
    const minTwk = pkg.passing_grade_twk !== undefined ? pkg.passing_grade_twk : defaultTwk;
    const minTiu = pkg.passing_grade_tiu !== undefined ? pkg.passing_grade_tiu : defaultTiu;
    const minTkp = pkg.passing_grade_tkp !== undefined ? pkg.passing_grade_tkp : defaultTkp;
    isPassed = scoreTwk >= minTwk && scoreTiu >= minTiu && scoreTkp >= minTkp;
  } else if (pkg.category === 'SKB' || (pkg.category as string).startsWith('SKB') || skbTotal > 0) {
    // SKB: Passing evaluated based on SKB percentage threshold (default 65%)
    const minSkbScore = (skbTotal * 5) * (defaultSkbPct / 100);
    isPassed = scoreSkb >= minSkbScore;
  } else {
    // Generic / Drill: Overall accuracy >= 65%
    const totalPossible = questions.length * 5;
    isPassed = totalPossible > 0 ? (totalScore / totalPossible) >= 0.65 : false;
  }

  const weakSubtopics: SubtopicStat[] = Object.entries(subtopicStats)
    .map(([name, stats]) => ({
      name,
      category: stats.category,
      accuracy: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0,
    }))
    .filter((st) => st.accuracy < 70)
    .sort((a, b) => a.accuracy - b.accuracy);

  return {
    totalScore,
    scoreTwk,
    scoreTiu,
    scoreTkp,
    scoreSkb,
    isPassed,
    correctCount,
    wrongCount,
    totalQuestions: questions.length,
    twkCorrect,
    twkTotal,
    tiuCorrect,
    tiuTotal,
    tkpTotal,
    skbCorrect,
    skbTotal,
    weakSubtopics,
    wrongQuestions,
  };
}
