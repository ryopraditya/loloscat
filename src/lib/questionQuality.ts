import { Question, QuestionPackage } from '../types';

export interface QualityIssue {
  type: 'ERROR' | 'WARNING' | 'SUGGESTION';
  code: string;
  message: string;
  questionIndex?: number;
  questionNumber?: number;
}

export interface QuestionQualityReport {
  isValid: boolean;
  totalQuestions: number;
  errorCount: number;
  warningCount: number;
  issues: QualityIssue[];
  duplicatePairs: { q1Index: number; q2Index: number; similarity: number; sampleText: string }[];
}

/**
 * Normalizes question text for fingerprinting.
 */
export function normalizeTextFingerprint(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extracts trigram set from text for high-performance Jaccard similarity.
 */
export function getTrigramSet(text: string): Set<string> {
  const norm = normalizeTextFingerprint(text);
  const set = new Set<string>();
  for (let i = 0; i <= norm.length - 3; i++) {
    set.add(norm.substring(i, i + 3));
  }
  return set;
}

/**
 * Calculates fast Jaccard similarity from precomputed Set<string>.
 */
export function calculateSetSimilarity(setA: Set<string>, setB: Set<string>): number {
  if (setA.size === 0 || setB.size === 0) return 0.0;
  const [small, large] = setA.size < setB.size ? [setA, setB] : [setB, setA];
  let intersection = 0;
  small.forEach((item) => {
    if (large.has(item)) intersection++;
  });
  const union = setA.size + setB.size - intersection;
  return union > 0 ? intersection / union : 0;
}

/**
 * Calculates Jaccard similarity coefficient between two strings based on 3-character n-grams.
 */
export function calculateTextSimilarity(textA: string, textB: string): number {
  const normA = normalizeTextFingerprint(textA);
  const normB = normalizeTextFingerprint(textB);

  if (normA === normB) return 1.0;
  if (!normA || !normB) return 0.0;

  const setA = getTrigramSet(normA);
  const setB = getTrigramSet(normB);
  return calculateSetSimilarity(setA, setB);
}

/**
 * Validates LaTeX syntax in a string for common malformed expressions.
 */
export function validateLatexSyntax(content: string): { isValid: boolean; error?: string } {
  let openBraces = 0;
  for (let i = 0; i < content.length; i++) {
    if (content[i] === '{' && (i === 0 || content[i - 1] !== '\\')) {
      openBraces++;
    } else if (content[i] === '}' && (i === 0 || content[i - 1] !== '\\')) {
      openBraces--;
      if (openBraces < 0) {
        return { isValid: false, error: 'Kurung kurawal tutup `}` berlebih tanpa pembuka yang sesuai.' };
      }
    }
  }

  if (openBraces !== 0) {
    return { isValid: false, error: `Terdapat ${openBraces} kurung kurawal buka \`{\` yang belum ditutup.` };
  }

  return { isValid: true };
}

/**
 * Audits a package of questions for quality, completeness, and duplicate content.
 */
export function auditQuestionPackageQuality(
  questions: Omit<Question, 'id' | 'package_id'>[] | Question[]
): QuestionQualityReport {
  const issues: QualityIssue[] = [];
  const duplicatePairs: { q1Index: number; q2Index: number; similarity: number; sampleText: string }[] = [];

  let errorCount = 0;
  let warningCount = 0;

  questions.forEach((q, idx) => {
    const qNum = q.question_number || idx + 1;

    // 1. Check empty question text
    if (!q.text || q.text.trim().length === 0) {
      issues.push({
        type: 'ERROR',
        code: 'EMPTY_TEXT',
        message: `Soal #${qNum}: Teks soal kosong.`,
        questionIndex: idx,
        questionNumber: qNum,
      });
      errorCount++;
    }

    // 2. Check options count and validity
    if (!q.options || q.options.length < 4) {
      issues.push({
        type: 'ERROR',
        code: 'INSUFFICIENT_OPTIONS',
        message: `Soal #${qNum}: Pilihan jawaban kurang dari 4 opsi (ditemukan ${q.options?.length || 0}).`,
        questionIndex: idx,
        questionNumber: qNum,
      });
      errorCount++;
    }

    if (q.options && q.options.length > 0) {
      // Check empty option text
      q.options.forEach((opt) => {
        if (!opt.text || opt.text.trim().length === 0) {
          issues.push({
            type: 'ERROR',
            code: 'EMPTY_OPTION_TEXT',
            message: `Soal #${qNum}: Teks opsi ${opt.key} masih kosong.`,
            questionIndex: idx,
            questionNumber: qNum,
          });
          errorCount++;
        }
      });

      // Check correct answer key validity
      const correctOptionExists = q.options.some((o) => o.key.toUpperCase() === (q.correct_answer || '').toUpperCase());
      if (!correctOptionExists && q.category !== 'TKP') {
        issues.push({
          type: 'ERROR',
          code: 'INVALID_CORRECT_KEY',
          message: `Soal #${qNum}: Kunci jawaban '${q.correct_answer}' tidak cocok dengan opsi yang tersedia.`,
          questionIndex: idx,
          questionNumber: qNum,
        });
        errorCount++;
      }

      // Check TKP scoring weight completeness (1-5)
      if (q.category === 'TKP') {
        const scores = q.options.map((o) => o.score ?? 0);
        const hasZero = scores.some((s) => s <= 0);
        if (hasZero) {
          issues.push({
            type: 'WARNING',
            code: 'TKP_ZERO_SCORE',
            message: `Soal #${qNum} (TKP): Terdapat opsi dengan bobot <= 0. Standar BKN TKP berbobot 1 s.d. 5.`,
            questionIndex: idx,
            questionNumber: qNum,
          });
          warningCount++;
        }
      }
    }

    // 3. Check discussion text
    if (!q.discussion_text || q.discussion_text.trim().length === 0) {
      issues.push({
        type: 'WARNING',
        code: 'MISSING_DISCUSSION',
        message: `Soal #${qNum}: Tidak memiliki teks pembahasan konsep.`,
        questionIndex: idx,
        questionNumber: qNum,
      });
      warningCount++;
    } else {
      // Validate LaTeX inside discussion
      const latexCheck = validateLatexSyntax(q.discussion_text);
      if (!latexCheck.isValid) {
        issues.push({
          type: 'WARNING',
          code: 'MALFORMED_LATEX',
          message: `Soal #${qNum}: LaTeX pada pembahasan memiliki format tidak valid: ${latexCheck.error}`,
          questionIndex: idx,
          questionNumber: qNum,
        });
        warningCount++;
      }
    }

    // Also validate LaTeX inside question text
    if (q.text) {
      const latexCheck = validateLatexSyntax(q.text);
      if (!latexCheck.isValid) {
        issues.push({
          type: 'WARNING',
          code: 'MALFORMED_LATEX',
          message: `Soal #${qNum}: LaTeX pada soal memiliki format tidak valid: ${latexCheck.error}`,
          questionIndex: idx,
          questionNumber: qNum,
        });
        warningCount++;
      }
    }
  });

  // 4. Duplicate Detection (Length-pruned Jaccard pairwise comparison)
  const trigramSets = questions.map((q) => (q.text && q.text.length > 20 ? getTrigramSet(q.text) : null));
  const textLengths = questions.map((q) => (q.text ? q.text.length : 0));

  for (let i = 0; i < questions.length; i++) {
    const setA = trigramSets[i];
    if (!setA || setA.size === 0) continue;
    const lenA = textLengths[i];

    for (let j = i + 1; j < questions.length; j++) {
      const setB = trigramSets[j];
      if (!setB || setB.size === 0) continue;
      const lenB = textLengths[j];

      // Quick integer length check: if character length differs by > 20%, Jaccard cannot reach 85%
      const minLen = Math.min(lenA, lenB);
      const maxLen = Math.max(lenA, lenB);
      if (maxLen > 0 && minLen / maxLen < 0.8) continue;

      const minSize = Math.min(setA.size, setB.size);
      const maxSize = Math.max(setA.size, setB.size);
      if (minSize / maxSize < 0.8) continue;

      const similarity = calculateSetSimilarity(setA, setB);
      if (similarity >= 0.85) {
        duplicatePairs.push({
          q1Index: i,
          q2Index: j,
          similarity: Math.round(similarity * 100),
          sampleText: (questions[i]?.text || '').slice(0, 80) + '...',
        });
        issues.push({
          type: 'WARNING',
          code: 'POTENTIAL_DUPLICATE',
          message: `Kemungkinan duplikasi (${Math.round(similarity * 100)}% kemiripan) antara Soal #${(questions[i].question_number || i + 1)} dan Soal #${(questions[j].question_number || j + 1)}.`,
          questionIndex: i,
          questionNumber: questions[i].question_number || i + 1,
        });
        warningCount++;
      }
    }
  }

  // 5. Suspicious Answer Pattern Detection (e.g. 4+ consecutive identical answers or severe distribution skew)
  if (questions.length >= 4) {
    let consecutiveCount = 1;
    for (let i = 1; i < questions.length; i++) {
      const prevKey = questions[i - 1]?.correct_answer;
      const currKey = questions[i]?.correct_answer;
      if (prevKey && currKey && prevKey === currKey && questions[i].category !== 'TKP') {
        consecutiveCount++;
        if (consecutiveCount >= 4) {
          issues.push({
            type: 'WARNING',
            code: 'SUSPICIOUS_CONSECUTIVE_KEYS',
            message: `Pola jawaban mencurigakan: ${consecutiveCount} butir soal berturut-turut memiliki kunci jawaban '${currKey}' (Soal #${(questions[i - consecutiveCount + 1].question_number || i - consecutiveCount + 2)} s.d. #${(questions[i].question_number || i + 1)}). Periksa kembali hasil digitasi.`,
            questionIndex: i,
            questionNumber: questions[i].question_number || i + 1,
          });
          warningCount++;
        }
      } else {
        consecutiveCount = 1;
      }
    }

    // Check extreme distribution skew
    if (questions.length >= 15) {
      const keyCounts: Record<string, number> = {};
      let totalNonTkp = 0;
      questions.forEach((q) => {
        if (q.category !== 'TKP' && q.correct_answer) {
          keyCounts[q.correct_answer] = (keyCounts[q.correct_answer] || 0) + 1;
          totalNonTkp++;
        }
      });

      if (totalNonTkp >= 15) {
        Object.entries(keyCounts).forEach(([k, count]) => {
          const ratio = count / totalNonTkp;
          if (ratio >= 0.5) {
            issues.push({
              type: 'WARNING',
              code: 'SKEWED_ANSWER_DISTRIBUTION',
              message: `Distribusi kunci jawaban sangat timpang: Opsi '${k}' mendominasi ${Math.round(ratio * 100)}% (${count}/${totalNonTkp}) dari seluruh soal.`,
            });
            warningCount++;
          }
        });
      }
    }
  }

  return {
    isValid: errorCount === 0,
    totalQuestions: questions.length,
    errorCount,
    warningCount,
    issues,
    duplicatePairs,
  };
}
