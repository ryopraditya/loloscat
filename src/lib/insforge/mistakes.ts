import { MistakeItem, Question } from '../../types';
import { INITIAL_MISTAKES } from '../mockData';
import { STORAGE_KEYS, getLocal, setLocal } from './storageAdapter';
import { getClient } from './client';

export async function recordMistakes(
  wrongQuestions: { question: Question; userAnswer: string }[]
): Promise<void> {
  const currentMistakes = getLocal<MistakeItem[]>(STORAGE_KEYS.MISTAKES, INITIAL_MISTAKES);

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
    } else {
      currentMistakes.unshift({
        id: 'mistake-' + Math.random().toString(36).substring(2, 9),
        question_id: item.question.id,
        wrong_count: 1,
        last_user_answer: item.userAnswer,
        is_resolved: false,
        last_attempt_at: new Date().toISOString(),
        question: item.question,
      });
    }
  }

  setLocal(STORAGE_KEYS.MISTAKES, currentMistakes);

  const client = getClient();
  if (client) {
    try {
      const upsertPayload = wrongQuestions.map((item) => ({
        question_id: item.question.id,
        last_user_answer: item.userAnswer,
        is_resolved: false,
        last_attempt_at: new Date().toISOString(),
      }));
      await client.database.from('mistake_bank').upsert(upsertPayload);
    } catch (err) {
      console.warn('Insforge DB recordMistakes error', err);
    }
  }
}

export async function getMistakeBank(): Promise<MistakeItem[]> {
  return getLocal<MistakeItem[]>(STORAGE_KEYS.MISTAKES, INITIAL_MISTAKES);
}

export async function updateMistakeItem(
  mistakeId: string,
  patch: Partial<Pick<MistakeItem, 'is_resolved' | 'mistake_reason' | 'notes'>>
): Promise<void> {
  const current = getLocal<MistakeItem[]>(STORAGE_KEYS.MISTAKES, INITIAL_MISTAKES);
  const updated = current.map((m) => {
    if (m.id === mistakeId) {
      return {
        ...m,
        ...patch,
        ...(patch.is_resolved !== undefined
          ? { resolved_at: patch.is_resolved ? new Date().toISOString() : null }
          : {}),
      };
    }
    return m;
  });
  setLocal(STORAGE_KEYS.MISTAKES, updated);
}

export async function resolveMistakeItem(mistakeId: string): Promise<void> {
  return updateMistakeItem(mistakeId, { is_resolved: true });
}

export async function clearMistakeBank(): Promise<void> {
  setLocal(STORAGE_KEYS.MISTAKES, []);
}
