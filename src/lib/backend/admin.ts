import {
  AdminAuditLog,
  AdminSnapshotPayload,
  BackendHealthStatus,
  DuelRoomRecord,
  ExamResult,
  Flashcard,
  FlashcardDeck,
  ItemAnalysisEntry,
  ItemAnalysisSummary,
  LeaderboardEntry,
  ManagedUserRecord,
  MistakeItem,
  QuestionPackage,
  QuestionReport,
  QuestionReportStatus,
  StorageAssetItem,
  UserProfile,
} from '../../types';
import {
  getAllLocalQuestions,
  getCuratedSkdTryoutPackages,
  generateRandomTryoutPackage,
} from '../localQuestionBank';
import { auditQuestionPackageQuality, validateLatexSyntax } from '../questionQuality';
import { supabase, supabaseConfig, isSupabaseReady } from '../supabase';
import { getCurrentUser, isVerifiedAdmin } from './auth';
import { createFlashcardDeck, getFlashcardDecks } from './flashcards';
import { getLeaderboardData, clearLeaderboardAndExamResults, deleteLeaderboardEntry } from './leaderboard';
import { getQuestionPackages, saveQuestionPackageWithQuestions } from './packages';
import {
  getAllAnnouncements,
  getAppSettings,
  getCachedFormations,
  getCachedQuestionReports,
  getDynamicFormations,
  saveAnnouncement,
  saveAppSettings,
  saveFormation,
} from './platformConfig';
import { STORAGE_KEYS, getLocal, safeGetItem, safeSetItem } from './storageAdapter';

const AUDIT_LOGS_CACHE_KEY = 'loloscat_admin_audit_logs';
const REPORTS_CACHE_KEY = 'loloscat_question_reports';
const DUEL_ROOMS_CACHE_KEY = 'loloscat_admin_duel_rooms';

export function assertVerifiedAdmin(overrideUser?: UserProfile | null): UserProfile {
  const user = overrideUser !== undefined ? overrideUser : getCurrentUser();
  if (!isVerifiedAdmin(user)) {
    throw new Error('Akses ditolak: fitur ini khusus untuk akun Google Administrator.');
  }
  return user!;
}

function getCachedAuditLogs(): AdminAuditLog[] {
  const raw = safeGetItem(AUDIT_LOGS_CACHE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function logAdminAction(
  action: string,
  summary: string,
  targetType?: string,
  targetId?: string,
  metadata?: Record<string, unknown>
): Promise<AdminAuditLog> {
  const admin = assertVerifiedAdmin();
  const entry: AdminAuditLog = {
    id: 'audit-' + Math.random().toString(36).substring(2, 9),
    admin_email: admin.email,
    action,
    target_type: targetType || null,
    target_id: targetId || null,
    summary,
    metadata: metadata || {},
    created_at: new Date().toISOString(),
  };

  if (supabase) {
    try {
      await supabase.from('admin_audit_logs').insert([
        {
          id: entry.id,
          admin_email: entry.admin_email,
          action: entry.action,
          target_type: entry.target_type,
          target_id: entry.target_id,
          summary: entry.summary,
          metadata: entry.metadata,
          created_at: entry.created_at,
        },
      ]);
    } catch (err) {
      console.warn('Supabase logAdminAction local fallback:', err);
    }
  }

  const updated = [entry, ...getCachedAuditLogs()].slice(0, 200);
  safeSetItem(AUDIT_LOGS_CACHE_KEY, JSON.stringify(updated));
  return entry;
}

export async function getAdminAuditLogs(limit = 60): Promise<AdminAuditLog[]> {
  assertVerifiedAdmin();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('admin_audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);
      if (!error && data) {
        const list = data as AdminAuditLog[];
        safeSetItem(AUDIT_LOGS_CACHE_KEY, JSON.stringify(list));
        return list;
      }
    } catch (err) {
      console.warn('Supabase getAdminAuditLogs fallback:', err);
    }
  }
  return getCachedAuditLogs().slice(0, limit);
}

export async function clearAdminAuditLogs(): Promise<void> {
  assertVerifiedAdmin();
  if (supabase) {
    try {
      await supabase.from('admin_audit_logs').delete().neq('id', '');
    } catch (err) {
      console.warn('Supabase clearAdminAuditLogs error:', err);
    }
  }
  safeSetItem(AUDIT_LOGS_CACHE_KEY, JSON.stringify([]));
}

export interface AdminPlatformOverview {
  totalUsers: number;
  googleUsers: number;
  guestUsers: number;
  suspendedUsers: number;
  totalExamResults: number;
  passRatePercent: number;
  avgTotalScore: number;
  avgTwk: number;
  avgTiu: number;
  avgTkp: number;
  cloudPackagesCount: number;
  cloudQuestionsCount: number;
  localBankCount: number;
  openReportsCount: number;
  activeDuelRoomsCount: number;
}

export async function getAdminPlatformOverview(): Promise<AdminPlatformOverview> {
  assertVerifiedAdmin();
  const localQuestions = getAllLocalQuestions();
  const localResults = getLocal<ExamResult[]>(STORAGE_KEYS.RESULTS, []);
  const localPackages = getLocal<QuestionPackage[]>(STORAGE_KEYS.PACKAGES, []);

  const users = await getAllUsersForAdmin();
  const reports = await getAllQuestionReports();
  const rooms = await getAllDuelRooms();

  let examRows: ExamResult[] = localResults;
  let pkgCount = localPackages.length;
  let qCount = localPackages.reduce((acc, p) => acc + (p.questions?.length || p.total_questions || 0), 0);

  if (supabase) {
    try {
      const [{ data: exData }, { count: dbPkgCount }, { count: dbQCount }] = await Promise.all([
        supabase
          .from('exam_results')
          .select('id, total_score, score_twk, score_tiu, score_tkp, is_passed')
          .limit(500),
        supabase.from('question_packages').select('id', { count: 'exact', head: true }),
        supabase.from('questions').select('id', { count: 'exact', head: true }),
      ]);
      if (exData && exData.length > 0) examRows = exData as ExamResult[];
      if (typeof dbPkgCount === 'number') pkgCount = dbPkgCount;
      if (typeof dbQCount === 'number') qCount = dbQCount;
    } catch (err) {
      console.warn('Supabase getAdminPlatformOverview partial fallback:', err);
    }
  }

  const totalResults = examRows.length;
  const passedCount = examRows.filter((r) => r.is_passed).length;
  const sum = (fn: (r: ExamResult) => number) =>
    totalResults > 0 ? Math.round(examRows.reduce((acc, r) => acc + fn(r), 0) / totalResults) : 0;

  return {
    totalUsers: users.length,
    googleUsers: users.filter((u) => u.auth_provider === 'google').length,
    guestUsers: users.filter((u) => u.auth_provider === 'anonymous' || u.auth_provider === 'guest').length,
    suspendedUsers: users.filter((u) => u.is_suspended).length,
    totalExamResults: totalResults,
    passRatePercent: totalResults > 0 ? Math.round((passedCount / totalResults) * 100) : 0,
    avgTotalScore: sum((r) => r.total_score || 0),
    avgTwk: sum((r) => r.score_twk || 0),
    avgTiu: sum((r) => r.score_tiu || 0),
    avgTkp: sum((r) => r.score_tkp || 0),
    cloudPackagesCount: pkgCount,
    cloudQuestionsCount: qCount,
    localBankCount: localQuestions.length,
    openReportsCount: reports.filter((r) => r.status === 'OPEN').length,
    activeDuelRoomsCount: rooms.filter((r) => r.status === 'WAITING' || r.status === 'IN_GAME').length,
  };
}

export function getAdminItemAnalysis(
  packages: QuestionPackage[],
  mistakes: MistakeItem[]
): ItemAnalysisSummary {
  const localBank = getAllLocalQuestions();
  const cloudQuestions = packages.flatMap((p) => p.questions || []);
  const byId = new Map<string, typeof localBank[number]>();
  for (const q of [...localBank, ...cloudQuestions]) {
    if (q && q.id) byId.set(q.id, q);
  }
  const uniqueQuestions = Array.from(byId.values());

  const byCategory: Record<string, number> = { TWK: 0, TIU: 0, TKP: 0, SKB: 0 };
  for (const q of uniqueQuestions) {
    byCategory[q.category] = (byCategory[q.category] || 0) + 1;
  }

  const wrongMap = new Map<string, { wrong: number; unresolved: number; q?: typeof localBank[number] }>();
  for (const m of mistakes) {
    const prev = wrongMap.get(m.question_id) || { wrong: 0, unresolved: 0, q: m.question };
    prev.wrong += m.wrong_count || 1;
    if (!m.is_resolved) prev.unresolved += 1;
    if (!prev.q && m.question) prev.q = m.question;
    wrongMap.set(m.question_id, prev);
  }

  let latexErrorCount = 0;
  const defectiveQuestions: ItemAnalysisSummary['defectiveQuestions'] = [];

  for (const pkg of packages) {
    const pkgQuestions = pkg.questions || [];
    if (pkgQuestions.length === 0) continue;
    const report = auditQuestionPackageQuality(pkgQuestions);
    if (!report.isValid || report.errorCount > 0 || report.warningCount > 0) {
      for (const issue of report.issues.slice(0, 20)) {
        const q =
          issue.questionIndex !== undefined ? pkgQuestions[issue.questionIndex] : undefined;
        const qId = q?.id || `${pkg.id}#${issue.questionNumber ?? issue.questionIndex ?? 0}`;
        defectiveQuestions.push({
          question_id: qId,
          package_title: pkg.title,
          category: q?.category || pkg.category,
          preview: (q?.text || '').slice(0, 120),
          issues: [issue.message],
        });
      }
    }
  }

  for (const q of uniqueQuestions) {
    const textLatex = validateLatexSyntax(q.text || '');
    const discLatex = validateLatexSyntax(q.discussion_text || '');
    const latexIssues = [textLatex.error, discLatex.error].filter(
      (msg): msg is string => Boolean(msg)
    );
    if (latexIssues.length > 0) {
      latexErrorCount += 1;
      if (!defectiveQuestions.some((d) => d.question_id === q.id)) {
        defectiveQuestions.push({
          question_id: q.id,
          package_title: 'Bank Lokal / Paket',
          category: q.category,
          preview: (q.text || '').slice(0, 120),
          issues: latexIssues,
        });
      }
    }
  }

  const hardestQuestions: ItemAnalysisEntry[] = Array.from(wrongMap.entries())
    .map(([qid, stat]) => {
      const q = stat.q || byId.get(qid);
      const issues: string[] = [];
      if (q) {
        if (!q.discussion_text?.trim()) issues.push('Tanpa pembahasan');
        if (!q.options || q.options.length < 2) issues.push('Opsi jawaban kurang');
      }
      return {
        question_id: qid,
        category: q?.category || 'SKD',
        subtopic: q?.subtopic || 'Umum',
        question_text: (q?.text || `Soal ID ${qid}`).slice(0, 140),
        wrong_count: stat.wrong,
        unresolved_count: stat.unresolved,
        has_issue: issues.length > 0,
        issue_notes: issues,
      };
    })
    .sort((a, b) => b.wrong_count - a.wrong_count)
    .slice(0, 15);

  return {
    totalQuestions: uniqueQuestions.length,
    byCategory,
    hardestQuestions,
    defectiveQuestions: defectiveQuestions.slice(0, 25),
    latexErrorCount,
  };
}

export async function runBackendHealthCheck(): Promise<BackendHealthStatus> {
  assertVerifiedAdmin();
  const ready = isSupabaseReady();
  let dbReachable = false;
  let dbLatencyMs: number | null = null;
  let authAuthenticated = false;
  let authProvider: string | null = null;
  let storageReachable = false;
  const counts: BackendHealthStatus['tableCounts'] = {
    user_profiles: null,
    question_packages: null,
    questions: null,
    exam_results: null,
    leaderboard_entries: null,
    question_reports: null,
    duel_rooms: null,
  };

  if (supabase) {
    const start = Date.now();
    try {
      const { error } = await supabase.from('app_settings').select('id').limit(1);
      dbLatencyMs = Date.now() - start;
      dbReachable = !error;
    } catch {
      dbLatencyMs = Date.now() - start;
    }

    try {
      const { data } = await supabase.auth.getSession();
      authAuthenticated = Boolean(data?.session?.user);
      authProvider = (data?.session?.user?.app_metadata?.provider as string) || null;
    } catch {}

    try {
      const { error: stErr } = await supabase.storage
        .from(supabaseConfig.storageBucket || 'exam-assets')
        .list('uploads', { limit: 1 });
      storageReachable = !stErr;
    } catch {}

    const tableNames = Object.keys(counts) as Array<keyof BackendHealthStatus['tableCounts']>;
    await Promise.all(
      tableNames.map(async (tbl) => {
        try {
          const { count } = await supabase!.from(tbl).select('*', { count: 'exact', head: true });
          counts[tbl] = typeof count === 'number' ? count : null;
        } catch {
          counts[tbl] = null;
        }
      })
    );
  }

  return {
    supabaseReady: ready,
    dbReachable,
    dbLatencyMs,
    authAuthenticated,
    authProvider,
    storageReachable,
    realtimeAvailable: Boolean(supabase && typeof supabase.channel === 'function'),
    tableCounts: counts,
    checkedAt: new Date().toISOString(),
  };
}

export function getBundledAdminPackages(): QuestionPackage[] {
  return [
    ...getCuratedSkdTryoutPackages(),
    generateRandomTryoutPackage('SKB', { formationId: 'statistisi_bps' }),
  ];
}

export async function syncSinglePackageToCloud(
  pkg: QuestionPackage
): Promise<{ imported: boolean; questionsCount: number }> {
  assertVerifiedAdmin();
  const existing = await getQuestionPackages();
  const existingTitles = new Set(existing.map((p) => p.title.toLowerCase()));
  const qs = pkg.questions || [];

  if (qs.length === 0 || existingTitles.has(pkg.title.toLowerCase())) {
    return { imported: false, questionsCount: 0 };
  }

  const { id: _id, questions: _qs, ...meta } = pkg;
  await saveQuestionPackageWithQuestions(
    {
      ...meta,
      is_public: true,
      status: 'PUBLISHED',
    },
    qs.map(({ id: _qid, package_id: _pid, ...rest }) => rest)
  );

  await logAdminAction(
    'SYNC_SINGLE_PACKAGE',
    `Menyinkronkan paket "${pkg.title}" ke cloud (${qs.length} soal)`,
    'question_packages',
    undefined,
    { title: pkg.title, questionsCount: qs.length }
  );

  return { imported: true, questionsCount: qs.length };
}

export async function syncLocalBankToCloud(): Promise<{ importedPackages: number; importedQuestions: number }> {
  assertVerifiedAdmin();
  const existing = await getQuestionPackages();
  const existingTitles = new Set(existing.map((p) => p.title.toLowerCase()));

  const candidates = getBundledAdminPackages();

  let importedPackages = 0;
  let importedQuestions = 0;

  for (const pkg of candidates) {
    const qs = pkg.questions || [];
    if (qs.length === 0) continue;
    if (existingTitles.has(pkg.title.toLowerCase())) continue;
    const { id: _id, questions: _qs, ...meta } = pkg;
    await saveQuestionPackageWithQuestions(
      {
        ...meta,
        is_public: true,
        status: 'PUBLISHED',
      },
      qs.map(({ id: _qid, package_id: _pid, ...rest }) => rest)
    );
    existingTitles.add(pkg.title.toLowerCase());
    importedPackages += 1;
    importedQuestions += qs.length;
  }

  await logAdminAction(
    'SYNC_LOCAL_BANK',
    `Sinkronisasi bank lokal 2026 ke cloud (${importedPackages} paket, ${importedQuestions} soal)`,
    'question_packages',
    undefined,
    { importedPackages, importedQuestions }
  );

  return { importedPackages, importedQuestions };
}

export async function getAllUsersForAdmin(): Promise<ManagedUserRecord[]> {
  assertVerifiedAdmin();
  const current = getCurrentUser();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .order('last_seen_at', { ascending: false });
      if (!error && data) {
        return data as ManagedUserRecord[];
      }
    } catch (err) {
      console.warn('Supabase getAllUsersForAdmin fallback:', err);
    }
  }
  return current
    ? [
        {
          id: current.id,
          email: current.email,
          full_name: current.name || null,
          auth_provider: current.auth_provider || 'google',
          role: current.role || 'PESERTA',
          selected_formation: current.selected_formation || 'statistisi_bps',
          is_suspended: Boolean(current.is_suspended),
          suspended_reason: current.suspended_reason || null,
          last_seen_at: current.last_seen_at || new Date().toISOString(),
          created_at: current.created_at || new Date().toISOString(),
        },
      ]
    : [];
}

export async function toggleUserSuspension(
  userId: string,
  isSuspended: boolean,
  reason = ''
): Promise<void> {
  const admin = assertVerifiedAdmin();
  if (userId === admin.id) {
    throw new Error('Administrator tidak dapat menangguhkan akunnya sendiri.');
  }
  if (supabase) {
    const { error } = await supabase
      .from('user_profiles')
      .update({
        is_suspended: isSuspended,
        suspended_reason: isSuspended ? reason || 'Dinonaktifkan oleh Administrator.' : null,
      })
      .eq('id', userId);
    if (error) throw new Error(error.message);
  }
  await logAdminAction(
    isSuspended ? 'SUSPEND_USER' : 'UNSUSPEND_USER',
    `${isSuspended ? 'Menangguhkan' : 'Mengaktifkan kembali'} pengguna (${userId})`,
    'user_profiles',
    userId,
    { reason }
  );
}

export interface SuspiciousLeaderboardFlag {
  entry: LeaderboardEntry;
  reason: string;
}

export function getSuspiciousLeaderboardEntries(
  entries: LeaderboardEntry[]
): SuspiciousLeaderboardFlag[] {
  const flagged: SuspiciousLeaderboardFlag[] = [];
  for (const e of entries) {
    if (e.total_score > 600) {
      flagged.push({ entry: e, reason: `Skor melebihi batas maksimum (${e.total_score})` });
    } else if (e.total_score >= 400 && e.time_spent_seconds > 0 && e.time_spent_seconds < 180) {
      flagged.push({
        entry: e,
        reason: `Kecepatan tidak wajar (${e.total_score} poin dalam ${e.time_spent_seconds} detik)`,
      });
    } else if (e.total_score >= 100 && e.time_spent_seconds > 0 && e.time_spent_seconds < 20) {
      flagged.push({
        entry: e,
        reason: `Durasi terlalu singkat (${e.time_spent_seconds} detik)`,
      });
    }
  }
  return flagged;
}

export async function adminDeleteLeaderboardEntry(entryId: string): Promise<void> {
  assertVerifiedAdmin();
  await deleteLeaderboardEntry(entryId);
  await logAdminAction(
    'MODERATE_LEADERBOARD',
    `Menghapus entri leaderboard (${entryId})`,
    'leaderboard_entries',
    entryId
  );
}

export async function resetLeaderboardSeason(newSeasonName: string): Promise<void> {
  assertVerifiedAdmin();
  const trimmed = newSeasonName.trim() || `Musim ${new Date().getFullYear()}`;
  if (supabase) {
    try {
      await supabase.from('leaderboard_entries').delete().neq('id', '');
    } catch (err) {
      console.warn('Supabase resetLeaderboardSeason delete error:', err);
    }
  }
  await clearLeaderboardAndExamResults();
  await saveAppSettings({ active_season: trimmed });
  await logAdminAction(
    'RESET_SEASON',
    `Mereset musim leaderboard ke "${trimmed}"`,
    'leaderboard_entries',
    trimmed
  );
}

export async function getAllDuelRooms(): Promise<DuelRoomRecord[]> {
  assertVerifiedAdmin();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('duel_rooms')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(100);
      if (!error && data) {
        return data as DuelRoomRecord[];
      }
    } catch (err) {
      console.warn('Supabase getAllDuelRooms fallback:', err);
    }
  }
  const raw = safeGetItem(DUEL_ROOMS_CACHE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function closeDuelRoom(roomId: string): Promise<void> {
  assertVerifiedAdmin();
  if (supabase) {
    try {
      await supabase.from('duel_rooms').update({ status: 'FINISHED' }).eq('id', roomId);
    } catch (err) {
      console.warn('Supabase closeDuelRoom error:', err);
    }
  }
  await logAdminAction('CLOSE_DUEL_ROOM', `Menutup paksa room duel (${roomId})`, 'duel_rooms', roomId);
}

export async function cleanupStaleDuelRooms(maxAgeHours = 24): Promise<number> {
  assertVerifiedAdmin();
  const cutoffIso = new Date(Date.now() - maxAgeHours * 3600 * 1000).toISOString();
  let deletedCount = 0;

  if (supabase) {
    try {
      const { data } = await supabase
        .from('duel_rooms')
        .delete()
        .lt('updated_at', cutoffIso)
        .select('id');
      deletedCount = Array.isArray(data) ? data.length : 0;
    } catch (err) {
      console.warn('Supabase cleanupStaleDuelRooms error:', err);
    }
  }

  await logAdminAction(
    'CLEANUP_DUEL_ROOMS',
    `Membersihkan room duel usang (> ${maxAgeHours} jam): ${deletedCount} dihapus`,
    'duel_rooms'
  );
  return deletedCount;
}

export async function getAllQuestionReports(): Promise<QuestionReport[]> {
  assertVerifiedAdmin();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('question_reports')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && data) {
        safeSetItem(REPORTS_CACHE_KEY, JSON.stringify(data));
        return data as QuestionReport[];
      }
    } catch (err) {
      console.warn('Supabase getAllQuestionReports fallback:', err);
    }
  }
  return getCachedQuestionReports();
}

export async function updateQuestionReportStatus(
  reportId: string,
  status: QuestionReportStatus,
  adminNote = ''
): Promise<void> {
  assertVerifiedAdmin();
  const resolvedAt = status === 'OPEN' ? null : new Date().toISOString();
  if (supabase) {
    try {
      await supabase
        .from('question_reports')
        .update({
          status,
          admin_note: adminNote || null,
          resolved_at: resolvedAt,
        })
        .eq('id', reportId);
    } catch (err) {
      console.warn('Supabase updateQuestionReportStatus error:', err);
    }
  }

  const updated = getCachedQuestionReports().map((r) =>
    r.id === reportId
      ? { ...r, status, admin_note: adminNote || null, resolved_at: resolvedAt }
      : r
  );
  safeSetItem(REPORTS_CACHE_KEY, JSON.stringify(updated));
  await logAdminAction(
    'UPDATE_REPORT',
    `Mengubah status laporan soal (${reportId}) menjadi ${status}`,
    'question_reports',
    reportId,
    { status, adminNote }
  );
}

export async function listStorageAssets(): Promise<StorageAssetItem[]> {
  assertVerifiedAdmin();
  if (!supabase) return [];
  const bucket = supabaseConfig.storageBucket || 'exam-assets';
  const assets: StorageAssetItem[] = [];

  try {
    const { data: folders } = await supabase.storage.from(bucket).list('uploads', { limit: 100 });
    for (const entry of folders || []) {
      const entryPath = `uploads/${entry.name}`;
      if (!entry.id) {
        const { data: subFiles } = await supabase.storage.from(bucket).list(entryPath, { limit: 100 });
        for (const f of subFiles || []) {
          if (!f.id) continue;
          const fullPath = `${entryPath}/${f.name}`;
          const { data: pub } = supabase.storage.from(bucket).getPublicUrl(fullPath);
          assets.push({
            name: f.name,
            path: fullPath,
            publicUrl: pub?.publicUrl || '',
            size: Number((f.metadata as { size?: number } | undefined)?.size || 0),
            updatedAt: f.updated_at || f.created_at,
          });
        }
      } else {
        const { data: pub } = supabase.storage.from(bucket).getPublicUrl(entryPath);
        assets.push({
          name: entry.name,
          path: entryPath,
          publicUrl: pub?.publicUrl || '',
          size: Number((entry.metadata as { size?: number } | undefined)?.size || 0),
          updatedAt: entry.updated_at || entry.created_at,
        });
      }
    }
  } catch (err) {
    console.warn('Supabase listStorageAssets error:', err);
  }
  return assets;
}

export function markOrphanStorageAssets(
  assets: StorageAssetItem[],
  packages: QuestionPackage[]
): StorageAssetItem[] {
  const usedUrls = new Set<string>();
  for (const pkg of packages) {
    for (const q of pkg.questions || []) {
      if (q.image_url) usedUrls.add(q.image_url);
      if (q.discussion_image_url) usedUrls.add(q.discussion_image_url);
    }
  }
  return assets.map((a) => ({
    ...a,
    isOrphan: ![...usedUrls].some((u) => u.includes(a.path) || u === a.publicUrl),
  }));
}

export async function deleteStorageAsset(path: string): Promise<void> {
  assertVerifiedAdmin();
  if (!supabase) return;
  const bucket = supabaseConfig.storageBucket || 'exam-assets';
  const { error } = await supabase.storage.from(bucket).remove([path]);
  if (error) throw new Error(error.message);
  await logAdminAction('DELETE_ASSET', `Menghapus file storage (${path})`, 'storage', path);
}

export async function createPublicFlashcardDeck(
  deck: Omit<FlashcardDeck, 'id'>,
  cards: Omit<Flashcard, 'id' | 'deck_id'>[]
): Promise<FlashcardDeck> {
  assertVerifiedAdmin();
  const created = await createFlashcardDeck({ ...deck, is_public: true }, cards);
  await logAdminAction(
    'CREATE_PUBLIC_DECK',
    `Membuat deck flashcard publik "${created.title}" (${cards.length} kartu)`,
    'flashcard_decks',
    created.id
  );
  return created;
}

export async function deleteFlashcardDeck(deckId: string): Promise<void> {
  assertVerifiedAdmin();
  if (supabase) {
    try {
      await supabase.from('flashcards').delete().eq('deck_id', deckId);
      await supabase.from('flashcard_decks').delete().eq('id', deckId);
    } catch (err) {
      console.warn('Supabase deleteFlashcardDeck error:', err);
    }
  }
  const current = getLocal<FlashcardDeck[]>(STORAGE_KEYS.DECKS, []);
  safeSetItem(
    STORAGE_KEYS.DECKS,
    JSON.stringify(current.filter((d) => d.id !== deckId))
  );
  await logAdminAction('DELETE_DECK', `Menghapus deck flashcard (${deckId})`, 'flashcard_decks', deckId);
}

export async function exportAdminSnapshot(): Promise<AdminSnapshotPayload> {
  const admin = assertVerifiedAdmin();
  const [settings, announcements, formations, packages, decks] = await Promise.all([
    getAppSettings(),
    getAllAnnouncements(),
    getDynamicFormations(true),
    getQuestionPackages(),
    getFlashcardDecks(),
  ]);

  await logAdminAction(
    'EXPORT_SNAPSHOT',
    `Mengekspor snapshot penuh (${packages.length} paket, ${decks.length} deck, ${formations.length} formasi)`
  );

  return {
    version: '2.0',
    exportedAt: new Date().toISOString(),
    exportedBy: admin.email,
    settings,
    announcements,
    formations,
    packages,
    decks,
  };
}

export async function importAdminSnapshot(payload: AdminSnapshotPayload): Promise<{
  packagesRestored: number;
  announcementsRestored: number;
  formationsRestored: number;
}> {
  assertVerifiedAdmin();
  if (!payload || typeof payload !== 'object') {
    throw new Error('Format snapshot JSON tidak valid.');
  }

  let announcementsRestored = 0;
  let formationsRestored = 0;
  let packagesRestored = 0;

  if (payload.settings) {
    await saveAppSettings(payload.settings);
  }

  if (Array.isArray(payload.formations)) {
    for (const f of payload.formations) {
      await saveFormation(f);
      formationsRestored += 1;
    }
  }

  if (Array.isArray(payload.announcements)) {
    for (const ann of payload.announcements) {
      await saveAnnouncement(ann);
      announcementsRestored += 1;
    }
  }

  if (Array.isArray(payload.packages)) {
    const existing = await getQuestionPackages();
    const existingTitles = new Set(existing.map((p) => p.title.toLowerCase()));
    for (const pkg of payload.packages) {
      if (existingTitles.has((pkg.title || '').toLowerCase())) continue;
      const { id: _id, questions = [], ...meta } = pkg;
      await saveQuestionPackageWithQuestions(
        meta,
        questions.map(({ id: _qid, package_id: _pid, ...qRest }) => qRest)
      );
      packagesRestored += 1;
    }
  }

  await logAdminAction(
    'IMPORT_SNAPSHOT',
    `Memulihkan snapshot (${packagesRestored} paket baru, ${formationsRestored} formasi, ${announcementsRestored} pengumuman)`
  );

  return { packagesRestored, announcementsRestored, formationsRestored };
}

export {
  getLeaderboardData,
  getCachedFormations,
};
