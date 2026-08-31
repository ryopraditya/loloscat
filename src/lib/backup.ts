import { QuestionPackage, ExamResult, MistakeItem, FlashcardDeck, UserProfile } from '../types';

export interface BackupPayload {
  schema_version: number;
  app: string;
  export_date: string;
  user: UserProfile | null;
  packages: QuestionPackage[];
  exam_results: ExamResult[];
  mistake_bank: MistakeItem[];
  flashcard_decks: FlashcardDeck[];
}

export interface BackupValidationResult {
  isValid: boolean;
  error?: string;
  summary?: {
    packagesCount: number;
    resultsCount: number;
    mistakesCount: number;
    decksCount: number;
    exportDate: string;
  };
  payload?: BackupPayload;
}

export function generateBackupData(
  user: UserProfile | null,
  packages: QuestionPackage[],
  results: ExamResult[],
  mistakes: MistakeItem[],
  decks: FlashcardDeck[]
): BackupPayload {
  return {
    schema_version: 1,
    app: 'LolosCAT',
    export_date: new Date().toISOString(),
    user,
    packages,
    exam_results: results,
    mistake_bank: mistakes,
    flashcard_decks: decks,
  };
}

export function validateBackupPayload(raw: any): BackupValidationResult {
  if (!raw || typeof raw !== 'object') {
    return { isValid: false, error: 'Data backup tidak valid atau bukan objek JSON.' };
  }

  const packages = Array.isArray(raw.packages) ? raw.packages : [];
  const results = Array.isArray(raw.exam_results) ? raw.exam_results : [];
  const mistakes = Array.isArray(raw.mistake_bank) ? raw.mistake_bank : [];
  const decks = Array.isArray(raw.flashcard_decks) ? raw.flashcard_decks : [];

  if (packages.length === 0 && results.length === 0 && mistakes.length === 0 && decks.length === 0) {
    return { isValid: false, error: 'File backup kosong tidak memiliki entitas yang dapat dipulihkan.' };
  }

  return {
    isValid: true,
    summary: {
      packagesCount: packages.length,
      resultsCount: results.length,
      mistakesCount: mistakes.length,
      decksCount: decks.length,
      exportDate: raw.export_date || new Date().toISOString(),
    },
    payload: {
      schema_version: raw.schema_version || 1,
      app: raw.app || 'LolosCAT',
      export_date: raw.export_date || new Date().toISOString(),
      user: raw.user || null,
      packages,
      exam_results: results,
      mistake_bank: mistakes,
      flashcard_decks: decks,
    },
  };
}
