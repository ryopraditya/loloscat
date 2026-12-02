import { describe, it, expect, beforeEach } from 'vitest';
import {
  createInitialAntiCheatState,
  evaluateAntiCheatIntegrity,
  MAX_TAB_SWITCHES,
  MAX_FULLSCREEN_EXITS,
  MAX_COPY_ATTEMPTS,
} from '../lib/antiCheat';
import {
  authSignOut,
  clearPausedExamSession,
  getLeaderboardData,
  getPausedExamSession,
  saveExamResult,
  savePausedExamSession,
  safeClearStorage,
  safeGetItem,
  getSessionStorageKey,
} from '../lib/backend';
import { PausedExamSession } from '../types';

describe('Anti-Cheat Integrity & Per-Account Pause/Resume Suite', () => {
  beforeEach(() => {
    safeClearStorage();
  });

  it('verifies clean RANKED run and allows up to MAX_TAB_SWITCHES without disqualification', () => {
    const clean = createInitialAntiCheatState('RANKED', true);
    const reportClean = evaluateAntiCheatIntegrity(clean, {
      totalQuestions: 20,
      totalScore: 85,
      timeSpentSeconds: 600,
    });
    expect(reportClean.verified).toBe(true);
    expect(reportClean.leaderboardEligible).toBe(true);
    expect(reportClean.integrityScore).toBe(100);

    const minorWarn = { ...clean, tabSwitchCount: MAX_TAB_SWITCHES };
    const reportWarn = evaluateAntiCheatIntegrity(minorWarn, {
      totalQuestions: 20,
      totalScore: 85,
      timeSpentSeconds: 600,
    });
    expect(reportWarn.verified).toBe(true);
    expect(reportWarn.integrityScore).toBe(55);
  });

  it('disqualifies RANKED runs when paused, excessive tab/fullscreen/copy violations, or impossible speed occur', () => {
    const base = createInitialAntiCheatState('RANKED', true);

    const paused = evaluateAntiCheatIntegrity(
      { ...base, pauseCount: 1 },
      { totalQuestions: 20, totalScore: 90, timeSpentSeconds: 600 }
    );
    expect(paused.leaderboardEligible).toBe(false);
    expect(paused.disqualifiedReasons[0]).toContain('dijeda');

    const tooManyTabs = evaluateAntiCheatIntegrity(
      { ...base, tabSwitchCount: MAX_TAB_SWITCHES + 1 },
      { totalQuestions: 20, totalScore: 90, timeSpentSeconds: 600 }
    );
    expect(tooManyTabs.leaderboardEligible).toBe(false);

    const tooManyFs = evaluateAntiCheatIntegrity(
      { ...base, fullscreenExitCount: MAX_FULLSCREEN_EXITS + 1 },
      { totalQuestions: 20, totalScore: 90, timeSpentSeconds: 600 }
    );
    expect(tooManyFs.leaderboardEligible).toBe(false);

    const tooManyCopies = evaluateAntiCheatIntegrity(
      { ...base, copyAttemptCount: MAX_COPY_ATTEMPTS + 1 },
      { totalQuestions: 20, totalScore: 90, timeSpentSeconds: 600 }
    );
    expect(tooManyCopies.leaderboardEligible).toBe(false);

    const speedBot = evaluateAntiCheatIntegrity(base, {
      totalQuestions: 50,
      totalScore: 220,
      timeSpentSeconds: 30,
    });
    expect(speedBot.leaderboardEligible).toBe(false);
    expect(speedBot.disqualifiedReasons[0]).toContain('Durasi');
  });

  it('marks FLEXIBLE mode as non-leaderboard while keeping personal history eligible', () => {
    const flex = createInitialAntiCheatState('FLEXIBLE', false);
    const report = evaluateAntiCheatIntegrity(
      { ...flex, pauseCount: 2 },
      { totalQuestions: 10, totalScore: 45, timeSpentSeconds: 400 }
    );
    expect(report.mode).toBe('FLEXIBLE');
    expect(report.leaderboardEligible).toBe(false);
    expect(report.badgeLabel).toBe('Mode Fleksibel');
  });

  it('isolates paused tryout sessions per account and wipes them on signOut', async () => {
    const makeSession = (uid: string, title: string): PausedExamSession => ({
      id: `sess-${uid}`,
      userId: uid,
      packageId: 'pkg-1',
      packageMeta: {
        id: 'pkg-1',
        title,
        category: 'SKD',
        total_questions: 1,
        time_limit_minutes: 30,
      },
      questions: [
        {
          id: 'q-1',
          category: 'TWK',
          text: 'Soal Uji',
          options: [{ key: 'A', text: 'Benar' }],
          correct_answer: 'A',
        },
      ],
      currentIndex: 0,
      userAnswers: { 'q-1': 'A' },
      uncertainAnswers: {},
      bookmarkedQuestions: {},
      timeLeftSeconds: 1500,
      examMode: 'FLEXIBLE',
      antiCheatState: createInitialAntiCheatState('FLEXIBLE', false),
      isPaused: true,
      updatedAt: new Date().toISOString(),
    });

    await savePausedExamSession(makeSession('user-A', 'Paket Akun A'), 'user-A');
    await savePausedExamSession(makeSession('user-B', 'Paket Akun B'), 'user-B');

    const sessA = await getPausedExamSession('user-A');
    const sessB = await getPausedExamSession('user-B');
    expect(sessA?.packageMeta.title).toBe('Paket Akun A');
    expect(sessB?.packageMeta.title).toBe('Paket Akun B');

    await clearPausedExamSession('user-A');
    expect(await getPausedExamSession('user-A')).toBeNull();
    expect(await getPausedExamSession('user-B')).not.toBeNull();

    await authSignOut();
    expect(safeGetItem(getSessionStorageKey('user-B'))).toBeNull();
  });

  it('excludes FLEXIBLE / disqualified exam results from Leaderboard while keeping RANKED verified results', async () => {
    const verifiedReport = evaluateAntiCheatIntegrity(createInitialAntiCheatState('RANKED', true), {
      totalQuestions: 20,
      totalScore: 95,
      timeSpentSeconds: 900,
    });
    const flexReport = evaluateAntiCheatIntegrity(createInitialAntiCheatState('FLEXIBLE', false), {
      totalQuestions: 20,
      totalScore: 100,
      timeSpentSeconds: 900,
    });

    await saveExamResult({
      package_id: 'pkg-ranked',
      package_title: 'Try Out Resmi Verified',
      category: 'SKD',
      total_score: 410,
      score_twk: 100,
      score_tiu: 120,
      score_tkp: 190,
      is_passed: true,
      time_spent_seconds: 900,
      breakdown: { weak_subtopics: [], anticheat: verifiedReport },
    });

    await saveExamResult({
      package_id: 'pkg-flex',
      package_title: 'Try Out Mode Fleksibel',
      category: 'SKD',
      total_score: 500,
      score_twk: 150,
      score_tiu: 150,
      score_tkp: 200,
      is_passed: true,
      time_spent_seconds: 900,
      breakdown: { weak_subtopics: [], anticheat: flexReport },
    });

    const board = await getLeaderboardData();
    expect(board.some((e) => e.package_title === 'Try Out Resmi Verified')).toBe(true);
    expect(board.some((e) => e.package_title === 'Try Out Mode Fleksibel')).toBe(false);
  });
});
