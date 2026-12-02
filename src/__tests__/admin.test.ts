import { describe, it, expect, beforeEach } from 'vitest';
import {
  ADMIN_EMAIL,
  STORAGE_KEYS,
  assertVerifiedAdmin,
  exportAdminSnapshot,
  getActiveAnnouncements,
  getAdminAuditLogs,
  getAdminItemAnalysis,
  getAppSettings,
  getBundledAdminPackages,
  getDynamicFormations,
  getQuestionPackages,
  getSuspiciousLeaderboardEntries,
  importAdminSnapshot,
  logAdminAction,
  safeClearStorage,
  safeSetItem,
  saveAnnouncement,
  saveAppSettings,
  saveFormation,
  submitQuestionReport,
  syncLocalBankToCloud,
  updateQuestionReportStatus,
  getAllQuestionReports,
} from '../lib/backend';
import { LeaderboardEntry, MistakeItem, QuestionPackage } from '../types';

function seedVerifiedAdminSession() {
  safeSetItem(
    STORAGE_KEYS.USER,
    JSON.stringify({
      id: 'admin-google-uid',
      email: ADMIN_EMAIL,
      name: 'Ryo Praditya',
      role: 'ADMIN',
      auth_provider: 'google',
      created_at: new Date().toISOString(),
    })
  );
}

describe('Admin Command Center & Platform Config Suite', () => {
  beforeEach(() => {
    safeClearStorage();
  });

  it('blocks non-admin and non-Google sessions from assertVerifiedAdmin', () => {
    expect(() => assertVerifiedAdmin()).toThrow(/Akses ditolak/);

    safeSetItem(
      STORAGE_KEYS.USER,
      JSON.stringify({
        id: 'u-1',
        email: ADMIN_EMAIL,
        role: 'ADMIN',
        auth_provider: 'email',
      })
    );
    expect(() => assertVerifiedAdmin()).toThrow(/Akses ditolak/);

    seedVerifiedAdminSession();
    expect(assertVerifiedAdmin().email).toBe(ADMIN_EMAIL);
  });

  it('flags suspicious leaderboard scores while keeping legitimate entries clean', () => {
    const entries: LeaderboardEntry[] = [
      {
        id: 'legit-1',
        user_name: 'Peserta Jujur',
        package_title: 'SKD 110 Soal',
        category: 'SKD',
        score_twk: 95,
        score_tiu: 120,
        score_tkp: 195,
        total_score: 410,
        is_passed: true,
        time_spent_seconds: 3200,
        completed_at: new Date().toISOString(),
      },
      {
        id: 'cheat-speed',
        user_name: 'Speedbot',
        package_title: 'SKD 110 Soal',
        category: 'SKD',
        score_twk: 130,
        score_tiu: 150,
        score_tkp: 200,
        total_score: 480,
        is_passed: true,
        time_spent_seconds: 45,
        completed_at: new Date().toISOString(),
      },
      {
        id: 'cheat-max',
        user_name: 'Overmax',
        package_title: 'SKD 110 Soal',
        category: 'SKD',
        score_twk: 200,
        score_tiu: 200,
        score_tkp: 250,
        total_score: 650,
        is_passed: true,
        time_spent_seconds: 1000,
        completed_at: new Date().toISOString(),
      },
    ];

    const flags = getSuspiciousLeaderboardEntries(entries);
    expect(flags.map((f) => f.entry.id)).toEqual(['cheat-speed', 'cheat-max']);
  });

  it('persists global app settings, announcements, and dynamic SKB formations', async () => {
    seedVerifiedAdminSession();

    const updatedSettings = await saveAppSettings({
      passing_grade_twk: 70,
      maintenance_mode: true,
      feature_flags: {
        guest_mode: false,
        duel_arena: true,
        ai_tutor: true,
        public_leaderboard: true,
        registration: false,
      },
    });
    expect(updatedSettings.passing_grade_twk).toBe(70);
    expect(updatedSettings.maintenance_mode).toBe(true);
    expect(updatedSettings.feature_flags.guest_mode).toBe(false);

    const loadedSettings = await getAppSettings();
    expect(loadedSettings.passing_grade_twk).toBe(70);

    await saveAnnouncement({
      title: 'Try Out Akbar BPS',
      message: 'Dibuka akhir pekan ini.',
      tone: 'info',
      is_active: true,
    });
    const activeAnns = await getActiveAnnouncements();
    expect(activeAnns.some((a) => a.title === 'Try Out Akbar BPS')).toBe(true);

    await saveFormation({
      id: 'perencana_ahli',
      name: 'Perencana Ahli Pertama',
      agency: 'Bappenas / Daerah',
      examType: 'SKB_PERENCANA',
      description: 'Perencanaan pembangunan nasional',
      defaultDurationMinutes: 90,
      clusters: ['rpjpn', 'ekonomi_publik'],
      isActive: true,
    });
    const formations = await getDynamicFormations(true);
    expect(formations.some((f) => f.id === 'perencana_ahli')).toBe(true);
  });

  it('manages question reports inbox, audit logs, item analysis, and snapshot backup/restore', async () => {
    seedVerifiedAdminSession();

    const report = await submitQuestionReport({
      question_id: 'q-stat-1',
      package_id: 'pkg-1',
      question_preview: 'Nilai varians sampel dari data tersebut...',
      reason: 'KUNCI_SALAH',
      details: 'Seharusnya dibagi n-1.',
    });
    expect(report.status).toBe('OPEN');

    await updateQuestionReportStatus(report.id, 'RESOLVED', 'Sudah diperbaiki menjadi B.');
    const allReports = await getAllQuestionReports();
    expect(allReports.find((r) => r.id === report.id)?.status).toBe('RESOLVED');

    await logAdminAction('TEST_ACTION', 'Menjalankan uji audit');
    const logs = await getAdminAuditLogs();
    expect(logs.some((l) => l.action === 'TEST_ACTION')).toBe(true);

    const pkg: QuestionPackage = {
      id: 'pkg-audit',
      title: 'Paket Audit',
      category: 'SKB',
      total_questions: 1,
      time_limit_minutes: 30,
      questions: [
        {
          id: 'q-audit-1',
          package_id: 'pkg-audit',
          category: 'SKB',
          subtopic: 'Inferensia',
          text: 'Hitung nilai $\\frac{1}{2$',
          options: [{ key: 'A', text: '0.5' }],
          correct_answer: 'A',
        },
      ],
    };
    const mistakes: MistakeItem[] = [
      {
        id: 'm-1',
        question_id: 'q-audit-1',
        wrong_count: 5,
        is_resolved: false,
      },
    ];
    const analysis = getAdminItemAnalysis([pkg], mistakes);
    expect(analysis.hardestQuestions[0]?.question_id).toBe('q-audit-1');
    expect(analysis.latexErrorCount).toBeGreaterThanOrEqual(1);

    const snap = await exportAdminSnapshot();
    expect(snap.exportedBy).toBe(ADMIN_EMAIL);

    const restoreRes = await importAdminSnapshot(snap);
    expect(restoreRes.formationsRestored).toBeGreaterThanOrEqual(5);
  });

  it('syncs all 3 curated SKD 2026 packages plus SKB BPS idempotently via syncLocalBankToCloud', async () => {
    seedVerifiedAdminSession();
    const bundled = getBundledAdminPackages();
    expect(bundled.length).toBe(4);

    const first = await syncLocalBankToCloud();
    expect(first.importedPackages).toBe(4);
    expect(first.importedQuestions).toBe(390);

    const stored = await getQuestionPackages();
    expect(stored.length).toBe(4);

    const second = await syncLocalBankToCloud();
    expect(second.importedPackages).toBe(0);
    expect(second.importedQuestions).toBe(0);
  });
});
