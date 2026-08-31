import { describe, it, expect } from 'vitest';
import { generateBackupData, validateBackupPayload } from '../lib/backup';

describe('Backup & Restore (backup.ts)', () => {
  it('generates a versioned backup payload', () => {
    const backup = generateBackupData(null, [], [], [], []);
    expect(backup.schema_version).toBe(1);
    expect(backup.app).toBe('LolosCAT');
    expect(backup.export_date).toBeDefined();
  });

  it('rejects corrupted or empty backup files', () => {
    expect(validateBackupPayload(null).isValid).toBe(false);
    expect(validateBackupPayload({}).isValid).toBe(false);
    expect(validateBackupPayload('string').isValid).toBe(false);
  });

  it('validates a structured backup payload and creates summary', () => {
    const valid = {
      schema_version: 1,
      app: 'LolosCAT',
      export_date: '2026-08-19T00:00:00.000Z',
      packages: [{ id: 'p-1', title: 'Package 1' }],
      exam_results: [{ id: 'r-1', total_score: 400 }],
      mistake_bank: [],
      flashcard_decks: [],
    };

    const res = validateBackupPayload(valid);
    expect(res.isValid).toBe(true);
    expect(res.summary?.packagesCount).toBe(1);
    expect(res.summary?.resultsCount).toBe(1);
  });
});
