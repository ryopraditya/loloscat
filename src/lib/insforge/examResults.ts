import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  where,
  orderBy,
} from 'firebase/firestore';
import { ExamResult } from '../../types';
import { INITIAL_EXAM_RESULTS } from '../mockData';
import { STORAGE_KEYS, getLocal, setLocal } from './storageAdapter';
import { firestoreDb, firebaseAuth, stripUndefined } from '../firebase';

export async function saveExamResult(result: Omit<ExamResult, 'id'>): Promise<ExamResult> {
  const newId = 'res-' + Math.random().toString(36).substring(2, 9);
  const uid = firebaseAuth?.currentUser?.uid;
  const examResult: ExamResult = {
    ...result,
    id: newId,
    ...(uid ? { user_id: uid } : {}),
    completed_at: result.completed_at || new Date().toISOString(),
  };

  if (firestoreDb && uid) {
    try {
      await setDoc(doc(firestoreDb, 'exam_results', newId), stripUndefined(examResult));
    } catch (err) {
      console.warn('Firestore saveExamResult error:', err);
    }
  }

  const current = getLocal<ExamResult[]>(STORAGE_KEYS.RESULTS, INITIAL_EXAM_RESULTS);
  setLocal(STORAGE_KEYS.RESULTS, [examResult, ...current]);

  return examResult;
}

export async function getExamResults(): Promise<ExamResult[]> {
  const uid = firebaseAuth?.currentUser?.uid;
  if (firestoreDb && uid) {
    try {
      const q = query(
        collection(firestoreDb, 'exam_results'),
        where('user_id', '==', uid),
        orderBy('completed_at', 'desc')
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        return snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ExamResult, 'id'>),
        }));
      }
    } catch (err) {
      console.warn('Firestore getExamResults error, using local fallback:', err);
    }
  }
  return getLocal<ExamResult[]>(STORAGE_KEYS.RESULTS, INITIAL_EXAM_RESULTS);
}

export async function deleteExamResult(resultId: string): Promise<void> {
  const current = getLocal<ExamResult[]>(STORAGE_KEYS.RESULTS, []);
  const filtered = current.filter((r) => r.id !== resultId);
  setLocal(STORAGE_KEYS.RESULTS, filtered);

  if (firestoreDb && firebaseAuth?.currentUser) {
    try {
      await deleteDoc(doc(firestoreDb, 'exam_results', resultId));
    } catch (err) {
      console.warn('Firestore deleteExamResult error:', err);
    }
  }
}
