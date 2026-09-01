import { describe, it, expect } from 'vitest';
import { parseAndValidateCsv, generateCsvTemplate, sanitizeCsvCell } from '../lib/csvImporter';

describe('CSV Question Importer Engine', () => {
  it('generates a valid CSV template string with expected headers', () => {
    const template = generateCsvTemplate();
    expect(template).toContain('number,category,subtopic,question_text');
    expect(template).toContain('option_a,option_b,option_c,option_d,option_e');
    expect(template).toContain('correct_answer,score_a');
  });

  it('parses valid comma-separated CSV rows correctly', () => {
    const csvContent = `number,category,subtopic,question_text,option_a,option_b,option_c,option_d,option_e,correct_answer,score_a,score_b,score_c,score_d,score_e,discussion
1,TWK,Pancasila,Apa dasar negara Indonesia?,UUD 45,Pancasila,GBHN,Bhinneka,Proklamasi,B,0,5,0,0,0,Pancasila adalah dasar negara.
2,TIU,Deret,2 4 6 8 ...,10,12,14,16,18,A,5,0,0,0,0,Deret beda 2.`;

    const res = parseAndValidateCsv(csvContent);
    expect(res.errors).toHaveLength(0);
    expect(res.validQuestions).toHaveLength(2);
    expect(res.validQuestions[0].category).toBe('TWK');
    expect(res.validQuestions[0].correct_answer).toBe('B');
    expect(res.validQuestions[1].correct_answer).toBe('A');
  });

  it('parses semicolon-delimited CSV (Indonesian Excel standard)', () => {
    const csvContent = `number;category;subtopic;question_text;option_a;option_b;option_c;option_d;option_e;correct_answer;score_a;score_b;score_c;score_d;score_e;discussion
1;TKP;Pelayanan;Sikap saat ada warga komplain;Marah;Dengarkan;Abaikan;Tolak;Tinggalkan;B;1;5;2;1;1;Harus mendengar dengan empati.`;

    const res = parseAndValidateCsv(csvContent);
    expect(res.errors).toHaveLength(0);
    expect(res.validQuestions).toHaveLength(1);
    expect(res.validQuestions[0].category).toBe('TKP');
    expect(res.validQuestions[0].options[1].score).toBe(5);
  });

  it('detects invalid rows and flags missing required fields', () => {
    const csvContent = `number,category,subtopic,question_text,option_a,option_b,option_c,option_d,option_e,correct_answer
1,INVALID_CAT,Subtopic,Soal tanpa opsi cukup,A,B,,,F`;

    const res = parseAndValidateCsv(csvContent);
    expect(res.errors.length).toBeGreaterThan(0);
    expect(res.validQuestions).toHaveLength(0);
  });

  it('flags duplicate question texts', () => {
    const csvContent = `number,category,subtopic,question_text,option_a,option_b,option_c,option_d,option_e,correct_answer
1,TIU,Sub,Teks Soal Yang Sama Persis,A,B,C,D,E,A
2,TIU,Sub,Teks Soal Yang Sama Persis,A,B,C,D,E,A`;

    const res = parseAndValidateCsv(csvContent);
    expect(res.duplicateCount).toBe(1);
  });

  it('escapes dangerous CSV formula injection prefixes safely', () => {
    expect(sanitizeCsvCell('=1+1')).toBe("'=1+1");
    expect(sanitizeCsvCell('@SUM(A1:A10)')).toBe("'@SUM(A1:A10)");
    expect(sanitizeCsvCell('-cmd|/C calc!A0')).toBe("'-cmd|/C calc!A0");
    expect(sanitizeCsvCell('+cmd|/C calc!A0')).toBe("'+cmd|/C calc!A0");
    expect(sanitizeCsvCell('Normal Text')).toBe('Normal Text');
    expect(sanitizeCsvCell('Text with, comma')).toBe('"Text with, comma"');
  });
});
