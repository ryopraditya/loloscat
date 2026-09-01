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
 * Calculates Jaccard similarity coefficient between two strings based on 3-character n-grams.
 */
export function calculateTextSimilarity(textA: string, textB: string): number {
  const normA = normalizeTextFingerprint(textA);
  const normB = normalizeTextFingerprint(textB);

  if (normA === normB) return 1.0;
  if (!normA || !normB) return 0.0;

  const getTrigrams = (str: string) => {
    const set = new Set<string>();
    for (let i = 0; i <= str.length - 3; i++) {
      set.add(str.substring(i, i + 3));
    }
    return set;
  };

  const triA = getTrigrams(normA);
  const triB = getTrigrams(normB);

  if (triA.size === 0 || triB.size === 0) return 0.0;

  let intersection = 0;
  triA.forEach((tri) => {
    if (triB.has(tri)) intersection++;
  });

  const union = triA.size + triB.size - intersection;
  return union > 0 ? intersection / union : 0;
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

  // 4. Duplicate Detection (pairwise comparison)
  for (let i = 0; i < questions.length; i++) {
    for (let j = i + 1; j < questions.length; j++) {
      const textA = questions[i]?.text || '';
      const textB = questions[j]?.text || '';
      if (textA.length > 20 && textB.length > 20) {
        const similarity = calculateTextSimilarity(textA, textB);
        if (similarity >= 0.85) {
          duplicatePairs.push({
            q1Index: i,
            q2Index: j,
            similarity: Math.round(similarity * 100),
            sampleText: textA.slice(0, 80) + '...',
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
