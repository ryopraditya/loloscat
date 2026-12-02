import React from 'react';
import { AdminAuditLog, AdminSnapshotPayload } from '../../types';

interface AdminAuditBackupTabProps {
  auditLogs: AdminAuditLog[];
  onClearAuditLogs: () => Promise<void>;
  onExportSnapshot: () => Promise<void>;
  onImportSnapshot: (payload: AdminSnapshotPayload) => Promise<void>;
  onResetLeaderboardAndResults: () => Promise<void>;
  onResetDuelStats: () => Promise<void>;
  onCleanupStaleRooms: () => Promise<void>;
}

export const AdminAuditBackupTab: React.FC<AdminAuditBackupTabProps> = ({
  auditLogs,
  onClearAuditLogs,
  onExportSnapshot,
  onImportSnapshot,
  onResetLeaderboardAndResults,
  onResetDuelStats,
  onCleanupStaleRooms,
}) => {
  const handleSnapshotUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || '{}')) as AdminSnapshotPayload;
        await onImportSnapshot(parsed);
      } catch {
        window.alert('File snapshot JSON tidak valid.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* Full Snapshot Export / Restore */}
      <div className="card-academic p-5 space-y-4">
        <div className="border-b border-surface-border pb-3">
          <h3 className="font-bold text-sm text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-sky-brand text-[18px]">backup</span>
            <span>Snapshot Backup &amp; Restore Penuh Platform</span>
          </h3>
          <p className="text-xs text-secondary mt-0.5">
            Ekspor seluruh paket soal, formasi SKB, pengumuman, flashcard, dan pengaturan global dalam satu file JSON.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={onExportSnapshot} className="btn-primary py-2.5 px-4 text-xs">
            <span className="material-symbols-outlined text-[16px]">download</span>
            <span>Export Full Snapshot (.json)</span>
          </button>

          <label className="btn-secondary py-2.5 px-4 text-xs cursor-pointer">
            <span className="material-symbols-outlined text-[16px] text-sky-brand">upload</span>
            <span>Restore Snapshot (.json)</span>
            <input type="file" accept=".json,application/json" onChange={handleSnapshotUpload} className="hidden" />
          </label>
        </div>
      </div>

      {/* Centralized Danger Zone */}
      <div className="card-academic p-5 border-2 border-status-danger/30 space-y-4">
        <div className="border-b border-status-danger/20 pb-3">
          <h3 className="font-bold text-sm text-status-danger flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">warning</span>
            <span>Danger Zone Administrator</span>
          </h3>
          <p className="text-xs text-secondary mt-0.5">
            Operasi pembersihan permanen yang hanya dapat dilakukan oleh Google Admin terverifikasi.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Yakin reset seluruh riwayat ujian dan leaderboard?')) {
                void onResetLeaderboardAndResults();
              }
            }}
            className="p-3.5 rounded-xl bg-twk-soft/60 border border-status-danger/30 text-status-danger font-bold hover:bg-status-danger hover:text-white transition-colors text-left space-y-1 cursor-pointer"
          >
            <span className="block">Reset Leaderboard &amp; Riwayat</span>
            <span className="block text-[11px] font-normal opacity-80">Kosongkan arsip nilai &amp; skor CAT</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (window.confirm('Yakin reset riwayat dan MMR Duel Arena?')) {
                void onResetDuelStats();
              }
            }}
            className="p-3.5 rounded-xl bg-surface-container-low border border-surface-border text-on-surface font-bold hover:bg-surface-container transition-colors text-left space-y-1 cursor-pointer"
          >
            <span className="block">Reset Duel Arena &amp; MMR</span>
            <span className="block text-[11px] font-normal text-secondary">Kembalikan MMR ke 750 pts</span>
          </button>

          <button
            type="button"
            onClick={onCleanupStaleRooms}
            className="p-3.5 rounded-xl bg-surface-container-low border border-surface-border text-on-surface font-bold hover:bg-surface-container transition-colors text-left space-y-1 cursor-pointer"
          >
            <span className="block">Bersihkan Room Duel Usang</span>
            <span className="block text-[11px] font-normal text-secondary">Hapus room &gt; 24 jam tanpa aktivitas</span>
          </button>
        </div>
      </div>

      {/* Admin Audit Log */}
      <div className="card-academic p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-surface-border pb-3">
          <h3 className="font-bold text-sm text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-sky-brand text-[18px]">history</span>
            <span>Log Audit Aktivitas Admin ({auditLogs.length})</span>
          </h3>
          {auditLogs.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Bersihkan seluruh log audit?')) {
                  void onClearAuditLogs();
                }
              }}
              className="text-xs font-bold text-status-danger hover:underline cursor-pointer"
            >
              Bersihkan Log
            </button>
          )}
        </div>

        {auditLogs.length === 0 ? (
          <p className="text-xs text-secondary text-center py-6">Belum ada catatan aktivitas admin.</p>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1 text-xs">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-xl bg-surface-container-low border border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-primary text-on-primary text-[10px] font-bold">
                      {log.action}
                    </span>
                    <span className="font-semibold text-on-surface">{log.summary}</span>
                  </div>
                  <div className="text-[11px] text-secondary font-data-mono">
                    Oleh: {log.admin_email} {log.target_type ? `· ${log.target_type}` : ''}
                  </div>
                </div>
                <span className="text-[11px] text-secondary font-data-mono shrink-0">
                  {new Date(log.created_at).toLocaleString('id-ID')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
