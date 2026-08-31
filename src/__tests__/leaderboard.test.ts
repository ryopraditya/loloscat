import { describe, it, expect } from 'vitest';
import { 
  getLeaderboardData, 
  saveLeaderboardEntry, 
  deleteLeaderboardEntry, 
  clearLeaderboardAndExamResults, 
  saveExamResult,
  getExamResults
} from '../lib/insforge';
import { INITIAL_MISTAKES, INITIAL_EXAM_RESULTS, INITIAL_PACKAGES, INITIAL_FLASHCARD_DECKS, BENCHMARK_LEADERBOARD_ENTRIES } from '../lib/mockData';

describe('Clean Database & Admin Data Cleanup Verification', () => {
  it('ensures all seed arrays default strictly to empty', () => {
    expect(INITIAL_PACKAGES).toEqual([]);
    expect(INITIAL_FLASHCARD_DECKS).toEqual([]);
    expect(INITIAL_MISTAKES).toEqual([]);
    expect(INITIAL_EXAM_RESULTS).toEqual([]);
    expect(BENCHMARK_LEADERBOARD_ENTRIES).toEqual([]);
  });

  it('allows adding real leaderboard entry and deleting single entry', async () => {
    const newEntry = await saveLeaderboardEntry({
      user_name: 'Bintang Ujian, S.Tr.IP',
      category: 'SKD',
      package_title: 'Simulasi SKD CPNS 2024 - Paket 1',
      score_twk: 140,
      score_tiu: 160,
      score_tkp: 210,
      total_score: 510,
      is_passed: true,
      time_spent_seconds: 4800,
      completed_at: new Date().toISOString(),
    });

    expect(newEntry.id).toBeDefined();
    let updatedLeaderboard = await getLeaderboardData();
    expect(updatedLeaderboard.some((e) => e.id === newEntry.id)).toBe(true);

    // Test deleting single entry
    await deleteLeaderboardEntry(newEntry.id);
    updatedLeaderboard = await getLeaderboardData();
    expect(updatedLeaderboard.some((e) => e.id === newEntry.id)).toBe(false);
  });

  it('allows admin to completely reset all leaderboard and exam results data', async () => {
    // Add exam result
    await saveExamResult({
      package_id: 'pkg-temp',
      package_title: 'Uji Coba CAT',
      category: 'SKD',
      score_twk: 100,
      score_tiu: 120,
      score_tkp: 180,
      total_score: 400,
      is_passed: true,
      breakdown: { 
        twk_correct: 20, 
        twk_total: 30, 
        tiu_correct: 25, 
        tiu_total: 35, 
        tkp_total: 45, 
        weak_subtopics: [] 
      },
      user_answers: {},
      time_spent_seconds: 3000,
      total_questions: 110,
      correct_count: 80,
      wrong_count: 30,
      completed_at: new Date().toISOString(),
    });

    let results = await getExamResults();
    expect(results.length).toBeGreaterThan(0);

    // Perform Admin Full Reset
    await clearLeaderboardAndExamResults();

    results = await getExamResults();
    const leaderboard = await getLeaderboardData();

    expect(results).toEqual([]);
    expect(leaderboard).toEqual([]);
  });
});
