import { ExamResult } from '../../types';
import { INITIAL_EXAM_RESULTS } from '../mockData';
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

export async function saveExamResult(result: Omit<ExamResult, 'id'>): Promise<ExamResult> {
  const newId = 'res-' + Math.random().toString(36).substring(2, 9);
  const uid = await getActiveUserId();
  const examResult: ExamResult = {
    ...result,
    id: newId,
    ...(uid ? { user_id: uid } : {}),
    completed_at: result.completed_at || new Date().toISOString(),
  };

  if (supabase && uid) {
    try {
      await supabase.from('exam_results').insert([
        {
          id: newId,
          user_id: uid,
          package_id: result.package_id || null,
          package_title: result.package_title || null,
          category: result.category || 'SKD',
          total_score: result.total_score,
          score_twk: result.score_twk,
          score_tiu: result.score_tiu,
          score_tkp: result.score_tkp,
          is_passed: result.is_passed,
          breakdown: result.breakdown,
          user_answers: result.user_answers || {},
          uncertain_answers: result.uncertain_answers || {},
          time_spent_seconds: result.time_spent_seconds,
          total_questions: result.total_questions || 110,
          correct_count: result.correct_count || 0,
          wrong_count: result.wrong_count || 0,
          completed_at: examResult.completed_at,
        },
      ]);
    } catch (err) {
      console.warn('Supabase saveExamResult error:', err);
    }
  }

  const current = getLocal<ExamResult[]>(STORAGE_KEYS.RESULTS, INITIAL_EXAM_RESULTS);
  setLocal(STORAGE_KEYS.RESULTS, [examResult, ...current]);

  return examResult;
}

export async function getExamResults(): Promise<ExamResult[]> {
  const uid = await getActiveUserId();
  if (supabase && uid) {
    try {
      const { data, error } = await supabase
        .from('exam_results')
        .select('*')
        .eq('user_id', uid)
        .order('completed_at', { ascending: false });

      if (!error && data && data.length > 0) {
        return data as ExamResult[];
      }
    } catch (err) {
      console.warn('Supabase getExamResults error, using local fallback:', err);
    }
  }
  return getLocal<ExamResult[]>(STORAGE_KEYS.RESULTS, INITIAL_EXAM_RESULTS);
}

export async function deleteExamResult(resultId: string): Promise<void> {
  const current = getLocal<ExamResult[]>(STORAGE_KEYS.RESULTS, []);
  const filtered = current.filter((r) => r.id !== resultId);
  setLocal(STORAGE_KEYS.RESULTS, filtered);

  const uid = await getActiveUserId();
  if (supabase && uid) {
    try {
      await supabase.from('exam_results').delete().eq('id', resultId);
    } catch (err) {
      console.warn('Supabase deleteExamResult error:', err);
    }
  }
}
