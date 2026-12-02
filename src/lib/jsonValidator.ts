import { Question, QuestionCategory } from '../types';

export interface ValidationResult {
  isValid: boolean;
  questions: Omit<Question, 'id' | 'package_id'>[];
  errors: string[];
  warnings: string[];
}

const VALID_CATEGORIES: QuestionCategory[] = ['TWK', 'TIU', 'TKP', 'SKB'];

/**
 * Strict validator for untrusted JSON question imports.
 */
export function validateQuestionsJSON(rawData: any, defaultSubtopic = 'Umum'): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!rawData || typeof rawData !== 'object') {
    return {
      isValid: false,
      questions: [],
      errors: ['Format JSON tidak valid atau bukan berupa objek/array.'],
      warnings: [],
    };
  }

  const questionsArray: any[] = Array.isArray(rawData)
    ? rawData
    : Array.isArray(rawData.questions)
    ? rawData.questions
    : [];

  if (questionsArray.length === 0) {
    return {
      isValid: false,
      questions: [],
      errors: ['Array soal kosong atau format JSON tidak memiliki list "questions".'],
      warnings: [],
    };
  }

  if (questionsArray.length > 500) {
    warnings.push(`Jumlah soal (${questionsArray.length}) cukup besar. Proses import mungkin membutuhkan beberapa saat.`);
  }

  const validated: Omit<Question, 'id' | 'package_id'>[] = [];
  const seenNumbers = new Set<number>();

  questionsArray.forEach((item, idx) => {
    const qNum = typeof item.question_number === 'number' ? item.question_number : idx + 1;
    const rawText = typeof item.text === 'string' && item.text.trim().length > 0
      ? item.text
      : typeof item.question === 'string'
      ? item.question
      : '';
    const rawSubtopic =
      typeof item.subtopic === 'string' && item.subtopic.trim()
        ? item.subtopic.trim()
        : typeof item.sub_topic === 'string' && item.sub_topic.trim()
        ? item.sub_topic.trim()
        : defaultSubtopic;
    const rawDiscussion =
      typeof item.discussion_text === 'string' && item.discussion_text.trim()
        ? item.discussion_text
        : typeof item.explanation === 'string'
        ? item.explanation
        : '';

    if (seenNumbers.has(qNum)) {
      warnings.push(`Nomor soal ${qNum} terdeteksi duplikat.`);
    } else {
      seenNumbers.add(qNum);
    }

    if (!rawText || rawText.trim().length === 0) {
      errors.push(`Soal No. ${qNum}: Teks pertanyaan ('text') wajib diisi.`);
    }

    if (!item.options || !Array.isArray(item.options) || item.options.length < 2) {
      errors.push(`Soal No. ${qNum}: Opsi jawaban harus berupa array dengan minimal 2 pilihan.`);
    } else {
      const validOptions = item.options.every(
        (opt: any) => opt && typeof opt.key === 'string' && typeof opt.text === 'string'
      );
      if (!validOptions) {
        errors.push(`Soal No. ${qNum}: Setiap opsi harus memiliki properti 'key' (A-E) dan 'text'.`);
      }
    }

    if (!item.correct_answer || typeof item.correct_answer !== 'string') {
      errors.push(`Soal No. ${qNum}: Kunci jawaban ('correct_answer') wajib diisi.`);
    } else if (Array.isArray(item.options)) {
      const keyExists = item.options.some((o: any) => o && o.key === item.correct_answer);
      if (!keyExists) {
        errors.push(`Soal No. ${qNum}: Kunci jawaban '${item.correct_answer}' tidak ditemukan di dalam opsi pilihan.`);
      }
    }

    let category: QuestionCategory = 'TWK';
    if (item.category && VALID_CATEGORIES.includes(item.category.toUpperCase() as QuestionCategory)) {
      category = item.category.toUpperCase() as QuestionCategory;
    } else if (item.category) {
      warnings.push(`Soal No. ${qNum}: Kategori '${item.category}' tidak standar. Disesuaikan menjadi TWK/SKB.`);
    }

    if (category === 'TKP' && Array.isArray(item.options)) {
      const scoresValid = item.options.every(
        (opt: any) => typeof opt.score === 'number' && opt.score >= 1 && opt.score <= 5
      );
      if (!scoresValid) {
        warnings.push(`Soal No. ${qNum} (TKP): Bobot skor opsi disarankan berada di rentang 1 s.d. 5.`);
      }
    }

    validated.push({
      question_number: qNum,
      category,
      subtopic: rawSubtopic,
      text: String(rawText || ''),
      image_url: item.image_url ? String(item.image_url) : null,
      options: Array.isArray(item.options) ? item.options : [],
      correct_answer: String(item.correct_answer || 'A'),
      discussion_text: String(rawDiscussion || ''),
      discussion_image_url: item.discussion_image_url ? String(item.discussion_image_url) : null,
      tags: Array.isArray(item.tags) ? item.tags.map(String) : [category, rawSubtopic],
    });
  });

  return {
    isValid: errors.length === 0,
    questions: errors.length === 0 ? validated : [],
    errors,
    warnings,
  };
}
/**
 * Extracts metadata from an uploaded JSON question file.
 * Reads top-level fields (package_title, category, description, time_limit_minutes)
 * and scans questions[] to collect all unique categories and subtopics found inside.
 */
export interface JSONFileMetadata {
  packageTitle: string;
  topLevelCategory: string; // e.g. "SKD", "SKB"
  description: string;
  timeLimitMinutes: number;
  totalQuestions: number;
  /** All unique (category, subtopic) pairs extracted from questions[] */
  subtopicGroups: {
    category: string;          // e.g. "TWK"
    subtopic: string;          // e.g. "Integritas"
    count: number;
  }[];
  /** Flat list of all unique subtopics for quick display */
  allSubtopics: string[];
  /** All unique question categories found, e.g. ["TWK"] or ["TWK","TIU"] */
  allCategories: string[];
  passingGradeTwk?: number;
  passingGradeTiu?: number;
  passingGradeTkp?: number;
}

export function extractJSONMetadata(rawData: any): JSONFileMetadata | null {
  if (!rawData || typeof rawData !== 'object') return null;

  const questionsArray: any[] = Array.isArray(rawData)
    ? rawData
    : Array.isArray(rawData.questions)
    ? rawData.questions
    : [];

  if (questionsArray.length === 0) return null;

  // Collect (category × subtopic) frequency map
  const groupMap: Record<string, Record<string, number>> = {};
  questionsArray.forEach((q) => {
    const cat = (typeof q.category === 'string' && q.category.trim())
      ? q.category.trim().toUpperCase()
      : 'TWK';
    const rawSub =
      typeof q.subtopic === 'string' && q.subtopic.trim()
        ? q.subtopic.trim()
        : typeof q.sub_topic === 'string' && q.sub_topic.trim()
        ? q.sub_topic.trim()
        : 'Umum';
    if (!groupMap[cat]) groupMap[cat] = {};
    groupMap[cat][rawSub] = (groupMap[cat][rawSub] || 0) + 1;
  });

  const subtopicGroups: JSONFileMetadata['subtopicGroups'] = [];
  const allCategories: string[] = [];
  const allSubtopicsSet = new Set<string>();

  Object.keys(groupMap).sort().forEach((cat) => {
    allCategories.push(cat);
    Object.keys(groupMap[cat]).sort().forEach((sub) => {
      allSubtopicsSet.add(sub);
      subtopicGroups.push({ category: cat, subtopic: sub, count: groupMap[cat][sub] });
    });
  });

  // Infer best ExamCategory label
  const topLevelCategory =
    typeof rawData.category === 'string' && rawData.category.trim()
      ? rawData.category.trim().toUpperCase()
      : allCategories.includes('SKB')
      ? 'SKB'
      : 'SKD';

  const rawTitle =
    typeof rawData.package_title === 'string' && rawData.package_title.trim()
      ? rawData.package_title.trim()
      : typeof rawData.title === 'string' && rawData.title.trim()
      ? rawData.title.trim()
      : '';

  return {
    packageTitle: rawTitle || `Paket Soal ${allCategories.join('/')} (${questionsArray.length} Soal)`,
    topLevelCategory,
    description: typeof rawData.description === 'string' && rawData.description.trim()
      ? rawData.description.trim()
      : `Paket latihan soal ${allCategories.join('/')} sebanyak ${questionsArray.length} soal.`,
    timeLimitMinutes: typeof rawData.time_limit_minutes === 'number' && rawData.time_limit_minutes > 0
      ? rawData.time_limit_minutes
      : Math.max(25, Math.ceil(questionsArray.length * 1.2)),
    totalQuestions: questionsArray.length,
    subtopicGroups,
    allSubtopics: [...allSubtopicsSet],
    allCategories,
    passingGradeTwk: typeof rawData.passing_grade_twk === 'number' ? rawData.passing_grade_twk : 65,
    passingGradeTiu: typeof rawData.passing_grade_tiu === 'number' ? rawData.passing_grade_tiu : 80,
    passingGradeTkp: typeof rawData.passing_grade_tkp === 'number' ? rawData.passing_grade_tkp : 166,
  };
}
