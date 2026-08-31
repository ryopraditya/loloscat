import React, { useState } from 'react';
import { UserProfile } from '../types';
import {
  getSavedGoogleAccounts,
  removeSavedGoogleAccount,
  ADMIN_EMAIL
} from '../lib/insforge';

interface GoogleAccountChooserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectAccount: (payload: { email: string; name?: string; target_score?: number }) => Promise<void>;
  loading?: boolean;
}

export const GoogleAccountChooserModal: React.FC<GoogleAccountChooserModalProps> = ({
  isOpen,
  onClose,
  onSelectAccount,
  loading: parentLoading = false,
}) => {
  const [accounts, setAccounts] = useState<UserProfile[]>(getSavedGoogleAccounts());
  const [selectedEmail, setSelectedEmail] = useState<string | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newTargetScore, setNewTargetScore] = useState(550);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleChoose = async (acc: UserProfile) => {
    setSelectedEmail(acc.email);
    setErrorMsg(null);
    try {
      await onSelectAccount({
        email: acc.email,
        name: acc.name,
        target_score: acc.target_score || 550,
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal masuk dengan akun Google ini');
      setSelectedEmail(null);
    }
  };

  const handleAddNewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim()) return;

    setSelectedEmail(newEmail.trim());
    setErrorMsg(null);

    try {
      await onSelectAccount({
        email: newEmail.trim(),
        name: newName.trim() || undefined,
        target_score: Number(newTargetScore) || 550,
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal mendaftarkan akun Google baru');
      setSelectedEmail(null);
    }
  };

  const getAvatarBg = (email: string) => {
    if (email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
      return 'bg-gradient-to-tr from-indigo-600 to-blue-500 text-white shadow-md shadow-indigo-500/20';
    }
    const colors = [
      'bg-teal-600 text-white',
      'bg-blue-600 text-white',
      'bg-emerald-600 text-white',
      'bg-amber-600 text-white',
      'bg-purple-600 text-white',
    ];
    let hash = 0;
    for (let i = 0; i < email.length; i++) {
      hash = email.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div 
        className="bg-surface-container-lowest text-on-surface border border-surface-border rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150 relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Google Header */}
        <div className="flex items-start justify-between border-b border-surface-border pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center shadow-xs">
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z" />
                <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.93 6.72-4.93z" />
              </svg>
            </div>
            <div>
              <h3 className="font-display-lg text-base sm:text-lg font-bold text-on-surface leading-tight">
                Pilih Akun Google
              </h3>
              <p className="text-xs text-secondary mt-0.5">
                untuk melanjutkan ke <b>LolosCAT CPNS</b>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={Boolean(selectedEmail) || parentLoading}
            className="p-1 rounded-lg text-secondary hover:text-on-surface hover:bg-surface-container transition-colors disabled:opacity-40"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/40 text-status-danger rounded-lg text-xs flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] shrink-0">error</span>
            <span>{errorMsg}</span>
          </div>
        )}

        {/* ACCOUNT LIST (1-CLICK DIRECT SELECTION) */}
        {!isAddingNew ? (
          <div className="space-y-2">
            <div className="text-[11px] font-label-caps uppercase text-secondary font-bold tracking-wider px-1">
              Akun Tersedia di Perangkat
            </div>

            <div className="divide-y divide-surface-border border border-surface-border rounded-xl overflow-hidden bg-surface-container-low/40 max-h-64 overflow-y-auto">
              {accounts.map((acc) => {
                const isAdmin = acc.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
                const isSelected = selectedEmail === acc.email;

                return (
                  <button
                    key={acc.email}
                    type="button"
                    disabled={Boolean(selectedEmail) || parentLoading}
                    onClick={() => handleChoose(acc)}
                    className={`w-full p-3.5 flex items-center justify-between text-left transition-all hover:bg-surface-container group relative disabled:opacity-60 ${
                      isSelected ? 'bg-primary/10 ring-1 ring-inset ring-primary' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 pr-2">
                      {/* Avatar */}
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 font-display-lg ${getAvatarBg(acc.email)}`}>
                        {acc.name ? acc.name.charAt(0).toUpperCase() : acc.email.charAt(0).toUpperCase()}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-xs sm:text-sm font-bold text-on-surface truncate group-hover:text-primary transition-colors">
                            {acc.name || acc.email.split('@')[0]}
                          </p>
                          {isAdmin ? (
                            <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 flex items-center gap-1 shrink-0">
                              <span className="material-symbols-outlined text-[12px]">admin_panel_settings</span>
                              <span>Admin</span>
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1 shrink-0">
                              <span className="material-symbols-outlined text-[12px]">school</span>
                              <span>Peserta</span>
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-secondary truncate font-data-mono mt-0.5">
                          {acc.email}
                        </p>
                      </div>
                    </div>

                    {/* Right side: Loading or chevron */}
                    <div className="shrink-0 flex items-center gap-1">
                      {isSelected ? (
                        <div className="flex items-center gap-1.5 text-primary text-xs font-bold font-data-mono">
                          <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>
                          <span className="hidden sm:inline">Masuk...</span>
                        </div>
                      ) : (
                        <span className="material-symbols-outlined text-[18px] text-secondary group-hover:text-on-surface group-hover:translate-x-0.5 transition-all">
                          chevron_right
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Option to Add New Google Account */}
            <button
              type="button"
              onClick={() => {
                setIsAddingNew(true);
                setErrorMsg(null);
              }}
              disabled={Boolean(selectedEmail) || parentLoading}
              className="w-full py-2.5 px-3.5 mt-1 border border-dashed border-surface-border rounded-xl text-xs font-bold text-secondary hover:text-primary hover:border-primary/50 hover:bg-primary/5 transition-all flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">person_add</span>
              <span>Gunakan akun Google lain</span>
            </button>
          </div>
        ) : (
          /* ADD NEW GOOGLE ACCOUNT FORM */
          <form onSubmit={handleAddNewSubmit} className="space-y-3.5 text-xs">
            <div className="p-3 bg-surface-container-low rounded-xl border border-surface-border space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-on-surface">
                <span className="material-symbols-outlined text-[16px] text-primary">add_circle</span>
                <span>Tambah Akun Google Baru</span>
              </div>
              <p className="text-[11px] text-secondary leading-relaxed">
                Akun ini akan langsung didaftarkan sebagai Peserta dan disimpan untuk 1-click login berikutnya.
              </p>
            </div>

            <div>
              <label className="block font-bold text-on-surface mb-1">
                Alamat Email Gmail
              </label>
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="nama.anda@gmail.com"
                className="w-full px-3 py-2 border border-surface-border bg-surface-bright rounded-lg text-on-surface focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                required
                autoFocus
              />
            </div>

            <div>
              <label className="block font-bold text-on-surface mb-1">
                Nama Lengkap (Opsional)
              </label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nama Anda"
                className="w-full px-3 py-2 border border-surface-border bg-surface-bright rounded-lg text-on-surface focus:border-primary focus:ring-1 focus:ring-primary outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-on-surface mb-1">
                Target Skor CPNS (Maks 550)
              </label>
              <input
                type="number"
                value={newTargetScore}
                onChange={(e) => setNewTargetScore(Number(e.target.value))}
                min={100}
                max={550}
                className="w-full px-3 py-2 border border-surface-border bg-surface-bright rounded-lg text-on-surface focus:border-primary focus:ring-1 focus:ring-primary outline-none font-data-mono"
              />
            </div>

            <div className="flex gap-2 pt-2 border-t border-surface-border">
              <button
                type="button"
                onClick={() => {
                  setIsAddingNew(false);
                  setErrorMsg(null);
                }}
                className="flex-1 py-2 border border-surface-border bg-surface-container-low rounded-lg font-bold text-secondary hover:text-on-surface"
              >
                Kembali ke Daftar
              </button>
              <button
                type="submit"
                disabled={Boolean(selectedEmail) || parentLoading}
                className="flex-1 py-2 bg-primary text-on-primary font-bold rounded-lg hover:bg-surface-tint flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
              >
                {selectedEmail ? (
                  <>
                    <span className="material-symbols-outlined animate-spin text-[16px]">progress_activity</span>
                    <span>Menghubungkan...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk</span>
                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Footer info */}
        <div className="pt-2 text-center text-[11px] text-secondary flex items-center justify-center gap-1.5 border-t border-surface-border">
          <span className="material-symbols-outlined text-[14px] text-accent">lock</span>
          <span>Akses aman terenkripsi · Terhubung ke InsForge BaaS</span>
        </div>
      </div>
    </div>
  );
};