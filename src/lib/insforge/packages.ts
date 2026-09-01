import { QuestionPackage, Question } from '../../types';
import { INITIAL_PACKAGES } from '../mockData';
import { STORAGE_KEYS, getLocal, setLocal } from './storageAdapter';
import { getClient } from './client';

export async function getQuestionPackages(): Promise<QuestionPackage[]> {
  const client = getClient();
  if (client) {
    try {
      const { data: pkgs, error: pkgErr } = await client.database
        .from('question_packages')
        .select('*')
        .order('created_at', { ascending: false });

      if (!pkgErr && pkgs && pkgs.length > 0) {
        // Query all questions
        const { data: qData } = await client.database
          .from('questions')
          .select('*')
          .order('question_number', { ascending: true });

        const mapped: QuestionPackage[] = pkgs.map((pkg: any) => ({
          ...pkg,
          questions: (qData || []).filter((q: any) => q.package_id === pkg.id),
        }));

        // Merge with local packages if any package has questions locally
        const localPkgs = getLocal<QuestionPackage[]>(STORAGE_KEYS.PACKAGES, []);
        const combined = mapped.map((p: any) => {
          if (!p.questions || p.questions.length === 0) {
            const localMatch = localPkgs.find((lp) => lp.id === p.id || lp.title === p.title);
            if (localMatch && localMatch.questions && localMatch.questions.length > 0) {
              return { ...p, questions: localMatch.questions };
            }
          }
          return p;
        });

        // Also add any local packages not present in remote
        for (const lp of localPkgs) {
          if (!combined.some((cp: any) => cp.id === lp.id || cp.title === lp.title)) {
            combined.push(lp);
          }
        }

        return combined;
      }
    } catch (err) {
      console.warn('Insforge DB getQuestionPackages error, using local fallback', err);
    }
  }
  return getLocal<QuestionPackage[]>(STORAGE_KEYS.PACKAGES, INITIAL_PACKAGES);
}

export async function getPackageWithQuestions(packageId: string): Promise<QuestionPackage | null> {
  const client = getClient();
  if (client) {
    try {
      const { data: pkgData, error: pkgErr } = await client.database
        .from('question_packages')
        .select('*')
        .eq('id', packageId)
        .single();
      
      if (!pkgErr && pkgData) {
        const { data: qData, error: qErr } = await client.database
          .from('questions')
          .select('*')
          .eq('package_id', packageId)
          .order('question_number', { ascending: true });
        
        if (!qErr && qData) {
          return { ...pkgData, questions: qData };
        }
      }
    } catch (err) {
      console.warn('Insforge DB getPackageWithQuestions error, using local fallback', err);
    }
  }

  // Local fallback
  const packages = getLocal<QuestionPackage[]>(STORAGE_KEYS.PACKAGES, INITIAL_PACKAGES);
  const found = packages.find((p) => p.id === packageId);
  return found || null;
}

export async function saveQuestionPackageWithQuestions(
  pkg: Omit<QuestionPackage, 'id'>, 
  questions: Omit<Question, 'id' | 'package_id'>[]
): Promise<QuestionPackage> {
  const newPackageId = 'pkg-' + Math.random().toString(36).substring(2, 9);
  const newPkg: QuestionPackage = {
    ...pkg,
    id: newPackageId,
    total_questions: questions.length,
    created_at: new Date().toISOString(),
    questions: questions.map((q, idx) => ({
      ...q,
      id: 'q-' + newPackageId + '-' + (idx + 1),
      package_id: newPackageId,
      question_number: q.question_number || idx + 1,
    })),
  };

  const client = getClient();
  if (client) {
    try {
      const { data: insertedPkgs, error: pkgError } = await client.database
        .from('question_packages')
        .insert([{
          title: pkg.title,
          category: pkg.category,
          description: pkg.description,
          total_questions: questions.length,
          time_limit_minutes: pkg.time_limit_minutes,
          passing_grade_twk: pkg.passing_grade_twk || 65,
          passing_grade_tiu: pkg.passing_grade_tiu || 80,
          passing_grade_tkp: pkg.passing_grade_tkp || 166,
        }])
        .select();

      const insertedPkg = insertedPkgs && insertedPkgs[0];
      if (!pkgError && insertedPkg) {
        const actualPackageId = insertedPkg.id;
        newPkg.id = actualPackageId;
        const dbQuestions = questions.map((q, idx) => ({
          package_id: actualPackageId,
          question_number: q.question_number || idx + 1,
          category: q.category,
          subtopic: q.subtopic,
          text: q.text,
          image_url: q.image_url,
          options: q.options,
          correct_answer: q.correct_answer,
          discussion_text: q.discussion_text,
          discussion_image_url: q.discussion_image_url,
          tags: q.tags,
        }));

        await client.database.from('questions').insert(dbQuestions);
      }
    } catch (err) {
      console.warn('Insforge DB saveQuestionPackage error', err);
    }
  }

  // Always store locally as well
  const current = getLocal<QuestionPackage[]>(STORAGE_KEYS.PACKAGES, INITIAL_PACKAGES);
  const updated = [newPkg, ...current.filter((p) => p.id !== newPkg.id && p.title !== newPkg.title)];
  setLocal(STORAGE_KEYS.PACKAGES, updated);
  return newPkg;
}

export async function updateQuestionPackage(
  packageId: string, 
  updates: Partial<QuestionPackage>
): Promise<void> {
  const client = getClient();
  if (client) {
    try {
      await client.database
        .from('question_packages')
        .update({
          title: updates.title,
          category: updates.category,
          description: updates.description,
          time_limit_minutes: updates.time_limit_minutes,
          passing_grade_twk: updates.passing_grade_twk,
          passing_grade_tiu: updates.passing_grade_tiu,
          passing_grade_tkp: updates.passing_grade_tkp,
        })
        .eq('id', packageId);
    } catch (err) {
      console.warn('Insforge DB updateQuestionPackage error', err);
    }
  }

  const current = getLocal<QuestionPackage[]>(STORAGE_KEYS.PACKAGES, INITIAL_PACKAGES);
  const updated = current.map((p) => (p.id === packageId ? { ...p, ...updates } : p));
  setLocal(STORAGE_KEYS.PACKAGES, updated);
}

export async function deleteQuestionPackage(packageId: string): Promise<void> {
  const client = getClient();
  if (client) {
    try {
      await client.database.from('questions').delete().eq('package_id', packageId);
      await client.database.from('question_packages').delete().eq('id', packageId);
    } catch (err) {
      console.warn('Insforge DB deleteQuestionPackage error', err);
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
  const client = getClient();
  if (client) {
    try {
      await client.database
        .from('questions')
        .update({
          text: updates.text,
          category: updates.category,
          subtopic: updates.subtopic,
          options: updates.options,
          correct_answer: updates.correct_answer,
          discussion_text: updates.discussion_text,
          image_url: updates.image_url,
          tags: updates.tags,
        })
        .eq('id', questionId);
    } catch (err) {
      console.warn('Insforge DB updateQuestion error', err);
    }
  }

  const current = getLocal<QuestionPackage[]>(STORAGE_KEYS.PACKAGES, INITIAL_PACKAGES);
  const updated = current.map((p) => ({
    ...p,
    questions: p.questions?.map((q) => (q.id === questionId ? { ...q, ...updates } : q)),
  }));
  setLocal(STORAGE_KEYS.PACKAGES, updated);
}

export async function deleteQuestion(questionId: string): Promise<void> {
  const client = getClient();
  if (client) {
    try {
      await client.database.from('questions').delete().eq('id', questionId);
    } catch (err) {
      console.warn('Insforge DB deleteQuestion error', err);
    }
  }

  const current = getLocal<QuestionPackage[]>(STORAGE_KEYS.PACKAGES, INITIAL_PACKAGES);
  const updated = current.map((p) => {
    const remaining = (p.questions || []).filter((q) => q.id !== questionId);
    return {
      ...p,
      questions: remaining,
      total_questions: remaining.length,
    };
  });
  setLocal(STORAGE_KEYS.PACKAGES, updated);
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

  const client = getClient();
  if (client) {
    try {
      const { data: inserted, error } = await client.database
        .from('questions')
        .insert([{
          package_id: packageId,
          question_number: q.question_number,
          category: q.category,
          subtopic: q.subtopic,
          text: q.text,
          image_url: q.image_url,
          options: q.options,
          correct_answer: q.correct_answer,
          discussion_text: q.discussion_text,
          tags: q.tags,
        }])
        .select()
        .single();
      
      if (!error && inserted) {
        newQuestion.id = inserted.id;
      }
    } catch (err) {
      console.warn('Insforge DB createQuestion error', err);
    }
  }

  const current = getLocal<QuestionPackage[]>(STORAGE_KEYS.PACKAGES, INITIAL_PACKAGES);
  const updated = current.map((p) => {
    if (p.id === packageId) {
      const qs = [...(p.questions || []), newQuestion];
      return { ...p, questions: qs, total_questions: qs.length };
    }
    return p;
  });
  setLocal(STORAGE_KEYS.PACKAGES, updated);
  return newQuestion;
}
