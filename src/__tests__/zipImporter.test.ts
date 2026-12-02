import JSZip from 'jszip';
import { describe, it, expect, vi } from 'vitest';
import {
  AI_PROMPT_PRESETS,
  buildAiTryoutPrompt,
  extractTryoutZip,
  generateSampleTryoutZipBlob,
} from '../lib/zipImporter';

describe('ZIP Tryout Importer & AI Prompt Generator (zipImporter.ts)', () => {
  it('generates sample ZIP and round-trips JSON + SVG image with URL rewriting', async () => {
    const sampleBlob = await generateSampleTryoutZipBlob();
    const arrayBuffer = await sampleBlob.arrayBuffer();

    const mockUploader = vi.fn(async (_blob: Blob | File, fileName: string) => ({
      url: `https://cdn.example.com/uploads/${fileName}`,
      key: `uploads/${fileName}`,
      error: null,
    }));

    const result = await extractTryoutZip(arrayBuffer, mockUploader);

    expect(result.isValid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.questions.length).toBe(3);
    expect(result.matchedImagesCount).toBe(1);
    expect(result.missingImages).toEqual([]);
    expect(result.totalImagesInZip).toBe(1);
    expect(result.jsonFileNames).toEqual(['package.json']);

    expect(mockUploader).toHaveBeenCalledTimes(1);
    const [, uploadedName] = mockUploader.mock.calls[0];
    expect(uploadedName).toBe('contoh-matriks-01.svg');

    const figQ = result.questions[1];
    expect(figQ.image_url).toBe('https://cdn.example.com/uploads/contoh-matriks-01.svg');
  });

  it('resolves nested wrapper folder image paths and warns on missing images', async () => {
    const zip = new JSZip();
    zip.file(
      'paket-4/package.json',
      JSON.stringify({
        package_title: 'Paket 4 Nested',
        category: 'SKD',
        time_limit_minutes: 100,
        questions: [
          {
            question_number: 1,
            category: 'TIU',
            subtopic: 'Figural: Penalaran Matriks',
            text: 'Lengkapi matriks berikut:',
            image_url: 'images/matriks-custom.png',
            options: [
              { key: 'A', text: 'Gambar A', score: 5 },
              { key: 'B', text: 'Gambar B', score: 0 },
            ],
            correct_answer: 'A',
            discussion_text: 'Rotasi 90 derajat.',
          },
          {
            question_number: 2,
            category: 'TIU',
            subtopic: 'Figural: Serial Gambar',
            text: 'Lanjutkan seri:',
            image_url: 'images/hilang.png',
            options: [
              { key: 'A', text: 'Gambar A', score: 5 },
              { key: 'B', text: 'Gambar B', score: 0 },
            ],
            correct_answer: 'A',
            discussion_text: 'Pembahasan serial.',
          },
        ],
      })
    );
    zip.file('paket-4/images/matriks-custom.png', new Uint8Array([137, 80, 78, 71]));

    const buffer = await zip.generateAsync({ type: 'uint8array' });
    const mockUploader = vi.fn(async (_blob: Blob | File, fileName: string) => ({
      url: `https://storage.test/${fileName}`,
      key: fileName,
      error: null,
    }));

    const res = await extractTryoutZip(buffer, mockUploader);
    expect(res.isValid).toBe(true);
    expect(res.matchedImagesCount).toBe(1);
    expect(res.missingImages).toEqual(['images/hilang.png']);
    expect(res.questions[0].image_url).toBe('https://storage.test/matriks-custom.png');
    expect(res.warnings.some((w) => w.includes('images/hilang.png'))).toBe(true);
  });

  it('builds complete CPNS 2026 ZIP prompts for all 4 presets', () => {
    expect(AI_PROMPT_PRESETS.length).toBe(4);
    for (const preset of AI_PROMPT_PRESETS) {
      const prompt = buildAiTryoutPrompt(preset.id, 'Tryout Uji Kustom');
      expect(prompt).toContain('Tryout Uji Kustom');
      expect(prompt).toContain('.zip');
      expect(prompt).toContain('package.json');
      expect(prompt).toContain('images/');
    }

    const skdPrompt = buildAiTryoutPrompt('SKD_FULL_2026');
    expect(skdPrompt).toContain('Penalaran Induktif');
    expect(skdPrompt).toContain('Penalaran Matriks');
    expect(skdPrompt).toContain('JANGAN buat Analogi Kata');
    expect(skdPrompt).toContain('JANGAN buat Ketidaksamaan Gambar');
  });
});
