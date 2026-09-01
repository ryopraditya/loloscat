import { Question, QuestionCategory, QuestionOption } from '../types';

export interface CsvValidationError {
  row: number;
  field?: string;
  message: string;
}

export interface CsvParseResult {
  validQuestions: Omit<Question, 'id' | 'package_id'>[];
  errors: CsvValidationError[];
  duplicateCount: number;
  totalRows: number;
}

/**
 * Robust RFC 4180 compliant CSV line tokenizer
 */
function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  // Auto-detect delimiter from first non-empty line
  const firstLine = csvText.split(/\r?\n/).find((l) => l.trim().length > 0) || '';
  const delimiter = (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ';' : ',';

  let i = 0;
  while (i < csvText.length) {
    const char = csvText[i];
    const nextChar = csvText[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentField += '"';
        i += 2;
        continue;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === delimiter) {
        currentRow.push(currentField.trim());
        currentField = '';
      } else if (char === '\r') {
        if (nextChar === '\n') i++;
        currentRow.push(currentField.trim());
        if (currentRow.some((f) => f.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = '';
      } else if (char === '\n') {
        currentRow.push(currentField.trim());
        if (currentRow.some((f) => f.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = '';
      } else {
        currentField += char;
      }
    }
    i++;
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((f) => f.length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
}

/**
 * Parses and validates CSV question data
 */
export function parseAndValidateCsv(csvContent: string): CsvParseResult {
  const rows = parseCsvRows(csvContent);
  const errors: CsvValidationError[] = [];
  const validQuestions: Omit<Question, 'id' | 'package_id'>[] = [];
  const seenTexts = new Set<string>();
  let duplicateCount = 0;

  if (rows.length === 0) {
    errors.push({ row: 0, message: 'File CSV kosong atau tidak memiliki baris data.' });
    return { validQuestions, errors, duplicateCount, totalRows: 0 };
  }

  // Header mapping
  const headers = rows[0].map((h) => h.toLowerCase().trim().replace(/[\s_-]+/g, ''));
  const getIndex = (aliases: string[]) => {
    return headers.findIndex((h) => aliases.some((a) => h.includes(a.toLowerCase())));
  };

  const idxNum = getIndex(['number', 'no', 'nomor', 'numb']);
  const idxCat = getIndex(['category', 'kategori', 'tipe', 'cat']);
  const idxSub = getIndex(['subtopic', 'subkategori', 'materi', 'topik']);
  const idxText = getIndex(['question', 'soal', 'pertanyaan', 'text']);
  const idxOptA = getIndex(['optiona', 'opsia', 'a']);
  const idxOptB = getIndex(['optionb', 'opsib', 'b']);
  const idxOptC = getIndex(['optionc', 'opsic', 'c']);
  const idxOptD = getIndex(['optiond', 'opsid', 'd']);
  const idxOptE = getIndex(['optione', 'opsie', 'e']);
  const idxAns = getIndex(['correct', 'jawaban', 'kunci', 'key', 'ans']);
  const idxScoreA = getIndex(['scorea', 'skora', 'poina']);
  const idxScoreB = getIndex(['scoreb', 'skorb', 'poinb']);
  const idxScoreC = getIndex(['scorec', 'skorc', 'poinc']);
  const idxScoreD = getIndex(['scored', 'skord', 'poind']);
  const idxScoreE = getIndex(['scoree', 'skore', 'poine']);
  const idxDisc = getIndex(['discussion', 'pembahasan', 'penjelasan', 'disc']);
  const idxImg = getIndex(['imageurl', 'gambar', 'img']);
  const idxDiscImg = getIndex(['discussionimage', 'gambarpembahasan', 'discimg']);

  if (idxText === -1 || idxOptA === -1 || idxOptB === -1 || idxAns === -1) {
    errors.push({
      row: 1,
      message: 'Format header CSV tidak valid. Wajib memiliki kolom: question_text, option_a, option_b, correct_answer.',
    });
    return { validQuestions, errors, duplicateCount, totalRows: rows.length - 1 };
  }

  const validCategories: QuestionCategory[] = ['TWK', 'TIU', 'TKP', 'SKB'];

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const rowNum = r + 1;

    const rawText = row[idxText] || '';
    if (!rawText.trim()) {
      errors.push({ row: rowNum, field: 'question_text', message: 'Teks butir soal kosong.' });
      continue;
    }

    // Duplicate detection
    const normalizedText = rawText.trim().toLowerCase();
    if (seenTexts.has(normalizedText)) {
      duplicateCount++;
    }
    seenTexts.add(normalizedText);

    // Category check
    let category: QuestionCategory = 'TWK';
    if (idxCat !== -1 && row[idxCat]) {
      const rawCat = row[idxCat].toUpperCase().trim();
      if (rawCat === 'TKP' || rawCat === 'TIU' || rawCat === 'TWK') {
        category = rawCat as QuestionCategory;
      } else if (rawCat.includes('SKB') || rawCat.includes('ARSIP')) {
        category = 'SKB';
      } else {
        errors.push({
          row: rowNum,
          field: 'category',
          message: `Kategori '${row[idxCat]}' tidak dikenali. Gunakan: TWK, TIU, TKP, atau SKB.`,
        });
        continue;
      }
    }

    // Options
    const optA = row[idxOptA] || '';
    const optB = row[idxOptB] || '';
    const optC = idxOptC !== -1 ? row[idxOptC] || '' : '';
    const optD = idxOptD !== -1 ? row[idxOptD] || '' : '';
    const optE = idxOptE !== -1 ? row[idxOptE] || '' : '';

    if (!optA || !optB) {
      errors.push({
        row: rowNum,
        field: 'options',
        message: 'Opsi A dan Opsi B wajib diisi.',
      });
      continue;
    }

    const options: QuestionOption[] = [
      { key: 'A', text: optA, score: idxScoreA !== -1 && row[idxScoreA] ? parseInt(row[idxScoreA], 10) : undefined },
      { key: 'B', text: optB, score: idxScoreB !== -1 && row[idxScoreB] ? parseInt(row[idxScoreB], 10) : undefined },
    ];
    if (optC) options.push({ key: 'C', text: optC, score: idxScoreC !== -1 && row[idxScoreC] ? parseInt(row[idxScoreC], 10) : undefined });
    if (optD) options.push({ key: 'D', text: optD, score: idxScoreD !== -1 && row[idxScoreD] ? parseInt(row[idxScoreD], 10) : undefined });
    if (optE) options.push({ key: 'E', text: optE, score: idxScoreE !== -1 && row[idxScoreE] ? parseInt(row[idxScoreE], 10) : undefined });

    // Correct Answer check
    const rawAns = (row[idxAns] || '').toUpperCase().trim();
    if (!['A', 'B', 'C', 'D', 'E'].includes(rawAns)) {
      errors.push({
        row: rowNum,
        field: 'correct_answer',
        message: `Kunci jawaban '${rawAns}' tidak valid. Harus huruf A, B, C, D, atau E.`,
      });
      continue;
    }

    const parsedQuestion: Omit<Question, 'id' | 'package_id'> = {
      question_number: idxNum !== -1 && row[idxNum] ? parseInt(row[idxNum], 10) || (validQuestions.length + 1) : validQuestions.length + 1,
      category,
      subtopic: idxSub !== -1 && row[idxSub] ? row[idxSub].trim() : 'Umum',
      text: rawText.trim(),
      options,
      correct_answer: rawAns,
      discussion_text: idxDisc !== -1 ? row[idxDisc]?.trim() : undefined,
      image_url: idxImg !== -1 ? row[idxImg]?.trim() || undefined : undefined,
      discussion_image_url: idxDiscImg !== -1 ? row[idxDiscImg]?.trim() || undefined : undefined,
    };

    validQuestions.push(parsedQuestion);
  }

  return {
    validQuestions,
    errors,
    duplicateCount,
    totalRows: rows.length - 1,
  };
}

/**
 * Safely sanitizes a field for CSV export, escaping formula injection (=, +, -, @, tab, cr)
 * and properly quoting fields with commas, quotes, or newlines.
 */
export function sanitizeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  let str = String(value);

  // Neutralize CSV Formula Injection vulnerabilities (DDE / Excel Command Execution)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = "'" + str;
  }

  // Quote if contains commas, quotes, or newlines
  if (/[",\n\r]/.test(str)) {
    str = `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}

/**
 * Generates an empty / formatted sample CSV template
 */
export function generateCsvTemplate(): string {
  const headers = [
    'number',
    'category',
    'subtopic',
    'question_text',
    'option_a',
    'option_b',
    'option_c',
    'option_d',
    'option_e',
    'correct_answer',
    'score_a',
    'score_b',
    'score_c',
    'score_d',
    'score_e',
    'discussion',
    'image_url',
    'discussion_image_url',
  ];

  const sampleRows = [
    [
      '1',
      'TWK',
      'Pancasila',
      '"Nilai instrumental Pancasila dalam ketatanegaraan RI tertuang dalam..."',
      '"UUD NRI Tahun 1945 dan peraturan perundang-undangan"',
      '"Adat istiadat suku bangsa"',
      '"Dekrit Presiden 5 Juli 1959 semata"',
      '"Norma moral subjektif"',
      '"Perjanjian internasional bilateral"',
      'A',
      '5', '0', '0', '0', '0',
      '"Nilai instrumental merupakan penjabaran nilai dasar Pancasila ke dalam norma hukum positif."',
      '',
      '',
    ],
    [
      '2',
      'TKP',
      'Pelayanan Publik',
      '"Saat melayani antrean ramai, sistem jaringan komputer kantor Anda mengalami gangguan mendadak. Tindakan Anda:"',
      '"Meminta warga pulang dan datang besok"',
      '"Menjelaskan kendala secara santun dan segera beralih mencatat manual agar pelayanan tidak berhenti"',
      '"Menunggu petugas IT datang sambil istirahat"',
      '"Mengeluhkan jaringan di depan warga"',
      '"Menutup loket sepihak"',
      'B',
      '1', '5', '2', '1', '1',
      '"Pelayanan publik prima menuntut inisiatif dan kesigapan saat terjadi kendala teknis (Skor 5: Opsi B)."',
      '',
      '',
    ],
  ];

  return [headers.join(','), ...sampleRows.map((r) => r.join(','))].join('\n');
}
