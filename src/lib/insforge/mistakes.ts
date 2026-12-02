import { MistakeItem, Question } from '../../types';
import { INITIAL_MISTAKES } from '../mockData';
import { STORAGE_KEYS, getLocal, setLocal } from './storageAdapter';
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

export async function recordMistakes(
  wrongQuestions: { question: Question; userAnswer: string }[]
): Promise<void> {
  const currentMistakes = getLocal<MistakeItem[]>(STORAGE_KEYS.MISTAKES, INITIAL_MISTAKES);
  const uid = await getActiveUserId();
  const touched: MistakeItem[] = [];

  for (const item of wrongQuestions) {
    const existingIndex = currentMistakes.findIndex(
      (m) => m.question_id === item.question.id
    );

    if (existingIndex >= 0) {
      currentMistakes[existingIndex].wrong_count += 1;
      currentMistakes[existingIndex].last_user_answer = item.userAnswer;
      currentMistakes[existingIndex].is_resolved = false;
      currentMistakes[existingIndex].last_attempt_at = new Date().toISOString();
      currentMistakes[existingIndex].question = item.question;
      if (uid) currentMistakes[existingIndex].user_id = uid;
      touched.push(currentMistakes[existingIndex]);
    } else {
      const created: MistakeItem = {
        id: 'mistake-' + Math.random().toString(36).substring(2, 9),
        ...(uid ? { user_id: uid } : {}),
        question_id: item.question.id,
        wrong_count: 1,
        last_user_answer: item.userAnswer,
        is_resolved: false,
        last_attempt_at: new Date().toISOString(),
        question: item.question,
      };
      currentMistakes.unshift(created);
      touched.push(created);
    }
  }

  setLocal(STORAGE_KEYS.MISTAKES, currentMistakes);

  if (supabase && uid && touched.length > 0) {
    try {
      const payload = touched.map((m) => ({
        id: m.id,
        user_id: uid,
        question_id: m.question_id,
        wrong_count: m.wrong_count,
        last_user_answer: m.last_user_answer || null,
        is_resolved: m.is_resolved,
        last_attempt_at: m.last_attempt_at,
        question: m.question || null,
      }));
      await supabase.from('mistake_bank').upsert(payload, { onConflict: 'user_id,question_id' });
    } catch (err) {
      console.warn('Supabase recordMistakes error:', err);
    }
  }
}

export async function getMistakeBank(): Promise<MistakeItem[]> {
  const uid = await getActiveUserId();
  if (supabase && uid) {
    try {
      const { data, error } = await supabase
        .from('mistake_bank')
        .select('*')
        .eq('user_id', uid)
        .order('last_attempt_at', { ascending: false });

      if (!error && data && data.length > 0) {
        return data as MistakeItem[];
      }
    } catch (err) {
      console.warn('Supabase getMistakeBank error, using local fallback:', err);
    }
  }
  return getLocal<MistakeItem[]>(STORAGE_KEYS.MISTAKES, INITIAL_MISTAKES);
}

export async function updateMistakeItem(
  mistakeId: string,
  patch: Partial<Pick<MistakeItem, 'is_resolved' | 'mistake_reason' | 'notes'>>
): Promise<void> {
  const resolvedPatch = {
    ...patch,
    ...(patch.is_resolved !== undefined
      ? { resolved_at: patch.is_resolved ? new Date().toISOString() : null }
      : {}),
  };

  const current = getLocal<MistakeItem[]>(STORAGE_KEYS.MISTAKES, INITIAL_MISTAKES);
  const updated = current.map((m) => (m.id === mistakeId ? { ...m, ...resolvedPatch } : m));
  setLocal(STORAGE_KEYS.MISTAKES, updated);

  const uid = await getActiveUserId();
  if (supabase && uid) {
    try {
      await supabase.from('mistake_bank').update(resolvedPatch).eq('id', mistakeId);
    } catch (err) {
      console.warn('Supabase updateMistakeItem error:', err);
    }
  }
}

export async function resolveMistakeItem(mistakeId: string): Promise<void> {
  return updateMistakeItem(mistakeId, { is_resolved: true });
}

export async function clearMistakeBank(): Promise<void> {
  setLocal(STORAGE_KEYS.MISTAKES, []);
}
