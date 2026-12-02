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
  // TWK 2026 (+ alias kompatibilitas data lama)
  integritas: 'Integritas',
  nasionalisme: 'Nasionalisme',
  bela_negara: 'Bela Negara',
  empat_konsensus: 'Empat Konsensus Kebangsaan',
  bahasa_indonesia: 'Bahasa Indonesia',
  pilar_negara: 'Empat Konsensus Kebangsaan',
  bahasa_negara: 'Bahasa Indonesia',

  // TKP 2026 (+ alias kompatibilitas data lama)
  pelayanan_publik: 'Pelayanan Publik',
  jejaring_kerja: 'Jejaring Kerja',
  sosial_budaya: 'Sosial Budaya',
  adaptasi_tik: 'Adaptasi terhadap Perkembangan TIK',
  tik: 'Adaptasi terhadap Perkembangan TIK',
  profesionalisme: 'Profesionalisme',
  anti_radikalisme: 'Anti Radikalisme',

  // TIU 2026
  verbal_penalaran_induktif: 'Verbal: Penalaran Induktif',
  verbal_silogisme: 'Verbal: Silogisme',
  verbal_penalaran_analitis: 'Verbal: Penalaran Analitis',
  numerik_berhitung: 'Numerik: Berhitung Cepat',
  numerik_deret: 'Numerik: Deret Bilangan',
  numerik_perbandingan_kuantitatif: 'Numerik: Perbandingan Kuantitatif (2-3 Data)',
  numerik_soal_cerita: 'Numerik: Soal Cerita',
  figural_penalaran_matriks: 'Figural: Penalaran Matriks',
  figural_serial: 'Figural: Serial Gambar',
  figural_analogi: 'Figural: Analogi Gambar',

  // SKB Statistisi Ahli Pertama BPS
  statistik_dasar: 'Statistika Dasar & Probabilitas',
  persiapan_statistik: 'Persiapan Statistik & Teknik Sampling',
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
    const raw = (mod && typeof mod === 'object' && 'default' in mod ? (mod as { default: unknown }).default : mod) as
      | Partial<BlueprintBankFile>
      | undefined;
    if (raw && Array.isArray(raw.questions) && raw.category && raw.sub_topic) {
      files.push({
        exam_type: raw.exam_type || 'SKD',
        category: raw.category,
        sub_topic: raw.sub_topic,
        questions: raw.questions,
      });
    }
  }
  return files.sort((a, b) => a.category.localeCompare(b.category) || a.sub_topic.localeCompare(b.sub_topic));
}

const BANK_FILES: BlueprintBankFile[] = parseBankFiles();
const FILE_BY_SUBTOPIC = new Map<string, BlueprintBankFile>(BANK_FILES.map((f) => [f.sub_topic, f]));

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

function mapBlueprintQuestion(file: BlueprintBankFile, q: BlueprintQuestionItem, questionNumber = 1): Question {
  return {
    id: q.id,
    package_id: 'local-bank',
    question_number: questionNumber,
    category: file.category,
    subtopic: formatSubTopicLabel(file.sub_topic),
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
  };
}

export function getAllLocalQuestions(): Question[] {
  const result: Question[] = [];
  let seq = 1;
  for (const file of BANK_FILES) {
    for (const q of file.questions) {
      result.push(mapBlueprintQuestion(file, q, seq++));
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
  const buckets = BANK_FILES.filter((f) => f.category === category).map((f) =>
    shuffleArray(f.questions.map((q) => mapBlueprintQuestion(f, q)))
  );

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

// Balanced TIU sampling matching BKN 2026 subtest blueprint (35 questions: ~11 Verbal, ~16 Numerik, ~8 Figural)
function sampleTiu2026Balanced(limit = 35): Question[] {
  const quotas: Record<string, number> = {
    verbal_penalaran_induktif: 4,
    verbal_silogisme: 4,
    verbal_penalaran_analitis: 3,
    numerik_berhitung: 4,
    numerik_deret: 4,
    numerik_perbandingan_kuantitatif: 4,
    numerik_soal_cerita: 4,
    figural_penalaran_matriks: 3,
    figural_serial: 3,
    figural_analogi: 2,
  };

  const picked: Question[] = [];
  const usedIds = new Set<string>();

  for (const [subTopic, quota] of Object.entries(quotas)) {
    const file = FILE_BY_SUBTOPIC.get(subTopic);
    if (!file) continue;
    const pool = shuffleArray(file.questions).slice(0, quota);
    for (const q of pool) {
      if (picked.length < limit) {
        picked.push(mapBlueprintQuestion(file, q));
        usedIds.add(q.id);
      }
    }
  }

  if (picked.length < limit) {
    const leftovers = sampleCategoryProportionally('TIU', limit + usedIds.size).filter((q) => !usedIds.has(q.id));
    for (const q of leftovers) {
      if (picked.length >= limit) break;
      picked.push(q);
    }
  }

  return picked;
}

/**
 * Deterministic disjoint slice helper: reorders reversed (newest-first) questions by modulo-3 lanes
 * and tracks per-subtopic offsets across Paket 1, 2, and 3 so every curated package gets a balanced,
 * non-overlapping exact quota even when pool size is 8 (e.g., 3 + 2 + 3).
 */
function pickDisjointSlice(
  subTopic: string,
  cursors: Record<string, number>,
  count: number
): Question[] {
  const file = FILE_BY_SUBTOPIC.get(subTopic);
  if (!file || count <= 0) return [];
  const reversed = [...file.questions].reverse();
  const laned = [
    ...reversed.filter((_, idx) => idx % 3 === 0),
    ...reversed.filter((_, idx) => idx % 3 === 1),
    ...reversed.filter((_, idx) => idx % 3 === 2),
  ];
  const start = cursors[subTopic] || 0;
  cursors[subTopic] = start + count;
  return laned.slice(start, start + count).map((q) => mapBlueprintQuestion(file, q));
}

const CURATED_SKD_BLUEPRINTS: {
  id: string;
  title: string;
  description: string;
  tiuFiguralQuota: { matriks: number; serial: number; analogi: number };
}[] = [
  {
    id: 'local-tryout-skd-2026-1',
    title: 'Tryout SKD CPNS 2026 — Paket 1 (110 Soal)',
    description:
      'Simulasi penuh standar KepmenPANRB No. 674/2026: 30 TWK (@TanyaCPNS & Bahasa Indonesia 2026), 35 TIU (Penalaran Induktif, Perbandingan 2-3 Data, Matriks SVG), dan 45 TKP (@bimbelcpns & Adaptasi TIK).',
    tiuFiguralQuota: { matriks: 3, serial: 3, analogi: 2 },
  },
  {
    id: 'local-tryout-skd-2026-2',
    title: 'Tryout SKD CPNS 2026 — Paket 2 (110 Soal)',
    description:
      'Paket simulasi penuh kedua (100% soal berbeda dari Paket 1 & 3) sesuai kisi-kisi CPNS 2026: Empat Konsensus, Penalaran Induktif, Perbandingan Kuantitatif 3 Data, Penalaran Matriks, & Adaptasi TIK.',
    tiuFiguralQuota: { matriks: 3, serial: 2, analogi: 3 },
  },
  {
    id: 'local-tryout-skd-2026-3',
    title: 'Tryout SKD CPNS 2026 — Paket 3 (110 Soal)',
    description:
      'Paket simulasi penuh ketiga (100% soal berbeda dari Paket 1 & 2) berstandar CAT BKN 2026 untuk evaluasi akhir kesiapan passing grade TWK 65 / TIU 80 / TKP 166.',
    tiuFiguralQuota: { matriks: 3, serial: 3, analogi: 2 },
  },
];

/**
 * Returns 3 deterministic, non-overlapping, full 110-question SKD CPNS 2026 tryout packages.
 */
export function getCuratedSkdTryoutPackages(): QuestionPackage[] {
  const createdAt = '2026-12-03T00:00:00.000Z';
  const cursors: Record<string, number> = {};

  return CURATED_SKD_BLUEPRINTS.map((bp, rawIdx) => {
    // 30 TWK (6 per 5 subtopik)
    const twk = [
      ...pickDisjointSlice('nasionalisme', cursors, 6),
      ...pickDisjointSlice('integritas', cursors, 6),
      ...pickDisjointSlice('bela_negara', cursors, 6),
      ...pickDisjointSlice('empat_konsensus', cursors, 6),
      ...pickDisjointSlice('bahasa_indonesia', cursors, 6),
    ];

    // 35 TIU (11 Verbal + 16 Numerik + 8 Figural)
    const tiu = [
      ...pickDisjointSlice('verbal_penalaran_induktif', cursors, 4),
      ...pickDisjointSlice('verbal_silogisme', cursors, 4),
      ...pickDisjointSlice('verbal_penalaran_analitis', cursors, 3),
      ...pickDisjointSlice('numerik_berhitung', cursors, 4),
      ...pickDisjointSlice('numerik_deret', cursors, 4),
      ...pickDisjointSlice('numerik_perbandingan_kuantitatif', cursors, 4),
      ...pickDisjointSlice('numerik_soal_cerita', cursors, 4),
      ...pickDisjointSlice('figural_penalaran_matriks', cursors, bp.tiuFiguralQuota.matriks),
      ...pickDisjointSlice('figural_serial', cursors, bp.tiuFiguralQuota.serial),
      ...pickDisjointSlice('figural_analogi', cursors, bp.tiuFiguralQuota.analogi),
    ];

    // 45 TKP (8 + 7 + 7 + 8 + 8 + 7 = 45)
    const tkp = [
      ...pickDisjointSlice('pelayanan_publik', cursors, 8),
      ...pickDisjointSlice('jejaring_kerja', cursors, 7),
      ...pickDisjointSlice('sosial_budaya', cursors, 7),
      ...pickDisjointSlice('adaptasi_tik', cursors, 8),
      ...pickDisjointSlice('profesionalisme', cursors, 8),
      ...pickDisjointSlice('anti_radikalisme', cursors, 7),
    ];

    const combined = [...twk, ...tiu, ...tkp].map((q, idx) => ({
      ...q,
      package_id: bp.id,
      question_number: idx + 1,
    }));

    return {
      id: bp.id,
      title: bp.title,
      category: 'SKD',
      description: bp.description,
      total_questions: combined.length,
      time_limit_minutes: 100,
      passing_grade_twk: 65,
      passing_grade_tiu: 80,
      passing_grade_tkp: 166,
      is_public: true,
      is_featured: rawIdx === 0,
      status: 'PUBLISHED',
      created_at: createdAt,
      questions: combined,
    };
  });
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
    const tiu = sampleTiu2026Balanced(35);
    const tkp = sampleCategoryProportionally('TKP', 45);
    const combined = [...twk, ...tiu, ...tkp].map((q, idx) => ({
      ...q,
      question_number: idx + 1,
    }));

    return {
      id: `local-random-skd-${stamp}`,
      title: `Try Out Acak SKD 2026 (${combined.length} Soal)`,
      category: 'SKD',
      description: `Paket acak proporsional CPNS 2026 dari Bank Soal Lokal: ${twk.length} TWK, ${tiu.length} TIU, ${tkp.length} TKP.`,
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
    description: 'Latihan terfokus dari Bank Soal Lokal JSON 2026.',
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
