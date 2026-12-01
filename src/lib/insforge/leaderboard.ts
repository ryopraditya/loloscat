import { collection, doc, getDocs, setDoc, deleteDoc, orderBy, query } from 'firebase/firestore';
import { LeaderboardEntry } from '../../types';
import { BENCHMARK_LEADERBOARD_ENTRIES } from '../mockData';
import { STORAGE_KEYS, getLocal, setLocal, safeSetItem } from './storageAdapter';
import { getExamResults, deleteExamResult } from './examResults';
import { getCurrentUser } from './auth';
import { firestoreDb, firebaseAuth, stripUndefined } from '../firebase';

export async function getLeaderboardData(): Promise<LeaderboardEntry[]> {
  const userResults = await getExamResults();
  const currentUser = getCurrentUser();
  const storedCustomEntries = getLocal<LeaderboardEntry[]>(STORAGE_KEYS.LEADERBOARD, []);

  let remoteEntries: LeaderboardEntry[] = [];
  if (firestoreDb) {
    try {
      const q = query(collection(firestoreDb, 'leaderboard_entries'), orderBy('total_score', 'desc'));
      const snap = await getDocs(q);
      remoteEntries = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<LeaderboardEntry, 'id'>),
      }));
    } catch (err) {
      console.warn('Firestore getLeaderboardData error, using local fallback:', err);
    }
  }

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
  const uid = firebaseAuth?.currentUser?.uid;
  const newEntry: LeaderboardEntry = {
    ...entry,
    id: newId,
    ...(uid ? { user_id: uid } : {}),
  };

  if (firestoreDb && uid) {
    try {
      await setDoc(doc(firestoreDb, 'leaderboard_entries', newId), stripUndefined(newEntry));
    } catch (err) {
      console.warn('Firestore saveLeaderboardEntry error:', err);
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

  if (firestoreDb && firebaseAuth?.currentUser) {
    try {
      await deleteDoc(doc(firestoreDb, 'leaderboard_entries', entryId));
    } catch (err) {
      console.warn('Firestore deleteLeaderboardEntry error:', err);
    }
  }
}

export async function clearLeaderboardAndExamResults(): Promise<void> {
  setLocal(STORAGE_KEYS.LEADERBOARD, []);
  setLocal(STORAGE_KEYS.RESULTS, []);
}

export async function clearDuelStats(): Promise<void> {
  setLocal(STORAGE_KEYS.DUEL_STATS, []);
  safeSetItem('loloscat_duel_mmr', '750');
}
