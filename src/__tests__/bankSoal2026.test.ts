import { describe, it, expect } from 'vitest';
import manifest from '../data/questions/manifest.json';
import {
  generateRandomTryoutPackage,
  getAllLocalQuestions,
  getCuratedSkdTryoutPackages,
  getLocalBankSummary,
} from '../lib/localQuestionBank';

const bankModules = import.meta.glob('../data/questions/*.json', { eager: true }) as Record<
  string,
  { default?: any } | any
>;

const figuralSvgModules = import.meta.glob('../../public/figural/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

describe('Bank Soal CPNS 2026 Integrity & 3 Curated Full Tryouts', () => {
  it('matches manifest.json counts and excludes deleted 2024 subtopics', () => {
    const fileEntries = Object.entries(bankModules).filter(
      ([filePath]) => !filePath.endsWith('/manifest.json') && !filePath.endsWith('\\manifest.json')
    );

    expect(fileEntries.length).toBe(manifest.files.length);

    const parsedByFile = new Map<string, any>();
    for (const [filePath, mod] of fileEntries) {
      const base = filePath.split(/[\\/]/).pop()!;
      const data = mod && typeof mod === 'object' && 'default' in mod ? mod.default : mod;
      parsedByFile.set(base, data);
    }

    let sum = 0;
    const subTopics = new Set<string>();
    for (const entry of manifest.files) {
      const content = parsedByFile.get(entry.file);
      expect(content).toBeDefined();
      expect(content.questions.length).toBe(entry.count);
      expect(content.sub_topic).toBe(entry.sub_topic);
      subTopics.add(content.sub_topic);
      sum += content.questions.length;
    }

    expect(sum).toBe(manifest.total_exported);
    expect(getLocalBankSummary().total).toBe(sum);

    // Ensure removed 2024 TIU topics do not exist in bundled banks
    expect(subTopics.has('verbal_analogi')).toBe(false);
    expect(subTopics.has('figural_ketaksamaan')).toBe(false);

    // Ensure new 2026 subtopics exist
    expect(subTopics.has('verbal_penalaran_induktif')).toBe(true);
    expect(subTopics.has('figural_penalaran_matriks')).toBe(true);
    expect(subTopics.has('empat_konsensus')).toBe(true);
    expect(subTopics.has('bahasa_indonesia')).toBe(true);
    expect(subTopics.has('adaptasi_tik')).toBe(true);
    expect(subTopics.has('persiapan_statistik')).toBe(true);
  });

  it('validates every local question (unique ID, 5 options, valid answer key, SVG image existence)', () => {
    const all = getAllLocalQuestions();
    expect(all.length).toBeGreaterThanOrEqual(480);

    const svgByFilename = new Map<string, string>();
    for (const [svgPath, rawSvg] of Object.entries(figuralSvgModules)) {
      const name = svgPath.split(/[\\/]/).pop()!;
      svgByFilename.set(name, rawSvg);
    }
    expect(svgByFilename.size).toBe(25);

    const seenIds = new Set<string>();
    for (const q of all) {
      expect(seenIds.has(q.id)).toBe(false);
      seenIds.add(q.id);

      expect(q.options.length).toBe(5);
      const keys = q.options.map((o) => o.key);
      expect(keys).toEqual(['A', 'B', 'C', 'D', 'E']);

      const matchingOpt = q.options.find((o) => o.key === q.correct_answer);
      expect(matchingOpt).toBeDefined();
      expect(matchingOpt?.score).toBe(5);
      expect((q.discussion_text || '').trim().length).toBeGreaterThan(10);

      if (q.image_url && q.image_url.startsWith('/figural/')) {
        const filename = q.image_url.replace(/^\/figural\//, '');
        const svgText = svgByFilename.get(filename);
        expect(svgText).toBeDefined();
        expect(svgText).toContain('<svg');
        expect(svgText).toContain('</svg>');
      }
    }
  });

  it('provides 3 curated non-overlapping 110-question SKD 2026 tryout packages', () => {
    const packages = getCuratedSkdTryoutPackages();
    expect(packages.length).toBe(3);

    const globalSeen = new Set<string>();
    for (const pkg of packages) {
      const qs = pkg.questions || [];
      expect(qs.length).toBe(110);
      expect(pkg.total_questions).toBe(110);
      expect(pkg.time_limit_minutes).toBe(100);
      expect(pkg.passing_grade_twk).toBe(65);
      expect(pkg.passing_grade_tiu).toBe(80);
      expect(pkg.passing_grade_tkp).toBe(166);

      const twk = qs.filter((q) => q.category === 'TWK');
      const tiu = qs.filter((q) => q.category === 'TIU');
      const tkp = qs.filter((q) => q.category === 'TKP');

      expect(twk.length).toBe(30);
      expect(tiu.length).toBe(35);
      expect(tkp.length).toBe(45);

      // Verify inclusion of new 2026 items
      expect(tiu.some((q) => q.subtopic?.includes('Penalaran Induktif'))).toBe(true);
      expect(tiu.some((q) => q.subtopic?.includes('Penalaran Matriks'))).toBe(true);
      expect(twk.some((q) => q.subtopic === 'Empat Konsensus Kebangsaan')).toBe(true);

      // Verify 0 overlap across Paket 1, 2, 3
      for (const q of qs) {
        expect(globalSeen.has(q.id)).toBe(false);
        globalSeen.add(q.id);
      }
    }

    expect(globalSeen.size).toBe(330);
  });

  it('generates full 110-question random SKD 2026 and 60-question 6-cluster SKB Statistisi BPS', () => {
    const skd = generateRandomTryoutPackage('SKD');
    const qs = skd.questions || [];
    expect(qs.length).toBe(110);
    expect(qs.filter((q) => q.category === 'TWK').length).toBe(30);
    expect(qs.filter((q) => q.category === 'TIU').length).toBe(35);
    expect(qs.filter((q) => q.category === 'TKP').length).toBe(45);

    const skb = generateRandomTryoutPackage('SKB', { formationId: 'statistisi-bps' });
    const skbQs = skb.questions || [];
    expect(skbQs.length).toBe(60);
    const skbSubtopics = new Set(skbQs.map((q) => q.subtopic));
    expect(skbSubtopics.size).toBe(6);
  });
});
