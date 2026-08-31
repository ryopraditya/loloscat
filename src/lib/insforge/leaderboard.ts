import { LeaderboardEntry } from '../../types';
import { BENCHMARK_LEADERBOARD_ENTRIES } from '../mockData';
import { STORAGE_KEYS, getLocal, setLocal, safeSetItem } from './storageAdapter';
import { getExamResults, deleteExamResult } from './examResults';
import { getCurrentUser } from './auth';
import { getClient } from './client';

export async function getLeaderboardData(): Promise<LeaderboardEntry[]> {
  const userResults = await getExamResults();
  const currentUser = getCurrentUser();
  const storedCustomEntries = getLocal<LeaderboardEntry[]>(STORAGE_KEYS.LEADERBOARD, []);

  // Map user's actual exam results into Leaderboard entries
  const mappedUserEntries: LeaderboardEntry[] = userResults.map((res) => ({
    id: `lead-user-${res.id}`,
    user_id: res.user_id || currentUser?.id,
    user_name: currentUser?.name || 'Peserta Aktif (Anda)',
    user_avatar: currentUser?.name ? currentUser.name[0].toUpperCase() : 'U',
    user_role: currentUser?.role || 'PESERTA',
    package_id: res.package_id,
    package_title: res.package_title || 'Simulasi CAT CPNS',
    category: res.category,
    score_twk: res.score_twk,
    score_tiu: res.score_tiu,
    score_tkp: res.score_tkp,
    total_score: res.total_score,
    is_passed: res.is_passed,
    time_spent_seconds: res.time_spent_seconds,
    completed_at: res.completed_at,
  }));

  // Combine benchmark + custom + mapped user entries, ensuring unique IDs
  const combinedMap = new Map<string, LeaderboardEntry>();

  // Add benchmark entries
  for (const entry of BENCHMARK_LEADERBOARD_ENTRIES) {
    combinedMap.set(entry.id, entry);
  }

  // Add custom stored entries
  for (const entry of storedCustomEntries) {
    combinedMap.set(entry.id, entry);
  }

  // Add mapped user entries
  for (const entry of mappedUserEntries) {
    combinedMap.set(entry.id, entry);
  }

  const allEntries = Array.from(combinedMap.values());

  // Sort by total_score DESC, then time_spent_seconds ASC
  allEntries.sort((a, b) => {
    if (b.total_score !== a.total_score) {
      return b.total_score - a.total_score;
    }
    return a.time_spent_seconds - b.time_spent_seconds;
  });

  // Assign ranks
  return allEntries.map((item, index) => ({
    ...item,
    rank: index + 1,
  }));
}

export async function saveLeaderboardEntry(entry: Omit<LeaderboardEntry, 'id'>): Promise<LeaderboardEntry> {
  const newEntry: LeaderboardEntry = {
    ...entry,
    id: 'lead-custom-' + Math.random().toString(36).substring(2, 9),
  };
  const current = getLocal<LeaderboardEntry[]>(STORAGE_KEYS.LEADERBOARD, []);
  setLocal(STORAGE_KEYS.LEADERBOARD, [newEntry, ...current]);
  return newEntry;
}

export async function deleteLeaderboardEntry(entryId: string): Promise<void> {
  // If this entry was generated from an exam result (lead-user-{resId})
  if (entryId.startsWith('lead-user-')) {
    const resId = entryId.replace('lead-user-', '');
    await deleteExamResult(resId);
  }

  const current = getLocal<LeaderboardEntry[]>(STORAGE_KEYS.LEADERBOARD, []);
  const filtered = current.filter((e) => e.id !== entryId);
  setLocal(STORAGE_KEYS.LEADERBOARD, filtered);
}

export async function clearLeaderboardAndExamResults(): Promise<void> {
  setLocal(STORAGE_KEYS.LEADERBOARD, []);
  setLocal(STORAGE_KEYS.RESULTS, []);

  const client = getClient();
  if (client) {
    try {
      await client.database
        .from('exam_results')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000');
    } catch (err) {
      console.warn('Insforge DB clearLeaderboardAndExamResults error', err);
    }
  }
}

export async function clearDuelStats(): Promise<void> {
  setLocal(STORAGE_KEYS.DUEL_STATS, []);
  safeSetItem('loloscat_duel_mmr', '750');
}
