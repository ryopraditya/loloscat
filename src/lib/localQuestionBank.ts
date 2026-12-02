import { Question, QuestionCategory, QuestionPackage } from '../types';
import { DEFAULT_FORMATION_ID, getFormationById } from './formations';

export interface BlueprintQuestionItem {
  id: string;
  question: string;
  image_url: string | null;
  options: { key: string; text: string; score: number }[];
  correct_answer: string;
  explanation: string;
  difficulty?: string;
}

export interface BlueprintBankFile {
  exam_type: string;
  category: QuestionCategory;
  sub_topic: string;
  questions: BlueprintQuestionItem[];
}

export interface LocalSubTopicStat {
  subTopic: string;
  label: string;
  category: QuestionCategory;
  examType: string;
  count: number;
}

export interface LocalBankSummary {
  total: number;
  byCategory: Record<QuestionCategory, number>;
  subTopics: LocalSubTopicStat[];
}

const SUBTOPIC_LABELS: Record<string, string> = {
  integritas: 'Integritas',
  nasionalisme: 'Nasionalisme',
  bela_negara: 'Bela Negara',
  pilar_negara: 'Pilar Negara',
  bahasa_negara: 'Bahasa Negara',
  pelayanan_publik: 'Pelayanan Publik',
  jejaring_kerja: 'Jejaring Kerja',
  sosial_budaya: 'Sosial Budaya',
  tik: 'Teknologi Informasi & Komunikasi',
  profesionalisme: 'Profesionalisme',
  anti_radikalisme: 'Anti Radikalisme',
  numerik_deret: 'Numerik Deret',
  numerik_soal_cerita: 'Numerik Soal Cerita',
  verbal_silogisme: 'Verbal Silogisme',
  statistik_dasar: 'Statistika Dasar & Probabilitas',
  persiapan_statistik: 'Persiapan Statistik & Sampling',
  pengumpulan_data: 'Pengumpulan Data (Sensus & Survei)',
  pengolahan_data: 'Pengolahan & Validasi Data',
  analisis_data: 'Analisis Data & Indikator BPS',
  diseminasi_regulasi: 'Diseminasi & UU No. 16/1997',
};

const rawModules = import.meta.glob('../data/questions/*.json', { eager: true }) as Record<
  string,
  { default?: unknown } | unknown
>;

function parseBankFiles(): BlueprintBankFile[] {
  const files: BlueprintBankFile[] = [];
  for (const [filePath, mod] of Object.entries(rawModules)) {
    if (filePath.endsWith('/manifest.json') || filePath.endsWith('\\manifest.json')) {
      continue;
    }
    const raw = (mod && typeof mod === 'object' && 'default' in mod ? (mod as { default: unknown }).default : mod) as Partial<BlueprintBankFile> | undefined;
    if (raw && Array.isArray(raw.questions) && raw.category && raw.sub_topic) {
      files.push({
        exam_type: raw.exam_type || 'SKD',
        category: raw.category,
        sub_topic: raw.sub_topic,
        questions: raw.questions,
      });
    }
  }
  return files;
}

const BANK_FILES: BlueprintBankFile[] = parseBankFiles();

export function formatSubTopicLabel(subTopic: string): string {
  if (SUBTOPIC_LABELS[subTopic]) return SUBTOPIC_LABELS[subTopic];
  return subTopic
    .split('_')
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ''))
    .join(' ');
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getAllLocalQuestions(): Question[] {
  const result: Question[] = [];
  let seq = 1;
  for (const file of BANK_FILES) {
    const readableSubTopic = formatSubTopicLabel(file.sub_topic);
    for (const q of file.questions) {
      result.push({
        id: q.id,
        package_id: 'local-bank',
        question_number: seq++,
        category: file.category,
        subtopic: readableSubTopic,
        text: q.question,
        image_url: q.image_url,
        options: q.options.map((o) => ({
          key: o.key,
          text: o.text,
          score: o.score,
        })),
        correct_answer: q.correct_answer,
        discussion_text: q.explanation,
        tags: [file.sub_topic, file.exam_type, q.difficulty || 'medium'],
      });
    }
  }
  return result;
}

export function getLocalBankSummary(): LocalBankSummary {
  const byCategory: Record<QuestionCategory, number> = {
    TWK: 0,
    TIU: 0,
    TKP: 0,
    SKB: 0,
  };
  const subTopics: LocalSubTopicStat[] = [];
  let total = 0;

  for (const file of BANK_FILES) {
    const count = file.questions.length;
    total += count;
    byCategory[file.category] = (byCategory[file.category] || 0) + count;
    subTopics.push({
      subTopic: file.sub_topic,
      label: formatSubTopicLabel(file.sub_topic),
      category: file.category,
      examType: file.exam_type,
      count,
    });
  }

  subTopics.sort((a, b) => a.category.localeCompare(b.category) || a.label.localeCompare(b.label));

  return {
    total,
    byCategory,
    subTopics,
  };
}

function sampleCategoryProportionally(category: QuestionCategory, limit: number): Question[] {
  const buckets = BANK_FILES.filter((f) => f.category === category).map((f) => {
    const readable = formatSubTopicLabel(f.sub_topic);
    return shuffleArray(
      f.questions.map<Question>((q) => ({
        id: q.id,
        category: f.category,
        subtopic: readable,
        text: q.question,
        image_url: q.image_url,
        options: q.options.map((o) => ({ ...o })),
        correct_answer: q.correct_answer,
        discussion_text: q.explanation,
        tags: [f.sub_topic, f.exam_type, q.difficulty || 'medium'],
      }))
    );
  });

  const picked: Question[] = [];
  let round = 0;
  while (picked.length < limit) {
    let addedInRound = false;
    for (const bucket of buckets) {
      if (round < bucket.length && picked.length < limit) {
        picked.push(bucket[round]);
        addedInRound = true;
      }
    }
    if (!addedInRound) break;
    round++;
  }
  return picked;
}

export interface RandomTryoutOptions {
  category?: QuestionCategory;
  subTopics?: string[];
  count?: number;
  formationId?: string;
}

/**
 * Builds an immediately runnable QuestionPackage from the bundled local JSON bank.
 */
export function generateRandomTryoutPackage(
  mode: 'SKD' | 'SKB' | 'DRILL',
  opts: RandomTryoutOptions = {}
): QuestionPackage {
  const stamp = Date.now().toString(36);

  if (mode === 'SKD') {
    const twk = sampleCategoryProportionally('TWK', 30);
    const tiu = sampleCategoryProportionally('TIU', 35);
    const tkp = sampleCategoryProportionally('TKP', 45);
    const combined = [...twk, ...tiu, ...tkp].map((q, idx) => ({
      ...q,
      question_number: idx + 1,
    }));

    return {
      id: `local-random-skd-${stamp}`,
      title: `Try Out Acak SKD (${combined.length} Soal)`,
      category: 'SKD',
      description: `Paket acak proporsional dari Bank Soal Lokal: ${twk.length} TWK, ${tiu.length} TIU, ${tkp.length} TKP.`,
      total_questions: combined.length,
      time_limit_minutes: 100,
      passing_grade_twk: 65,
      passing_grade_tiu: 80,
      passing_grade_tkp: 166,
      is_public: true,
      created_at: new Date().toISOString(),
      questions: combined,
    };
  }

  if (mode === 'SKB') {
    const formation = getFormationById(opts.formationId || DEFAULT_FORMATION_ID);
    const skb = sampleCategoryProportionally('SKB', opts.count || 100).map((q, idx) => ({
      ...q,
      question_number: idx + 1,
    }));

    return {
      id: `local-random-skb-${stamp}`,
      title: `Try Out SKB ${formation.name} (${skb.length} Soal)`,
      category: 'SKB',
      formation: formation.id,
      description: `Simulasi SKB Formasi ${formation.name} (${formation.agency}) dari Bank Soal Lokal berstandar CAT BKN.`,
      total_questions: skb.length,
      time_limit_minutes: formation.defaultDurationMinutes,
      passing_grade_twk: 65,
      passing_grade_tiu: 80,
      passing_grade_tkp: 166,
      is_public: true,
      created_at: new Date().toISOString(),
      questions: skb,
    };
  }

  // DRILL mode
  const all = getAllLocalQuestions();
  let filtered = all;
  if (opts.category) {
    filtered = filtered.filter((q) => q.category === opts.category);
  }
  if (opts.subTopics && opts.subTopics.length > 0) {
    const targets = new Set(opts.subTopics.map((s) => s.toLowerCase()));
    filtered = filtered.filter(
      (q) =>
        (q.subtopic && targets.has(q.subtopic.toLowerCase())) ||
        q.tags?.some((t) => targets.has(t.toLowerCase()))
    );
  }
  const limit = opts.count || 20;
  const selected = shuffleArray(filtered)
    .slice(0, limit)
    .map((q, idx) => ({
      ...q,
      question_number: idx + 1,
    }));

  return {
    id: `local-drill-${stamp}`,
    title: `Drill Cepat ${opts.category || 'Campuran'} (${selected.length} Soal)`,
    category: 'DRILL',
    description: 'Latihan terfokus dari Bank Soal Lokal JSON.',
    total_questions: selected.length,
    time_limit_minutes: Math.max(15, Math.ceil(selected.length * 1.2)),
    passing_grade_twk: 65,
    passing_grade_tiu: 80,
    passing_grade_tkp: 166,
    is_public: true,
    created_at: new Date().toISOString(),
    questions: selected,
  };
}
