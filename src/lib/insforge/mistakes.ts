import { collection, doc, getDocs, setDoc, updateDoc, query, where } from 'firebase/firestore';
import { MistakeItem, Question } from '../../types';
import { INITIAL_MISTAKES } from '../mockData';
import { STORAGE_KEYS, getLocal, setLocal } from './storageAdapter';
import { firestoreDb, firebaseAuth, stripUndefined } from '../firebase';

export async function recordMistakes(
  wrongQuestions: { question: Question; userAnswer: string }[]
): Promise<void> {
  const currentMistakes = getLocal<MistakeItem[]>(STORAGE_KEYS.MISTAKES, INITIAL_MISTAKES);
  const uid = firebaseAuth?.currentUser?.uid;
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

  if (firestoreDb && uid) {
    try {
      await Promise.all(
        touched.map((m) => setDoc(doc(firestoreDb!, 'mistake_bank', m.id), stripUndefined(m)))
      );
    } catch (err) {
      console.warn('Firestore recordMistakes error:', err);
    }
  }
}

export async function getMistakeBank(): Promise<MistakeItem[]> {
  const uid = firebaseAuth?.currentUser?.uid;
  if (firestoreDb && uid) {
    try {
      const q = query(collection(firestoreDb, 'mistake_bank'), where('user_id', '==', uid));
      const snap = await getDocs(q);
      if (!snap.empty) {
        return snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<MistakeItem, 'id'>),
        }));
      }
    } catch (err) {
      console.warn('Firestore getMistakeBank error, using local fallback:', err);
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

  if (firestoreDb && firebaseAuth?.currentUser) {
    try {
      await updateDoc(doc(firestoreDb, 'mistake_bank', mistakeId), stripUndefined(resolvedPatch));
    } catch (err) {
      console.warn('Firestore updateMistakeItem error:', err);
    }
  }
}

export async function resolveMistakeItem(mistakeId: string): Promise<void> {
  return updateMistakeItem(mistakeId, { is_resolved: true });
}

export async function clearMistakeBank(): Promise<void> {
  setLocal(STORAGE_KEYS.MISTAKES, []);
}
