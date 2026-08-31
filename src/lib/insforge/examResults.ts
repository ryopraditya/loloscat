import { ExamResult } from '../../types';
import { INITIAL_EXAM_RESULTS } from '../mockData';
import { STORAGE_KEYS, getLocal, setLocal } from './storageAdapter';
import { getClient } from './client';

export async function saveExamResult(result: Omit<ExamResult, 'id'>): Promise<ExamResult> {
  const newId = 'res-' + Math.random().toString(36).substring(2, 9);
  const examResult: ExamResult = {
    ...result,
    id: newId,
  };

  const client = getClient();
  if (client) {
    try {
      await client.database.from('exam_results').insert([{
        package_id: result.package_id,
        package_title: result.package_title,
        category: result.category,
        total_score: result.total_score,
        score_twk: result.score_twk,
        score_tiu: result.score_tiu,
        score_tkp: result.score_tkp,
        is_passed: result.is_passed,
        breakdown: result.breakdown,
        user_answers: result.user_answers,
        time_spent_seconds: result.time_spent_seconds,
        total_questions: result.total_questions,
        correct_count: result.correct_count,
        wrong_count: result.wrong_count,
        completed_at: result.completed_at,
      }]);
    } catch (err) {
      console.warn('Insforge DB saveExamResult error', err);
    }
  }

  // Save to local storage
  const current = getLocal<ExamResult[]>(STORAGE_KEYS.RESULTS, INITIAL_EXAM_RESULTS);
  setLocal(STORAGE_KEYS.RESULTS, [examResult, ...current]);

  return examResult;
}

export async function getExamResults(): Promise<ExamResult[]> {
  const client = getClient();
  if (client) {
    try {
      const { data, error } = await client.database
        .from('exam_results')
        .select('*')
        .order('completed_at', { ascending: false });
      if (!error && data && data.length > 0) return data;
    } catch (err) {
      console.warn('Insforge DB getExamResults error', err);
    }
  }
  return getLocal<ExamResult[]>(STORAGE_KEYS.RESULTS, INITIAL_EXAM_RESULTS);
}

export async function deleteExamResult(resultId: string): Promise<void> {
  const current = getLocal<ExamResult[]>(STORAGE_KEYS.RESULTS, []);
  const filtered = current.filter((r) => r.id !== resultId);
  setLocal(STORAGE_KEYS.RESULTS, filtered);

  const client = getClient();
  if (client) {
    try {
      await client.database
        .from('exam_results')
        .delete()
        .eq('id', resultId);
    } catch (err) {
      console.warn('Insforge DB deleteExamResult error', err);
    }
  }
}
