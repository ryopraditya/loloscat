import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  AdminAuditLog,
  AdminSnapshotPayload,
  Announcement,
  BackendHealthStatus,
  DuelRoomRecord,
  LeaderboardEntry,
  ManagedUserRecord,
  QuestionPackage,
  QuestionReport,
  QuestionReportStatus,
  StorageAssetItem,
} from '../types';
import {
  AdminPlatformOverview,
  DynamicSKBFormation,
  adminDeleteLeaderboardEntry,
  cleanupStaleDuelRooms,
  clearAdminAuditLogs,
  closeDuelRoom,
  createPublicFlashcardDeck,
  deleteAnnouncement,
  deleteFlashcardDeck,
  deleteFormation,
  deleteStorageAsset,
  exportAdminSnapshot,
  getAdminAuditLogs,
  getAdminItemAnalysis,
  getAdminPlatformOverview,
  getAllAnnouncements,
  getAllDuelRooms,
  getAllQuestionReports,
  getAllUsersForAdmin,
  getDynamicFormations,
  getLeaderboardData,
  getSuspiciousLeaderboardEntries,
  importAdminSnapshot,
  listStorageAssets,
  logAdminAction,
  markOrphanStorageAssets,
  resetLeaderboardSeason,
  runBackendHealthCheck,
  saveAnnouncement,
  saveAppSettings,
  setDefaultFormation,
  saveFormation,
  syncLocalBankToCloud,
  syncSinglePackageToCloud,
  toggleUserSuspension,
  updateQuestionReportStatus,
  uploadImageToStorage,
} from '../lib/backend';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { usePlatform } from '../context/PlatformContext';
import { AdminOverviewTab } from '../components/admin/AdminOverviewTab';
import { AdminContentTab } from '../components/admin/AdminContentTab';
import { AdminReportsMediaTab } from '../components/admin/AdminReportsMediaTab';
import { AdminUsersModerationTab } from '../components/admin/AdminUsersModerationTab';
import { AdminConfigTab } from '../components/admin/AdminConfigTab';
import { AdminAuditBackupTab } from '../components/admin/AdminAuditBackupTab';

type AdminTabId = 'overview' | 'content' | 'reports' | 'moderation' | 'config' | 'audit';

export const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const {
    packages,
    mistakes,
    decks,
    refreshData,
    updatePackage,
    deletePackage,
    importPackage,
    clearAllResultsAndLeaderboard,
    clearDuelHistory,
  } = useApp();
  const { appSettings, refreshPlatformConfig } = usePlatform();

  const [activeTab, setActiveTab] = useState<AdminTabId>('overview');
  const [statusBanner, setStatusBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [loadingAdmin, setLoadingAdmin] = useState(false);

  const [overview, setOverview] = useState<AdminPlatformOverview | null>(null);
  const [health, setHealth] = useState<BackendHealthStatus | null>(null);
  const [isCheckingHealth, setIsCheckingHealth] = useState(false);
  const [isSyncingBank, setIsSyncingBank] = useState(false);

  const [allFormations, setAllFormations] = useState<DynamicSKBFormation[]>([]);
  const [allAnnouncements, setAllAnnouncements] = useState<Announcement[]>([]);
  const [reports, setReports] = useState<QuestionReport[]>([]);
  const [assets, setAssets] = useState<StorageAssetItem[]>([]);
  const [users, setUsers] = useState<ManagedUserRecord[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [duelRooms, setDuelRooms] = useState<DuelRoomRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);

  const showToast = (type: 'success' | 'error', text: string) => {
    setStatusBanner({ type, text });
    setTimeout(() => setStatusBanner(null), 4000);
  };

  const itemAnalysis = useMemo(() => getAdminItemAnalysis(packages, mistakes), [packages, mistakes]);
  const suspiciousFlags = useMemo(() => getSuspiciousLeaderboardEntries(leaderboard), [leaderboard]);

  const loadAllAdminData = useCallback(async () => {
    setLoadingAdmin(true);
    try {
      const [
        ov,
        forms,
        anns,
        reps,
        usrs,
        lead,
        rooms,
        logs,
        rawAssets,
      ] = await Promise.all([
        getAdminPlatformOverview(),
        getDynamicFormations(true),
        getAllAnnouncements(),
        getAllQuestionReports(),
        getAllUsersForAdmin(),
        getLeaderboardData(),
        getAllDuelRooms(),
        getAdminAuditLogs(),
        listStorageAssets(),
      ]);
      setOverview(ov);
      setAllFormations(forms);
      setAllAnnouncements(anns);
      setReports(reps);
      setUsers(usrs);
      setLeaderboard(lead);
      setDuelRooms(rooms);
      setAuditLogs(logs);
      setAssets(markOrphanStorageAssets(rawAssets, packages));
    } catch (err: any) {
      showToast('error', err?.message || 'Gagal memuat sebagian data admin');
    } finally {
      setLoadingAdmin(false);
    }
  }, [packages]);

  const handleRunHealthCheck = useCallback(async () => {
    setIsCheckingHealth(true);
    try {
      const result = await runBackendHealthCheck();
      setHealth(result);
    } finally {
      setIsCheckingHealth(false);
    }
  }, []);

  useEffect(() => {
    void loadAllAdminData();
    void handleRunHealthCheck();
  }, [loadAllAdminData, handleRunHealthCheck]);

  const tabs: { id: AdminTabId; label: string; icon: string; badge?: number }[] = [
    { id: 'overview', label: 'Analitik & Health', icon: 'analytics' },
    { id: 'content', label: 'Soal, Formasi & Deck', icon: 'library_books' },
    {
      id: 'reports',
      label: 'Laporan & Media',
      icon: 'flag',
      badge: reports.filter((r) => r.status === 'OPEN').length,
    },
    {
      id: 'moderation',
      label: 'Peserta & Moderasi',
      icon: 'shield_person',
      badge: suspiciousFlags.length,
    },
    { id: 'config', label: 'Konfigurasi & Info', icon: 'tune' },
    { id: 'audit', label: 'Audit & Snapshot', icon: 'history' },
  ];

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="card-academic p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-primary text-on-primary text-[11px] font-bold">
              <span className="material-symbols-outlined text-[14px]">verified_user</span>
              <span>ADMIN GOOGLE TERVERIFIKASI</span>
            </span>
            <span className="text-xs text-secondary font-data-mono">{user?.email}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface">
            Admin Command Center
          </h1>
          <p className="text-xs sm:text-sm text-secondary">
            Pusat kendali terpadu bank soal, formasi SKB, moderasi peserta, leaderboard, pengumuman, dan konfigurasi platform.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            void loadAllAdminData();
            void handleRunHealthCheck();
            void refreshPlatformConfig();
          }}
          disabled={loadingAdmin}
          className="btn-secondary py-2 px-4 text-xs shrink-0"
        >
          <span className="material-symbols-outlined text-[16px]">refresh</span>
          <span>{loadingAdmin ? 'Menyegarkan...' : 'Refresh Data'}</span>
        </button>
      </div>

      {statusBanner && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            statusBanner.type === 'success'
              ? 'bg-tkp-soft text-tkp border-tkp/30'
              : 'bg-twk-soft text-status-danger border-status-danger/30'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">
            {statusBanner.type === 'success' ? 'check_circle' : 'error'}
          </span>
          <span>{statusBanner.text}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'bg-surface-container-lowest border border-surface-border text-secondary hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[17px]">{tab.icon}</span>
              <span>{tab.label}</span>
              {tab.badge && tab.badge > 0 ? (
                <span className="px-1.5 py-0.5 rounded-full bg-status-danger text-white text-[10px] font-bold">
                  {tab.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      {activeTab === 'overview' && (
        <AdminOverviewTab
          overview={overview}
          itemAnalysis={itemAnalysis}
          health={health}
          isCheckingHealth={isCheckingHealth}
          onRunHealthCheck={handleRunHealthCheck}
        />
      )}

      {activeTab === 'content' && (
        <AdminContentTab
          packages={packages}
          formations={allFormations}
          decks={decks}
          isSyncingBank={isSyncingBank}
          onSyncLocalBank={async () => {
            setIsSyncingBank(true);
            try {
              const res = await syncLocalBankToCloud();
              await refreshData();
              await loadAllAdminData();
              showToast('success', `Sinkronisasi selesai: ${res.importedPackages} paket (${res.importedQuestions} soal)`);
            } finally {
              setIsSyncingBank(false);
            }
          }}
          onSyncSingleBundledPackage={async (pkg) => {
            setIsSyncingBank(true);
            try {
              const res = await syncSinglePackageToCloud(pkg);
              await refreshData();
              await loadAllAdminData();
              showToast(
                'success',
                res.imported
                  ? `"${pkg.title}" (${res.questionsCount} soal) berhasil didorong ke cloud.`
                  : `"${pkg.title}" sudah tersedia di cloud.`
              );
            } finally {
              setIsSyncingBank(false);
            }
          }}
          onUpdatePackage={async (pkgId, patch) => {
            await updatePackage(pkgId, patch);
            await logAdminAction('UPDATE_PACKAGE', `Memperbarui paket soal (${pkgId})`, 'question_packages', pkgId, patch as Record<string, unknown>);
            showToast('success', 'Paket soal diperbarui.');
          }}
          onDeletePackage={async (pkgId) => {
            await deletePackage(pkgId);
            await logAdminAction('DELETE_PACKAGE', `Menghapus paket soal (${pkgId})`, 'question_packages', pkgId);
            showToast('success', 'Paket soal dihapus.');
          }}
          onDuplicatePackage={async (pkg: QuestionPackage) => {
            const { id: _id, questions = [], ...meta } = pkg;
            await importPackage(
              { ...meta, title: `${pkg.title} (Salinan)` },
              questions.map(({ id: _qid, package_id: _pid, ...q }) => q)
            );
            await logAdminAction('DUPLICATE_PACKAGE', `Menduplikasi paket "${pkg.title}"`, 'question_packages', pkg.id);
            showToast('success', 'Paket berhasil diduplikasi.');
          }}
          onSaveFormation={async (f) => {
            await saveFormation(f);
            await logAdminAction('SAVE_FORMATION', `Menyimpan formasi SKB "${f.name}"`, 'skb_formations', f.id);
            await refreshPlatformConfig();
            await loadAllAdminData();
            showToast('success', `Formasi "${f.name}" tersimpan.`);
          }}
          onDeleteFormation={async (id) => {
            await deleteFormation(id);
            await logAdminAction('DELETE_FORMATION', `Menghapus formasi SKB (${id})`, 'skb_formations', id);
            await refreshPlatformConfig();
            await loadAllAdminData();
            showToast('success', 'Formasi dihapus.');
          }}
          onSetDefaultFormation={async (id) => {
            await setDefaultFormation(id);
            await logAdminAction('SET_DEFAULT_FORMATION', `Menetapkan formasi default (${id})`, 'skb_formations', id);
            await refreshPlatformConfig();
            await loadAllAdminData();
            showToast('success', 'Formasi default diperbarui.');
          }}
          onCreatePublicDeck={async (payload) => {
            await createPublicFlashcardDeck(
              {
                title: payload.title,
                category: payload.category,
                regulation_ref: payload.regulation_ref,
                description: payload.description,
                mastery_percentage: 0,
              },
              [
                {
                  front_text: payload.front_text,
                  back_text: payload.back_text,
                  category: payload.category,
                  mastery_level: 0,
                  interval_days: 1,
                  ease_factor: 2.5,
                  repetitions: 0,
                  next_review_at: new Date().toISOString(),
                },
              ]
            );
            await refreshData();
            await loadAllAdminData();
            showToast('success', `Deck "${payload.title}" diterbitkan.`);
          }}
          onDeleteDeck={async (deckId) => {
            await deleteFlashcardDeck(deckId);
            await refreshData();
            await loadAllAdminData();
            showToast('success', 'Deck flashcard dihapus.');
          }}
        />
      )}

      {activeTab === 'reports' && (
        <AdminReportsMediaTab
          reports={reports}
          assets={assets}
          onUpdateReport={async (id, status: QuestionReportStatus, note) => {
            await updateQuestionReportStatus(id, status, note);
            await loadAllAdminData();
            showToast('success', `Laporan ${id} ditandai ${status}.`);
          }}
          onUploadAsset={async (file) => {
            await uploadImageToStorage(file, file.name);
            await logAdminAction('UPLOAD_ASSET', `Mengunggah aset gambar ${file.name}`, 'storage');
            const rawAssets = await listStorageAssets();
            setAssets(markOrphanStorageAssets(rawAssets, packages));
            showToast('success', `Gambar ${file.name} berhasil diunggah.`);
          }}
          onDeleteAsset={async (path) => {
            await deleteStorageAsset(path);
            const rawAssets = await listStorageAssets();
            setAssets(markOrphanStorageAssets(rawAssets, packages));
            showToast('success', 'Aset storage dihapus.');
          }}
          onRefreshAssets={async () => {
            const rawAssets = await listStorageAssets();
            setAssets(markOrphanStorageAssets(rawAssets, packages));
          }}
        />
      )}

      {activeTab === 'moderation' && (
        <AdminUsersModerationTab
          users={users}
          leaderboard={leaderboard}
          suspiciousFlags={suspiciousFlags}
          activeSeason={appSettings.active_season}
          duelRooms={duelRooms}
          currentAdminId={user?.id}
          onToggleSuspend={async (userId, suspend, reason) => {
            await toggleUserSuspension(userId, suspend, reason);
            await loadAllAdminData();
            showToast('success', suspend ? 'Pengguna ditangguhkan.' : 'Akun pengguna diaktifkan kembali.');
          }}
          onDeleteLeaderboardEntry={async (entryId) => {
            await adminDeleteLeaderboardEntry(entryId);
            await loadAllAdminData();
            showToast('success', 'Entri leaderboard dihapus.');
          }}
          onResetSeason={async (seasonName) => {
            await resetLeaderboardSeason(seasonName);
            await refreshPlatformConfig();
            await refreshData();
            await loadAllAdminData();
            showToast('success', `Musim leaderboard direset ke "${seasonName}".`);
          }}
          onCloseDuelRoom={async (roomId) => {
            await closeDuelRoom(roomId);
            await loadAllAdminData();
            showToast('success', 'Room duel ditutup paksa.');
          }}
          onCleanupStaleRooms={async () => {
            const deleted = await cleanupStaleDuelRooms(24);
            await loadAllAdminData();
            showToast('success', `${deleted} room usang berhasil dibersihkan.`);
          }}
        />
      )}

      {activeTab === 'config' && (
        <AdminConfigTab
          settings={appSettings}
          announcements={allAnnouncements}
          onSaveSettings={async (patch) => {
            await saveAppSettings(patch);
            await logAdminAction('UPDATE_SETTINGS', 'Memperbarui konfigurasi global platform', 'app_settings', 'global');
            await refreshPlatformConfig();
            await loadAllAdminData();
            showToast('success', 'Pengaturan global berhasil disimpan.');
          }}
          onSaveAnnouncement={async (item) => {
            await saveAnnouncement(item);
            await logAdminAction('SAVE_ANNOUNCEMENT', `Menyimpan pengumuman "${item.title}"`, 'announcements');
            await refreshPlatformConfig();
            await loadAllAdminData();
            showToast('success', 'Pengumuman berhasil disimpan.');
          }}
          onDeleteAnnouncement={async (id) => {
            await deleteAnnouncement(id);
            await logAdminAction('DELETE_ANNOUNCEMENT', `Menghapus pengumuman (${id})`, 'announcements', id);
            await refreshPlatformConfig();
            await loadAllAdminData();
            showToast('success', 'Pengumuman dihapus.');
          }}
        />
      )}

      {activeTab === 'audit' && (
        <AdminAuditBackupTab
          auditLogs={auditLogs}
          onClearAuditLogs={async () => {
            await clearAdminAuditLogs();
            await loadAllAdminData();
            showToast('success', 'Log audit dibersihkan.');
          }}
          onExportSnapshot={async () => {
            const snap = await exportAdminSnapshot();
            const blob = new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `loloscat-admin-snapshot-${new Date().toISOString().slice(0, 10)}.json`;
            a.click();
            URL.revokeObjectURL(url);
            await loadAllAdminData();
            showToast('success', 'Snapshot JSON berhasil diekspor.');
          }}
          onImportSnapshot={async (payload: AdminSnapshotPayload) => {
            const res = await importAdminSnapshot(payload);
            await refreshPlatformConfig();
            await refreshData();
            await loadAllAdminData();
            showToast(
              'success',
              `Snapshot dipulihkan (${res.packagesRestored} paket baru, ${res.formationsRestored} formasi, ${res.announcementsRestored} pengumuman).`
            );
          }}
          onResetLeaderboardAndResults={async () => {
            await clearAllResultsAndLeaderboard();
            await logAdminAction('RESET_LEADERBOARD', 'Mengosongkan riwayat ujian & leaderboard dari Danger Zone');
            await refreshData();
            await loadAllAdminData();
            showToast('success', 'Leaderboard & riwayat ujian dibersihkan.');
          }}
          onResetDuelStats={async () => {
            await clearDuelHistory();
            await logAdminAction('RESET_DUEL_MMR', 'Mereset riwayat & MMR Duel Arena');
            await loadAllAdminData();
            showToast('success', 'Riwayat & MMR Duel Arena direset.');
          }}
          onCleanupStaleRooms={async () => {
            const deleted = await cleanupStaleDuelRooms(24);
            await loadAllAdminData();
            showToast('success', `${deleted} room duel usang dibersihkan.`);
          }}
        />
      )}
    </div>
  );
};
