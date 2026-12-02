import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FlashcardDeck, QuestionPackage } from '../../types';
import { DynamicSKBFormation, getBundledAdminPackages } from '../../lib/backend';

interface AdminContentTabProps {
  packages: QuestionPackage[];
  formations: DynamicSKBFormation[];
  decks: FlashcardDeck[];
  isSyncingBank: boolean;
  onSyncLocalBank: () => Promise<void>;
  onSyncSingleBundledPackage: (pkg: QuestionPackage) => Promise<void>;
  onUpdatePackage: (pkgId: string, patch: Partial<QuestionPackage>) => Promise<void>;
  onDeletePackage: (pkgId: string) => Promise<void>;
  onDuplicatePackage: (pkg: QuestionPackage) => Promise<void>;
  onSaveFormation: (f: DynamicSKBFormation) => Promise<void>;
  onDeleteFormation: (id: string) => Promise<void>;
  onSetDefaultFormation: (id: string) => Promise<void>;
  onCreatePublicDeck: (payload: {
    title: string;
    category: string;
    regulation_ref: string;
    description: string;
    front_text: string;
    back_text: string;
  }) => Promise<void>;
  onDeleteDeck: (deckId: string) => Promise<void>;
}

export const AdminContentTab: React.FC<AdminContentTabProps> = ({
  packages,
  formations,
  decks,
  isSyncingBank,
  onSyncLocalBank,
  onSyncSingleBundledPackage,
  onUpdatePackage,
  onDeletePackage,
  onDuplicatePackage,
  onSaveFormation,
  onDeleteFormation,
  onSetDefaultFormation,
  onCreatePublicDeck,
  onDeleteDeck,
}) => {
  const navigate = useNavigate();
  const bundledPackages = useMemo(() => getBundledAdminPackages(), []);
  const syncedTitleSet = useMemo(
    () => new Set(packages.map((p) => p.title.toLowerCase())),
    [packages]
  );
  const pendingBundledCount = bundledPackages.filter(
    (bp) => !syncedTitleSet.has(bp.title.toLowerCase())
  ).length;

  // Formation Editor State
  const [fId, setFId] = useState('');
  const [fName, setFName] = useState('');
  const [fAgency, setFAgency] = useState('');
  const [fDuration, setFDuration] = useState(90);
  const [fClusters, setFClusters] = useState('');
  const [fDesc, setFDesc] = useState('');

  // Public Flashcard Creator State
  const [deckTitle, setDeckTitle] = useState('');
  const [deckCategory, setDeckCategory] = useState('SKB_STATISTISI');
  const [deckRef, setDeckRef] = useState('UU No. 16 Tahun 1997');
  const [deckDesc, setDeckDesc] = useState('');
  const [cardFront, setCardFront] = useState('');
  const [cardBack, setCardBack] = useState('');

  const handleSaveFormationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fName.trim() || !fAgency.trim()) return;
    const slug = (fId.trim() || fName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_'));
    await onSaveFormation({
      id: slug,
      name: fName.trim(),
      agency: fAgency.trim(),
      examType: `SKB_${slug.toUpperCase()}`,
      description: fDesc.trim() || `Materi SKB formasi ${fName.trim()}.`,
      defaultDurationMinutes: Number(fDuration) || 90,
      clusters: fClusters
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
      isActive: true,
    });
    setFId('');
    setFName('');
    setFAgency('');
    setFClusters('');
    setFDesc('');
  };

  const handleCreateDeckSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deckTitle.trim() || !cardFront.trim() || !cardBack.trim()) return;
    await onCreatePublicDeck({
      title: deckTitle.trim(),
      category: deckCategory.trim(),
      regulation_ref: deckRef.trim(),
      description: deckDesc.trim() || 'Deck flashcard resmi LolosCAT.',
      front_text: cardFront.trim(),
      back_text: cardBack.trim(),
    });
    setDeckTitle('');
    setDeckDesc('');
    setCardFront('');
    setCardBack('');
  };

  return (
    <div className="space-y-6">
      {/* Sync Local -> Cloud & Import Shortcuts */}
      <div className="card-academic p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-[#EAF5FF] via-surface-container-lowest to-surface-container-lowest dark:from-[#152840]">
        <div>
          <h3 className="font-bold text-sm text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-sky-brand text-[18px]">cloud_sync</span>
            <span>Sinkronisasi 3 Paket SKD 2026 + SKB &amp; Import ZIP</span>
          </h3>
          <p className="text-xs text-secondary mt-1">
            {pendingBundledCount > 0
              ? `${pendingBundledCount} dari ${bundledPackages.length} paket bawaan 2026 belum didorong ke tabel publik Supabase. Klik Sync untuk mengaktifkannya di daftar Manajemen Paket.`
              : `Seluruh ${bundledPackages.length} paket resmi bawaan 2026 (Paket 1, Paket 2, Paket 3 SKD + SKB BPS) sudah tersinkron di cloud.`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            disabled={isSyncingBank}
            onClick={onSyncLocalBank}
            className="btn-primary py-2 px-4 text-xs"
          >
            <span className="material-symbols-outlined text-[16px]">cloud_upload</span>
            <span>
              {isSyncingBank
                ? 'Menyinkronkan...'
                : pendingBundledCount > 0
                ? `Sync ${pendingBundledCount} Paket ke Cloud`
                : 'Semua Paket Tersinkron'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/import?tab=zip')}
            className="btn-secondary py-2 px-3.5 text-xs"
          >
            <span className="material-symbols-outlined text-[16px]">folder_zip</span>
            <span>Import ZIP + Copy Prompt AI</span>
          </button>
        </div>
      </div>

      {/* Bundled Official 2026 Packages Status */}
      <div className="card-academic p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-border pb-3">
          <div>
            <h3 className="font-bold text-sm text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-tkp text-[18px]">dataset</span>
              <span>Paket Resmi Bawaan CPNS 2026 ({bundledPackages.length} Paket)</span>
            </h3>
            <p className="text-[11px] text-secondary mt-0.5">
              Paket 1–3 SKD (masing-masing 110 soal) &amp; SKB Statistisi BPS (60 soal) langsung dari bank soal lokal. Dorong ke Cloud untuk diedit/diatur jadwalnya di tabel bawah.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {bundledPackages.map((bp) => {
            const isSynced = syncedTitleSet.has(bp.title.toLowerCase());
            return (
              <div
                key={bp.id}
                className="p-3.5 rounded-xl bg-surface-container-low border border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-on-surface">{bp.title}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isSynced ? 'bg-tkp-soft text-tkp' : 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                      }`}
                    >
                      {isSynced ? 'Sudah di Cloud' : 'Belum di Cloud'}
                    </span>
                  </div>
                  <p className="text-[11px] text-secondary">
                    {bp.category} · {bp.questions?.length ?? bp.total_questions} soal · {bp.time_limit_minutes} menit
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isSyncingBank || isSynced}
                  onClick={() => void onSyncSingleBundledPackage(bp)}
                  className="btn-secondary py-1.5 px-3 text-[11px] shrink-0 disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[15px]">
                    {isSynced ? 'check_circle' : 'cloud_upload'}
                  </span>
                  <span>{isSynced ? 'Tersinkron' : 'Dorong ke Cloud'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Packages Management Table */}
      <div className="card-academic p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-surface-border pb-3">
          <h3 className="font-bold text-sm text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-sky-brand text-[18px]">inventory_2</span>
            <span>Manajemen Paket Soal ({packages.length})</span>
          </h3>
          <button
            type="button"
            onClick={() => navigate('/bank-soal')}
            className="text-xs font-bold text-sky-brand hover:underline cursor-pointer"
          >
            Edit Butir Soal di Bank Soal →
          </button>
        </div>

        {packages.length === 0 ? (
          <p className="text-xs text-secondary text-center py-6">
            Belum ada paket tersimpan di cloud/lokal. Gunakan tombol Sync atau Import JSON.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[11px] uppercase text-secondary border-b border-surface-border">
                <tr>
                  <th className="py-2 pr-3">Paket</th>
                  <th className="py-2 px-2">Kategori</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 px-2">Publik &amp; Unggulan</th>
                  <th className="py-2 px-2">Jadwal Event</th>
                  <th className="py-2 pl-2 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {packages.map((pkg) => (
                  <tr key={pkg.id} className="hover:bg-surface-container-low/60">
                    <td className="py-2.5 pr-3">
                      <div className="font-bold text-on-surface">{pkg.title}</div>
                      <div className="text-[11px] text-secondary">
                        {pkg.questions?.length ?? pkg.total_questions} soal · {pkg.time_limit_minutes} mnt
                      </div>
                    </td>
                    <td className="py-2.5 px-2 font-semibold">{pkg.category}</td>
                    <td className="py-2.5 px-2">
                      <select
                        value={pkg.status || 'PUBLISHED'}
                        onChange={(e) =>
                          onUpdatePackage(pkg.id, {
                            status: e.target.value as 'DRAFT' | 'PUBLISHED' | 'ARCHIVED',
                          })
                        }
                        className="px-2 py-1 rounded border border-surface-border bg-surface-container-lowest text-[11px] font-semibold"
                      >
                        <option value="PUBLISHED">PUBLISHED</option>
                        <option value="DRAFT">DRAFT</option>
                        <option value="ARCHIVED">ARCHIVED</option>
                      </select>
                    </td>
                    <td className="py-2.5 px-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onUpdatePackage(pkg.id, { is_public: !pkg.is_public })}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                            pkg.is_public !== false
                              ? 'bg-tkp-soft text-tkp'
                              : 'bg-surface-container text-secondary'
                          }`}
                        >
                          {pkg.is_public !== false ? 'Publik' : 'Privat'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdatePackage(pkg.id, { is_featured: !pkg.is_featured })}
                          title="Tandai paket unggulan"
                          className={`p-1 rounded cursor-pointer ${
                            pkg.is_featured ? 'text-amber-500' : 'text-muted-text'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            {pkg.is_featured ? 'star' : 'star_outline'}
                          </span>
                        </button>
                      </div>
                    </td>
                    <td className="py-2.5 px-2">
                      <input
                        type="date"
                        value={pkg.event_starts_at ? pkg.event_starts_at.slice(0, 10) : ''}
                        onChange={(e) =>
                          onUpdatePackage(pkg.id, {
                            event_starts_at: e.target.value ? `${e.target.value}T00:00:00Z` : null,
                          })
                        }
                        className="px-2 py-1 rounded border border-surface-border bg-surface-container-lowest text-[11px]"
                      />
                    </td>
                    <td className="py-2.5 pl-2 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onDuplicatePackage(pkg)}
                          title="Duplikasi paket"
                          className="p-1.5 rounded-lg hover:bg-surface-container text-sky-brand cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[16px]">content_copy</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Hapus paket "${pkg.title}"?`)) {
                              void onDeletePackage(pkg.id);
                            }
                          }}
                          title="Hapus paket"
                          className="p-1.5 rounded-lg hover:bg-twk-soft text-status-danger cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[16px]">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Dynamic SKB Formations & Public Flashcard Decks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* SKB Formations */}
        <div className="card-academic p-5 space-y-4">
          <div className="border-b border-surface-border pb-3">
            <h3 className="font-bold text-sm text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-tkp text-[18px]">work</span>
              <span>Formasi SKB Dinamis ({formations.length})</span>
            </h3>
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {formations.map((f) => (
              <div
                key={f.id}
                className="p-3 rounded-xl bg-surface-container-low border border-surface-border flex items-start justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-on-surface">{f.name}</span>
                    {f.isDefault && (
                      <span className="px-2 py-0.5 rounded-full bg-tkp-soft text-tkp text-[10px] font-bold">
                        Default
                      </span>
                    )}
                    {f.isActive === false && (
                      <span className="px-2 py-0.5 rounded-full bg-surface-container text-secondary text-[10px] font-bold">
                        Nonaktif
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-secondary">
                    {f.agency} · {f.defaultDurationMinutes} mnt · ID: {f.id}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {!f.isDefault && (
                    <button
                      type="button"
                      onClick={() => onSetDefaultFormation(f.id)}
                      className="px-2 py-1 rounded border border-surface-border text-[10px] font-bold hover:bg-surface-container cursor-pointer"
                    >
                      Jadikan Default
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onSaveFormation({ ...f, isActive: f.isActive === false })}
                    className="p-1 text-secondary hover:text-sky-brand cursor-pointer"
                    title="Aktif/Nonaktifkan"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      {f.isActive === false ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                  {f.id !== 'statistisi_bps' && (
                    <button
                      type="button"
                      onClick={() => onDeleteFormation(f.id)}
                      className="p-1 text-status-danger cursor-pointer"
                      title="Hapus formasi"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleSaveFormationSubmit} className="space-y-2.5 pt-2 border-t border-surface-border text-xs">
            <span className="font-bold text-on-surface block">Tambah / Perbarui Formasi SKB</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={fId}
                onChange={(e) => setFId(e.target.value)}
                placeholder="ID slug (opsional, mis: perencana)"
                className="px-3 py-2 rounded-lg border border-surface-border bg-surface-container-lowest text-on-surface"
              />
              <input
                type="text"
                value={fName}
                onChange={(e) => setFName(e.target.value)}
                placeholder="Nama Formasi *"
                required
                className="px-3 py-2 rounded-lg border border-surface-border bg-surface-container-lowest text-on-surface"
              />
              <input
                type="text"
                value={fAgency}
                onChange={(e) => setFAgency(e.target.value)}
                placeholder="Instansi (mis: BPS / Bappenas) *"
                required
                className="px-3 py-2 rounded-lg border border-surface-border bg-surface-container-lowest text-on-surface"
              />
              <input
                type="number"
                value={fDuration}
                onChange={(e) => setFDuration(Number(e.target.value))}
                min={15}
                placeholder="Durasi (menit)"
                className="px-3 py-2 rounded-lg border border-surface-border bg-surface-container-lowest text-on-surface"
              />
            </div>
            <input
              type="text"
              value={fClusters}
              onChange={(e) => setFClusters(e.target.value)}
              placeholder="Klaster materi dipisah koma (opsional)"
              className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-container-lowest text-on-surface"
            />
            <input
              type="text"
              value={fDesc}
              onChange={(e) => setFDesc(e.target.value)}
              placeholder="Deskripsi singkat formasi"
              className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-container-lowest text-on-surface"
            />
            <button type="submit" className="btn-primary py-2 px-4 text-xs w-full">
              Simpan Formasi SKB
            </button>
          </form>
        </div>

        {/* Public Flashcard Decks */}
        <div className="card-academic p-5 space-y-4">
          <div className="border-b border-surface-border pb-3">
            <h3 className="font-bold text-sm text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-tiu text-[18px]">style</span>
              <span>Deck Flashcard Resmi ({decks.length})</span>
            </h3>
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {decks.length === 0 ? (
              <p className="text-xs text-secondary text-center py-4">Belum ada deck flashcard.</p>
            ) : (
              decks.map((d) => (
                <div
                  key={d.id}
                  className="p-3 rounded-xl bg-surface-container-low border border-surface-border flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-on-surface truncate">{d.title}</div>
                    <div className="text-[11px] text-secondary">
                      {d.cards?.length ?? d.total_cards ?? 0} kartu · {d.regulation_ref || 'Umum'}
                      {d.is_public ? ' · Publik' : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteDeck(d.id)}
                    className="p-1 text-status-danger cursor-pointer shrink-0"
                    title="Hapus deck"
                  >
                    <span className="material-symbols-outlined text-[16px]">delete</span>
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleCreateDeckSubmit} className="space-y-2.5 pt-2 border-t border-surface-border text-xs">
            <span className="font-bold text-on-surface block">Terbitkan Deck Flashcard Publik Baru</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={deckTitle}
                onChange={(e) => setDeckTitle(e.target.value)}
                placeholder="Judul Deck *"
                required
                className="px-3 py-2 rounded-lg border border-surface-border bg-surface-container-lowest text-on-surface"
              />
              <input
                type="text"
                value={deckRef}
                onChange={(e) => setDeckRef(e.target.value)}
                placeholder="Referensi Materi / UU"
                className="px-3 py-2 rounded-lg border border-surface-border bg-surface-container-lowest text-on-surface"
              />
            </div>
            <input
              type="text"
              value={deckCategory}
              onChange={(e) => setDeckCategory(e.target.value)}
              placeholder="Kategori (mis: SKB_STATISTISI)"
              className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-container-lowest text-on-surface"
            />
            <input
              type="text"
              value={deckDesc}
              onChange={(e) => setDeckDesc(e.target.value)}
              placeholder="Deskripsi deck"
              className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-container-lowest text-on-surface"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <textarea
                rows={2}
                value={cardFront}
                onChange={(e) => setCardFront(e.target.value)}
                placeholder="Kartu Pertama (Pertanyaan) *"
                required
                className="px-3 py-2 rounded-lg border border-surface-border bg-surface-container-lowest text-on-surface"
              />
              <textarea
                rows={2}
                value={cardBack}
                onChange={(e) => setCardBack(e.target.value)}
                placeholder="Kartu Pertama (Jawaban) *"
                required
                className="px-3 py-2 rounded-lg border border-surface-border bg-surface-container-lowest text-on-surface"
              />
            </div>
            <button type="submit" className="btn-secondary py-2 px-4 text-xs w-full">
              Terbitkan Deck Publik
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
