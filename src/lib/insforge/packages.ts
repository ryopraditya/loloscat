import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  orderBy,
  query,
} from 'firebase/firestore';
import { QuestionPackage, Question } from '../../types';
import { INITIAL_PACKAGES } from '../mockData';
import { STORAGE_KEYS, getLocal, setLocal } from './storageAdapter';
import { firestoreDb, firebaseAuth, stripUndefined } from '../firebase';

export async function getQuestionPackages(): Promise<QuestionPackage[]> {
  if (firestoreDb) {
    try {
      const q = query(collection(firestoreDb, 'question_packages'), orderBy('created_at', 'desc'));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const remotePkgs: QuestionPackage[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<QuestionPackage, 'id'>),
        }));
        const localPkgs = getLocal<QuestionPackage[]>(STORAGE_KEYS.PACKAGES, []);
        for (const lp of localPkgs) {
          if (!remotePkgs.some((rp) => rp.id === lp.id || rp.title === lp.title)) {
            remotePkgs.push(lp);
          }
        }
        return remotePkgs;
      }
    } catch (err) {
      console.warn('Firestore getQuestionPackages error, using local fallback:', err);
    }
  }
  return getLocal<QuestionPackage[]>(STORAGE_KEYS.PACKAGES, INITIAL_PACKAGES);
}

export async function getPackageWithQuestions(packageId: string): Promise<QuestionPackage | null> {
  if (firestoreDb) {
    try {
      const snap = await getDoc(doc(firestoreDb, 'question_packages', packageId));
      if (snap.exists()) {
        return { id: snap.id, ...(snap.data() as Omit<QuestionPackage, 'id'>) };
      }
    } catch (err) {
      console.warn('Firestore getPackageWithQuestions error, using local fallback:', err);
    }
  }

  const packages = getLocal<QuestionPackage[]>(STORAGE_KEYS.PACKAGES, INITIAL_PACKAGES);
  return packages.find((p) => p.id === packageId) || null;
}

export async function saveQuestionPackageWithQuestions(
  pkg: Omit<QuestionPackage, 'id'>,
  questions: Omit<Question, 'id' | 'package_id'>[]
): Promise<QuestionPackage> {
  const newPackageId = 'pkg-' + Math.random().toString(36).substring(2, 9);
  const uid = firebaseAuth?.currentUser?.uid;
  const newPkg: QuestionPackage = {
    ...pkg,
    id: newPackageId,
    ...(uid ? { user_id: uid } : {}),
    total_questions: questions.length,
    is_public: pkg.is_public ?? true,
    created_at: new Date().toISOString(),
    questions: questions.map((q, idx) => ({
      ...q,
      id: 'q-' + newPackageId + '-' + (idx + 1),
      package_id: newPackageId,
      question_number: q.question_number || idx + 1,
    })),
  };

  if (firestoreDb && uid) {
    try {
      await setDoc(doc(firestoreDb, 'question_packages', newPackageId), stripUndefined(newPkg));
    } catch (err) {
      console.warn('Firestore saveQuestionPackage error:', err);
    }
  }

  const current = getLocal<QuestionPackage[]>(STORAGE_KEYS.PACKAGES, INITIAL_PACKAGES);
  const updated = [newPkg, ...current.filter((p) => p.id !== newPkg.id && p.title !== newPkg.title)];
  setLocal(STORAGE_KEYS.PACKAGES, updated);
  return newPkg;
}

export async function updateQuestionPackage(
  packageId: string,
  updates: Partial<QuestionPackage>
): Promise<void> {
  if (firestoreDb && firebaseAuth?.currentUser) {
    try {
      await updateDoc(doc(firestoreDb, 'question_packages', packageId), stripUndefined(updates));
    } catch (err) {
      console.warn('Firestore updateQuestionPackage error:', err);
    }
  }

  const current = getLocal<QuestionPackage[]>(STORAGE_KEYS.PACKAGES, INITIAL_PACKAGES);
  const updated = current.map((p) => (p.id === packageId ? { ...p, ...updates } : p));
  setLocal(STORAGE_KEYS.PACKAGES, updated);
}

export async function deleteQuestionPackage(packageId: string): Promise<void> {
  if (firestoreDb && firebaseAuth?.currentUser) {
    try {
      await deleteDoc(doc(firestoreDb, 'question_packages', packageId));
    } catch (err) {
      console.warn('Firestore deleteQuestionPackage error:', err);
    }
  }

  const current = getLocal<QuestionPackage[]>(STORAGE_KEYS.PACKAGES, INITIAL_PACKAGES);
  const filtered = current.filter((p) => p.id !== packageId);
  setLocal(STORAGE_KEYS.PACKAGES, filtered);
}

export async function updateQuestion(
  questionId: string,
  updates: Partial<Question>
): Promise<void> {
  const current = getLocal<QuestionPackage[]>(STORAGE_KEYS.PACKAGES, INITIAL_PACKAGES);
  let targetPkg: QuestionPackage | undefined;
  const updated = current.map((p) => {
    const hasQ = p.questions?.some((q) => q.id === questionId);
    if (!hasQ) return p;
    const nextPkg = {
      ...p,
      questions: p.questions?.map((q) => (q.id === questionId ? { ...q, ...updates } : q)),
    };
    targetPkg = nextPkg;
    return nextPkg;
  });
  setLocal(STORAGE_KEYS.PACKAGES, updated);

  if (firestoreDb && firebaseAuth?.currentUser && targetPkg) {
    try {
      await updateDoc(doc(firestoreDb, 'question_packages', targetPkg.id), {
        questions: stripUndefined(targetPkg.questions || []),
      });
    } catch (err) {
      console.warn('Firestore updateQuestion error:', err);
    }
  }
}

export async function deleteQuestion(questionId: string): Promise<void> {
  const current = getLocal<QuestionPackage[]>(STORAGE_KEYS.PACKAGES, INITIAL_PACKAGES);
  let targetPkg: QuestionPackage | undefined;
  const updated = current.map((p) => {
    if (!p.questions?.some((q) => q.id === questionId)) return p;
    const remaining = (p.questions || []).filter((q) => q.id !== questionId);
    const nextPkg = {
      ...p,
      questions: remaining,
      total_questions: remaining.length,
    };
    targetPkg = nextPkg;
    return nextPkg;
  });
  setLocal(STORAGE_KEYS.PACKAGES, updated);

  if (firestoreDb && firebaseAuth?.currentUser && targetPkg) {
    try {
      await updateDoc(doc(firestoreDb, 'question_packages', targetPkg.id), {
        questions: stripUndefined(targetPkg.questions || []),
        total_questions: targetPkg.total_questions,
      });
    } catch (err) {
      console.warn('Firestore deleteQuestion error:', err);
    }
  }
}

export async function createQuestion(
  packageId: string,
  q: Omit<Question, 'id' | 'package_id'>
): Promise<Question> {
  const newQId = 'q-' + Math.random().toString(36).substring(2, 9);
  const newQuestion: Question = {
    ...q,
    id: newQId,
    package_id: packageId,
  };

  const current = getLocal<QuestionPackage[]>(STORAGE_KEYS.PACKAGES, INITIAL_PACKAGES);
  let targetPkg: QuestionPackage | undefined;
  const updated = current.map((p) => {
    if (p.id === packageId) {
      const qs = [...(p.questions || []), newQuestion];
      targetPkg = { ...p, questions: qs, total_questions: qs.length };
      return targetPkg;
    }
    return p;
  });
  setLocal(STORAGE_KEYS.PACKAGES, updated);

  if (firestoreDb && firebaseAuth?.currentUser && targetPkg) {
    try {
      await updateDoc(doc(firestoreDb, 'question_packages', packageId), {
        questions: stripUndefined(targetPkg.questions || []),
        total_questions: targetPkg.total_questions,
      });
    } catch (err) {
      console.warn('Firestore createQuestion error:', err);
    }
  }

  return newQuestion;
}
