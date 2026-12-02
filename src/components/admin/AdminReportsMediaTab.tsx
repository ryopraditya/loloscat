import React, { useState } from 'react';
import { QuestionReport, QuestionReportStatus, StorageAssetItem } from '../../types';

interface AdminReportsMediaTabProps {
  reports: QuestionReport[];
  assets: StorageAssetItem[];
  onUpdateReport: (reportId: string, status: QuestionReportStatus, note: string) => Promise<void>;
  onUploadAsset: (file: File) => Promise<void>;
  onDeleteAsset: (path: string) => Promise<void>;
  onRefreshAssets: () => Promise<void>;
}

export const AdminReportsMediaTab: React.FC<AdminReportsMediaTabProps> = ({
  reports,
  assets,
  onUpdateReport,
  onUploadAsset,
  onDeleteAsset,
  onRefreshAssets,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | QuestionReportStatus>('ALL');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [onlyOrphans, setOnlyOrphans] = useState(false);

  const filteredReports = reports.filter((r) => statusFilter === 'ALL' || r.status === statusFilter);
  const filteredAssets = assets.filter((a) => !onlyOrphans || a.isOrphan);

  return (
    <div className="space-y-6">
      {/* Question Reports Inbox */}
      <div className="card-academic p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-surface-border pb-3">
          <h3 className="font-bold text-sm text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-status-danger text-[18px]">inbox</span>
            <span>Inbox Laporan Soal Bermasalah ({reports.length})</span>
          </h3>
          <div className="flex gap-1.5 text-xs">
            {(['ALL', 'OPEN', 'RESOLVED', 'DISMISSED'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                  statusFilter === st
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container text-secondary hover:text-on-surface'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {filteredReports.length === 0 ? (
          <p className="text-xs text-secondary text-center py-6">
            Tidak ada laporan soal pada filter ini.
          </p>
        ) : (
          <div className="space-y-3">
            {filteredReports.map((rep) => (
              <div
                key={rep.id}
                className="p-4 rounded-xl bg-surface-container-low border border-surface-border space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-twk-soft text-twk font-bold text-[10px]">
                      {rep.reason}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                        rep.status === 'OPEN'
                          ? 'bg-amber-100 text-amber-800'
                          : rep.status === 'RESOLVED'
                          ? 'bg-tkp-soft text-tkp'
                          : 'bg-surface-container text-secondary'
                      }`}
                    >
                      {rep.status}
                    </span>
                    <span className="font-data-mono text-[11px] text-secondary">Soal: {rep.question_id}</span>
                  </div>
                  <span className="text-[11px] text-secondary">
                    Pelapor: {rep.reporter_name || rep.reporter_email || 'Peserta'}
                  </span>
                </div>

                {rep.question_preview && (
                  <p className="text-on-surface font-medium bg-surface-container-lowest p-2.5 rounded-lg border border-surface-border">
                    {rep.question_preview}
                  </p>
                )}

                {rep.details && <p className="text-secondary">Catatan pelapor: {rep.details}</p>}

                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <input
                    type="text"
                    value={noteDrafts[rep.id] ?? rep.admin_note ?? ''}
                    onChange={(e) => setNoteDrafts((prev) => ({ ...prev, [rep.id]: e.target.value }))}
                    placeholder="Catatan tindak lanjut admin..."
                    className="flex-1 px-3 py-1.5 rounded-lg border border-surface-border bg-surface-container-lowest text-on-surface"
                  />
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => onUpdateReport(rep.id, 'RESOLVED', noteDrafts[rep.id] ?? rep.admin_note ?? '')}
                      className="px-3 py-1.5 rounded-lg bg-tkp text-white font-bold cursor-pointer"
                    >
                      Selesai
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateReport(rep.id, 'DISMISSED', noteDrafts[rep.id] ?? rep.admin_note ?? '')}
                      className="px-3 py-1.5 rounded-lg border border-surface-border text-secondary hover:bg-surface-container font-bold cursor-pointer"
                    >
                      Abaikan
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Storage Media Manager */}
      <div className="card-academic p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-surface-border pb-3">
          <div>
            <h3 className="font-bold text-sm text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-sky-brand text-[18px]">perm_media</span>
              <span>Manajer Aset Gambar (`exam-assets`)</span>
            </h3>
            <p className="text-[11px] text-secondary mt-0.5">
              Total {assets.length} file · {assets.filter((a) => a.isOrphan).length} tidak terpakai di paket soal
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs text-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={onlyOrphans}
                onChange={(e) => setOnlyOrphans(e.target.checked)}
                className="rounded border-surface-border"
              />
              <span>Hanya file orphan</span>
            </label>
            <label className="btn-secondary py-1.5 px-3 text-xs cursor-pointer">
              <span className="material-symbols-outlined text-[15px]">upload</span>
              <span>Upload Gambar</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void onUploadAsset(file);
                }}
              />
            </label>
            <button type="button" onClick={onRefreshAssets} className="btn-secondary py-1.5 px-3 text-xs">
              <span className="material-symbols-outlined text-[15px]">refresh</span>
            </button>
          </div>
        </div>

        {filteredAssets.length === 0 ? (
          <p className="text-xs text-secondary text-center py-6">
            Belum ada file gambar di bucket `exam-assets` atau belum ada file orphan.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredAssets.map((asset) => (
              <div
                key={asset.path}
                className="p-3 rounded-xl bg-surface-container-low border border-surface-border space-y-2 text-xs"
              >
                <div className="aspect-video rounded-lg overflow-hidden bg-surface-container border border-surface-border flex items-center justify-center">
                  {asset.publicUrl ? (
                    <img src={asset.publicUrl} alt={asset.name} className="w-full h-full object-contain" />
                  ) : (
                    <span className="material-symbols-outlined text-3xl text-secondary">image</span>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-on-surface truncate" title={asset.path}>
                    {asset.name}
                  </span>
                  {asset.isOrphan && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                      Orphan
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between text-[11px] text-secondary">
                  <span>{Math.round(asset.size / 1024)} KB</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Hapus permanen aset ${asset.name}?`)) {
                        void onDeleteAsset(asset.path);
                      }
                    }}
                    className="text-status-danger font-bold hover:underline cursor-pointer"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
