import { QuestionPackage, ExamResult, MistakeItem } from '../types';

export interface RankedPackageRecommendation {
  package: QuestionPackage;
  recommendationScore: number;
  badgeLabel: string;
  rationale: string;
  targetCategory: string;
}

/**
 * Deterministically ranks question packages based on actual learner weaknesses and exam history.
 */
export function rankRecommendedPackages(
  packages: QuestionPackage[],
  results: ExamResult[],
  mistakes: MistakeItem[]
): RankedPackageRecommendation[] {
  if (packages.length === 0) return [];

  // 1. Identify Critical Weak Subtests from Results
  const latestResult = results[0];
  const twkCritical = !latestResult || latestResult.score_twk < 65;
  const tiuCritical = !latestResult || latestResult.score_tiu < 80;
  const tkpCritical = !latestResult || latestResult.score_tkp < 166;

  // 2. Identify Weak Subtopics from Mistake Bank
  const mistakeSubtopics = new Set<string>();
  mistakes.filter((m) => !m.is_resolved).forEach((m) => {
    if (m.question?.subtopic) {
      mistakeSubtopics.add(m.question.subtopic.toLowerCase());
    }
  });

  const ranked = packages.map((pkg) => {
    let score = 50; // base score
    let rationale = 'Paket latihan standar untuk pemantapan materi SKD.';
    let badgeLabel = 'Latihan Rekomendasi';

    const titleLower = pkg.title.toLowerCase();
    const descLower = (pkg.description || '').toLowerCase();
    const pkgCategory = pkg.category;

    // A. Critical subtest boost
    if (pkgCategory === 'SKD' && pkg.total_questions >= 100) {
      score += 25;
      badgeLabel = 'Simulasi Penuh CAT';
      rationale = 'Simulasi lengkap 110 butir berstandar resmi BKN untuk menguji integrasi waktu dan kesiapan.';
    } else if (tiuCritical && (titleLower.includes('tiu') || pkgCategory === 'TIU' || titleLower.includes('numerik') || titleLower.includes('logika'))) {
      score += 40;
      badgeLabel = 'Rekomendasi Utama (TIU)';
      rationale = 'Skor TIU Anda masih di bawah passing grade 80. Paket ini mengasah logika dan penalaran kuantitatif.';
    } else if (twkCritical && (titleLower.includes('twk') || pkgCategory === 'TWK' || titleLower.includes('konsensus') || titleLower.includes('pilar') || titleLower.includes('uud'))) {
      score += 35;
      badgeLabel = 'Rekomendasi Utama (TWK)';
      rationale = 'Skor TWK Anda belum mencapai batas aman 65. Perkuat pemahaman konstitusi dan Empat Konsensus Kebangsaan.';
    } else if (tkpCritical && (titleLower.includes('tkp') || pkgCategory === 'TKP' || titleLower.includes('pelayanan') || titleLower.includes('integritas'))) {
      score += 30;
      badgeLabel = 'Rekomendasi Utama (TKP)';
      rationale = 'Skor TKP belum aman di 166. Asah insting jawaban berbobot poin 5.';
    }

    // B. Subtopic match with mistake bank
    let subtopicMatchFound = false;
    mistakeSubtopics.forEach((sub) => {
      if (titleLower.includes(sub) || descLower.includes(sub)) {
        score += 20;
        subtopicMatchFound = true;
      }
    });

    if (subtopicMatchFound) {
      badgeLabel = pkgCategory ? `Fokus Remedial ${pkgCategory}` : 'Fokus Remedial Subtopik';
      rationale = `Paket ini memuat materi subtopik yang sering salah dijawab di Mistake Bank.`;
    }

    // C. Prioritize packages never attempted
    const hasAttempted = results.some((r) => r.package_id === pkg.id || r.package_title === pkg.title);
    if (!hasAttempted) {
      score += 10;
    }

    return {
      package: pkg,
      recommendationScore: score,
      badgeLabel,
      rationale,
      targetCategory: pkgCategory,
    };
  });

  return ranked.sort((a, b) => b.recommendationScore - a.recommendationScore);
}
