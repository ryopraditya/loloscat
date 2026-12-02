import { AntiCheatReport, AntiCheatState, ExamMode } from '../types';

export const MAX_TAB_SWITCHES = 3;
export const MAX_FULLSCREEN_EXITS = 3;
export const MAX_COPY_ATTEMPTS = 2;
export const MIN_AVG_SECONDS_PER_QUESTION = 3;

export function createInitialAntiCheatState(
  mode: ExamMode,
  wasFullscreenStarted: boolean
): AntiCheatState {
  return {
    mode,
    wasFullscreenStarted,
    tabSwitchCount: 0,
    fullscreenExitCount: 0,
    copyAttemptCount: 0,
    pauseCount: 0,
    events: [],
  };
}

export function evaluateAntiCheatIntegrity(
  state: AntiCheatState,
  metrics: { totalQuestions: number; totalScore: number; timeSpentSeconds: number }
): AntiCheatReport {
  const { totalQuestions, totalScore, timeSpentSeconds } = metrics;
  const safeTotalQ = Math.max(1, totalQuestions);
  const avgSecondsPerQuestion = Math.round((Math.max(0, timeSpentSeconds) / safeTotalQ) * 10) / 10;

  let integrityScore = 100;
  integrityScore -= state.tabSwitchCount * 15;
  integrityScore -= state.fullscreenExitCount * 10;
  integrityScore -= state.copyAttemptCount * 15;
  if (state.mode === 'RANKED') {
    integrityScore -= state.pauseCount * 30;
  }
  integrityScore = Math.max(0, Math.min(100, integrityScore));

  const disqualifiedReasons: string[] = [];

  if (state.mode === 'FLEXIBLE') {
    disqualifiedReasons.push(
      'Mode Latihan Fleksibel: skor hanya disimpan ke riwayat pribadi (tidak masuk Leaderboard).'
    );
  } else {
    if (state.pauseCount > 0) {
      disqualifiedReasons.push(`Ujian sempat dijeda (${state.pauseCount}x)`);
    }
    if (state.tabSwitchCount > MAX_TAB_SWITCHES) {
      disqualifiedReasons.push(
        `Terdeteksi keluar tab/aplikasi ${state.tabSwitchCount}x (maks ${MAX_TAB_SWITCHES}x)`
      );
    }
    if (state.fullscreenExitCount > MAX_FULLSCREEN_EXITS) {
      disqualifiedReasons.push(
        `Keluar layar penuh ${state.fullscreenExitCount}x (maks ${MAX_FULLSCREEN_EXITS}x)`
      );
    }
    if (state.copyAttemptCount > MAX_COPY_ATTEMPTS) {
      disqualifiedReasons.push(
        `Percobaan salin/klik kanan soal ${state.copyAttemptCount}x (maks ${MAX_COPY_ATTEMPTS}x)`
      );
    }
    if (
      totalQuestions >= 10 &&
      totalScore >= 100 &&
      timeSpentSeconds > 0 &&
      timeSpentSeconds / totalQuestions < MIN_AVG_SECONDS_PER_QUESTION
    ) {
      disqualifiedReasons.push(
        `Durasi pengerjaan tidak wajar (${avgSecondsPerQuestion} detik/soal)`
      );
    }
  }

  const leaderboardEligible = state.mode === 'RANKED' && disqualifiedReasons.length === 0;
  const verified = leaderboardEligible;
  const badgeLabel = verified
    ? 'Terverifikasi Anti-Cheat'
    : state.mode === 'FLEXIBLE'
    ? 'Mode Fleksibel'
    : 'Tidak Masuk Leaderboard';

  return {
    mode: state.mode,
    verified,
    leaderboardEligible,
    integrityScore,
    tabSwitchCount: state.tabSwitchCount,
    fullscreenExitCount: state.fullscreenExitCount,
    copyAttemptCount: state.copyAttemptCount,
    pauseCount: state.pauseCount,
    avgSecondsPerQuestion,
    disqualifiedReasons,
    badgeLabel,
  };
}
