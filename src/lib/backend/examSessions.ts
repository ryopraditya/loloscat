import { PausedExamSession } from '../../types';
import { supabase } from '../supabase';
import { getCurrentUser } from './auth';
import { safeGetItem, safeRemoveItem, safeSetItem } from './storageAdapter';

function resolveAccountId(accountId?: string): string {
  return accountId || getCurrentUser()?.id || 'guest';
}

export function getSessionStorageKey(accountId?: string): string {
  return `loloscat_paused_session_${resolveAccountId(accountId)}`;
}

function readLocalSession(accountId?: string): PausedExamSession | null {
  const raw = safeGetItem(getSessionStorageKey(accountId));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as PausedExamSession | null;
    if (!parsed || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function savePausedExamSession(
  session: PausedExamSession,
  accountId?: string
): Promise<PausedExamSession> {
  const uid = resolveAccountId(accountId);
  const record: PausedExamSession = {
    ...session,
    userId: uid,
    id: session.id || `sess-${uid}`,
    updatedAt: new Date().toISOString(),
  };

  safeSetItem(getSessionStorageKey(uid), JSON.stringify(record));

  if (supabase && !uid.startsWith('usr-') && uid !== 'guest') {
    try {
      const { data: sess } = await supabase.auth.getSession();
      const sbUid = sess?.session?.user?.id;
      if (sbUid) {
        await supabase.from('exam_sessions').upsert(
          {
            id: `sess-${sbUid}`,
            user_id: sbUid,
            package_id: record.packageId,
            package_title: record.packageMeta.title,
            category: record.packageMeta.category || 'SKD',
            exam_mode: record.examMode,
            session_payload: record,
            answered_count: Object.keys(record.userAnswers || {}).length,
            total_questions: record.questions.length,
            time_left_seconds: record.timeLeftSeconds,
            pause_count: record.antiCheatState.pauseCount,
            is_paused: record.isPaused,
            updated_at: record.updatedAt,
          },
          { onConflict: 'id' }
        );
      }
    } catch (err) {
      console.warn('Supabase savePausedExamSession local fallback:', err);
    }
  }

  return record;
}

export async function getPausedExamSession(
  accountId?: string
): Promise<PausedExamSession | null> {
  const uid = resolveAccountId(accountId);
  const localSess = readLocalSession(uid);

  if (supabase && !uid.startsWith('usr-') && uid !== 'guest') {
    try {
      const { data: sess } = await supabase.auth.getSession();
      const sbUid = sess?.session?.user?.id;
      if (sbUid) {
        const { data, error } = await supabase
          .from('exam_sessions')
          .select('session_payload, updated_at')
          .eq('user_id', sbUid)
          .order('updated_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (!error && data?.session_payload) {
          const remoteSess = data.session_payload as PausedExamSession;
          if (!localSess) {
            safeSetItem(getSessionStorageKey(uid), JSON.stringify(remoteSess));
            return remoteSess;
          }
          const remoteTs = new Date(remoteSess.updatedAt || data.updated_at || 0).getTime();
          const localTs = new Date(localSess.updatedAt || 0).getTime();
          if (remoteTs > localTs) {
            safeSetItem(getSessionStorageKey(uid), JSON.stringify(remoteSess));
            return remoteSess;
          }
        }
      }
    } catch (err) {
      console.warn('Supabase getPausedExamSession fallback:', err);
    }
  }

  return localSess;
}

export async function clearPausedExamSession(accountId?: string): Promise<void> {
  const uid = resolveAccountId(accountId);
  safeRemoveItem(getSessionStorageKey(uid));

  if (supabase && !uid.startsWith('usr-') && uid !== 'guest') {
    try {
      const { data: sess } = await supabase.auth.getSession();
      const sbUid = sess?.session?.user?.id;
      if (sbUid) {
        await supabase.from('exam_sessions').delete().eq('user_id', sbUid);
      }
    } catch (err) {
      console.warn('Supabase clearPausedExamSession error:', err);
    }
  }
}
