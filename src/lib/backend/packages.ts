import { QuestionPackage, Question } from '../../types';
import { INITIAL_PACKAGES } from '../mockData';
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

export async function getQuestionPackages(): Promise<QuestionPackage[]> {
  if (supabase) {
    try {
      const { data: pkgs, error: pkgErr } = await supabase
        .from('question_packages')
        .select('*')
        .order('created_at', { ascending: false });

      if (!pkgErr && pkgs && pkgs.length > 0) {
        const allQ: any[] = [];
        const pageSize = 1000;
        for (let offset = 0; ; offset += pageSize) {
          const { data: chunk, error: qErr } = await supabase
            .from('questions')
            .select('*')
            .order('question_number', { ascending: true })
            .range(offset, offset + pageSize - 1);
          if (qErr || !chunk || chunk.length === 0) break;
          allQ.push(...chunk);
          if (chunk.length < pageSize) break;
        }

        const mapped: QuestionPackage[] = pkgs.map((pkg: any) => ({
          ...pkg,
          questions: allQ.filter((q: any) => q.package_id === pkg.id),
        }));

        const localPkgs = getLocal<QuestionPackage[]>(STORAGE_KEYS.PACKAGES, []);
        for (const lp of localPkgs) {
          if (!mapped.some((rp) => rp.id === lp.id || rp.title === lp.title)) {
            mapped.push(lp);
          }
        }
        return mapped;
      }
    } catch (err) {
      console.warn('Supabase getQuestionPackages error, using local fallback:', err);
    }
  }
  return getLocal<QuestionPackage[]>(STORAGE_KEYS.PACKAGES, INITIAL_PACKAGES);
}

export async function getPackageWithQuestions(packageId: string): Promise<QuestionPackage | null> {
  if (supabase) {
    try {
      const { data: pkgData, error: pkgErr } = await supabase
        .from('question_packages')
        .select('*')
        .eq('id', packageId)
        .maybeSingle();

      if (!pkgErr && pkgData) {
        const { data: qData, error: qErr } = await supabase
          .from('questions')
          .select('*')
          .eq('package_id', packageId)
          .order('question_number', { ascending: true });

        if (!qErr && qData) {
          return { ...(pkgData as QuestionPackage), questions: qData as Question[] };
        }
      }
    } catch (err) {
      console.warn('Supabase getPackageWithQuestions error, using local fallback:', err);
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
  const uid = await getActiveUserId();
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

  if (supabase && uid) {
    try {
      const { error: pkgErr } = await supabase.from('question_packages').insert([
        {
          id: newPackageId,
          user_id: uid,
          title: pkg.title,
          category: pkg.category,
          formation: pkg.formation || null,
          description: pkg.description || null,
          total_questions: questions.length,
          time_limit_minutes: pkg.time_limit_minutes || 100,
          passing_grade_twk: pkg.passing_grade_twk || 65,
          passing_grade_tiu: pkg.passing_grade_tiu || 80,
          passing_grade_tkp: pkg.passing_grade_tkp || 166,
          is_public: pkg.is_public ?? false,
          is_featured: pkg.is_featured ?? false,
          status: pkg.status || 'PUBLISHED',
          event_starts_at: pkg.event_starts_at || null,
          event_ends_at: pkg.event_ends_at || null,
        },
      ]);

      if (!pkgErr && newPkg.questions && newPkg.questions.length > 0) {
        const dbQuestions = newPkg.questions.map((q) => ({
          id: q.id,
          package_id: newPackageId,
          question_number: q.question_number,
          category: q.category,
          subtopic: q.subtopic || null,
          text: q.text,
          image_url: q.image_url || null,
          options: q.options,
          correct_answer: q.correct_answer,
          discussion_text: q.discussion_text || null,
          discussion_image_url: q.discussion_image_url || null,
          tags: q.tags || [],
        }));
        const chunkSize = 50;
        for (let i = 0; i < dbQuestions.length; i += chunkSize) {
          await supabase.from('questions').insert(dbQuestions.slice(i, i + chunkSize));
        }
      }
    } catch (err) {
      console.warn('Supabase saveQuestionPackage error:', err);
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
  const uid = await getActiveUserId();
  if (supabase && uid) {
    try {
      const dbPatch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (updates.title !== undefined) dbPatch.title = updates.title;
      if (updates.category !== undefined) dbPatch.category = updates.category;
      if (updates.formation !== undefined) dbPatch.formation = updates.formation;
      if (updates.description !== undefined) dbPatch.description = updates.description;
      if (updates.time_limit_minutes !== undefined) dbPatch.time_limit_minutes = updates.time_limit_minutes;
      if (updates.passing_grade_twk !== undefined) dbPatch.passing_grade_twk = updates.passing_grade_twk;
      if (updates.passing_grade_tiu !== undefined) dbPatch.passing_grade_tiu = updates.passing_grade_tiu;
      if (updates.passing_grade_tkp !== undefined) dbPatch.passing_grade_tkp = updates.passing_grade_tkp;
      if (updates.is_public !== undefined) dbPatch.is_public = updates.is_public;
      if (updates.is_featured !== undefined) dbPatch.is_featured = updates.is_featured;
      if (updates.status !== undefined) dbPatch.status = updates.status;
      if (updates.event_starts_at !== undefined) dbPatch.event_starts_at = updates.event_starts_at;
      if (updates.event_ends_at !== undefined) dbPatch.event_ends_at = updates.event_ends_at;

      await supabase
        .from('question_packages')
        .update(dbPatch)
        .eq('id', packageId);
    } catch (err) {
      console.warn('Supabase updateQuestionPackage error:', err);
    }
  }

  const current = getLocal<QuestionPackage[]>(STORAGE_KEYS.PACKAGES, INITIAL_PACKAGES);
  const updated = current.map((p) => (p.id === packageId ? { ...p, ...updates } : p));
  setLocal(STORAGE_KEYS.PACKAGES, updated);
}

export async function deleteQuestionPackage(packageId: string): Promise<void> {
  const uid = await getActiveUserId();
  if (supabase && uid) {
    try {
      await supabase.from('questions').delete().eq('package_id', packageId);
      await supabase.from('question_packages').delete().eq('id', packageId);
    } catch (err) {
      console.warn('Supabase deleteQuestionPackage error:', err);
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
  const uid = await getActiveUserId();
  if (supabase && uid) {
    try {
      await supabase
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
      console.warn('Supabase updateQuestion error:', err);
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
  const uid = await getActiveUserId();
  if (supabase && uid) {
    try {
      await supabase.from('questions').delete().eq('id', questionId);
    } catch (err) {
      console.warn('Supabase deleteQuestion error:', err);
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

  const uid = await getActiveUserId();
  if (supabase && uid) {
    try {
      await supabase.from('questions').insert([
        {
          id: newQId,
          package_id: packageId,
          question_number: q.question_number,
          category: q.category,
          subtopic: q.subtopic || null,
          text: q.text,
          image_url: q.image_url || null,
          options: q.options,
          correct_answer: q.correct_answer,
          discussion_text: q.discussion_text || null,
          tags: q.tags || [],
        },
      ]);
    } catch (err) {
      console.warn('Supabase createQuestion error:', err);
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
