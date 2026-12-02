import { LeaderboardEntry } from '../../types';
import { BENCHMARK_LEADERBOARD_ENTRIES } from '../mockData';
import { STORAGE_KEYS, getLocal, setLocal, safeSetItem } from './storageAdapter';
import { getExamResults, deleteExamResult } from './examResults';
import { getCurrentUser } from './auth';
import { supabase } from '../supabase';

async function getActiveUserId(): Promise<string | null> {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session?.user?.id || null;
  } catch {
    return null;
  }
}

export async function getLeaderboardData(): Promise<LeaderboardEntry[]> {
  const userResults = await getExamResults();
  const currentUser = getCurrentUser();
  const storedCustomEntries = getLocal<LeaderboardEntry[]>(STORAGE_KEYS.LEADERBOARD, []);

  let remoteEntries: LeaderboardEntry[] = [];
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('leaderboard_entries')
        .select('*')
        .order('total_score', { ascending: false });
      if (!error && data) {
        remoteEntries = data as LeaderboardEntry[];
      }
    } catch (err) {
      console.warn('Supabase getLeaderboardData error, using local fallback:', err);
    }
  }

  const mappedUserEntries: LeaderboardEntry[] = userResults
    .filter((res) => {
      const ac = res.breakdown?.anticheat;
      return !ac || ac.leaderboardEligible === true;
    })
    .map((res) => ({
      id: `lead-user-${res.id}`,
      user_id: res.user_id || currentUser?.id,
      user_name: currentUser?.name || 'Peserta Aktif (Anda)',
      user_avatar: currentUser?.name ? currentUser.name[0].toUpperCase() : 'U',
      user_role: currentUser?.role || 'PESERTA',
      package_id: res.package_id,
      package_title: res.package_title || 'Simulasi CAT CPNS',
      category: res.category || 'SKD',
      score_twk: res.score_twk,
      score_tiu: res.score_tiu,
      score_tkp: res.score_tkp,
      total_score: res.total_score,
      is_passed: res.is_passed,
      time_spent_seconds: res.time_spent_seconds,
      completed_at: res.completed_at || new Date().toISOString(),
      anticheat_verified: res.breakdown?.anticheat?.verified ?? true,
      integrity_score: res.breakdown?.anticheat?.integrityScore ?? 100,
      tab_switch_count: res.breakdown?.anticheat?.tabSwitchCount ?? 0,
      fullscreen_exit_count: res.breakdown?.anticheat?.fullscreenExitCount ?? 0,
      pause_count: res.breakdown?.anticheat?.pauseCount ?? 0,
    }));

  const combinedMap = new Map<string, LeaderboardEntry>();

  for (const entry of BENCHMARK_LEADERBOARD_ENTRIES) {
    combinedMap.set(entry.id, entry);
  }
  for (const entry of remoteEntries) {
    combinedMap.set(entry.id, entry);
  }
  for (const entry of storedCustomEntries) {
    combinedMap.set(entry.id, entry);
  }
  for (const entry of mappedUserEntries) {
    combinedMap.set(entry.id, entry);
  }

  const allEntries = Array.from(combinedMap.values());

  allEntries.sort((a, b) => {
    if (b.total_score !== a.total_score) {
      return b.total_score - a.total_score;
    }
    return a.time_spent_seconds - b.time_spent_seconds;
  });

  return allEntries.map((item, index) => ({
    ...item,
    rank: index + 1,
  }));
}

export async function saveLeaderboardEntry(entry: Omit<LeaderboardEntry, 'id'>): Promise<LeaderboardEntry> {
  const newId = 'lead-custom-' + Math.random().toString(36).substring(2, 9);
  const uid = await getActiveUserId();
  const newEntry: LeaderboardEntry = {
    ...entry,
    id: newId,
    ...(uid ? { user_id: uid } : {}),
  };

  if (supabase && uid) {
    try {
      await supabase.from('leaderboard_entries').insert([
        {
          id: newId,
          user_id: uid,
          user_name: newEntry.user_name,
          user_avatar: newEntry.user_avatar || null,
          user_role: newEntry.user_role || 'PESERTA',
          package_id: newEntry.package_id || null,
          package_title: newEntry.package_title || null,
          category: newEntry.category || 'SKD',
          score_twk: newEntry.score_twk,
          score_tiu: newEntry.score_tiu,
          score_tkp: newEntry.score_tkp,
          total_score: newEntry.total_score,
          is_passed: newEntry.is_passed,
          time_spent_seconds: newEntry.time_spent_seconds,
          completed_at: newEntry.completed_at || new Date().toISOString(),
          anticheat_verified: newEntry.anticheat_verified ?? true,
          integrity_score: newEntry.integrity_score ?? 100,
          tab_switch_count: newEntry.tab_switch_count ?? 0,
          fullscreen_exit_count: newEntry.fullscreen_exit_count ?? 0,
          pause_count: newEntry.pause_count ?? 0,
        },
      ]);
    } catch (err) {
      console.warn('Supabase saveLeaderboardEntry error:', err);
    }
  }

  const current = getLocal<LeaderboardEntry[]>(STORAGE_KEYS.LEADERBOARD, []);
  setLocal(STORAGE_KEYS.LEADERBOARD, [newEntry, ...current]);
  return newEntry;
}

export async function deleteLeaderboardEntry(entryId: string): Promise<void> {
  if (entryId.startsWith('lead-user-')) {
    const resId = entryId.replace('lead-user-', '');
    await deleteExamResult(resId);
  }

  const current = getLocal<LeaderboardEntry[]>(STORAGE_KEYS.LEADERBOARD, []);
  const filtered = current.filter((e) => e.id !== entryId);
  setLocal(STORAGE_KEYS.LEADERBOARD, filtered);

  const uid = await getActiveUserId();
  if (supabase && uid) {
    try {
      await supabase.from('leaderboard_entries').delete().eq('id', entryId);
    } catch (err) {
      console.warn('Supabase deleteLeaderboardEntry error:', err);
    }
  }
}

export async function clearLeaderboardAndExamResults(): Promise<void> {
  setLocal(STORAGE_KEYS.LEADERBOARD, []);
  setLocal(STORAGE_KEYS.RESULTS, []);

  const uid = await getActiveUserId();
  if (supabase && uid) {
    try {
      await supabase.from('exam_results').delete().eq('user_id', uid);
      await supabase.from('leaderboard_entries').delete().eq('user_id', uid);
    } catch (err) {
      console.warn('Supabase clearLeaderboardAndExamResults error:', err);
    }
  }
}

export async function clearDuelStats(): Promise<void> {
  setLocal(STORAGE_KEYS.DUEL_STATS, []);
  safeSetItem('loloscat_duel_mmr', '750');
}
