import React from 'react';
import { NavLink } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen = false, onClose }) => {
  const { mistakes, decks, userRole } = useApp();
  const { backendConfig } = useAuth();

  const unresolvedMistakes = mistakes.filter((m) => !m.is_resolved).length;
  const dueFlashcards = decks.reduce(
    (acc, d) => acc + (d.cards?.filter((c) => new Date(c.next_review_at) <= new Date()).length || 0),
    0
  );

  const getNavLinkClass = (isActive: boolean) =>
    `group relative flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all duration-150 ${
      isActive
        ? 'bg-surface-container text-accent-strong font-semibold shadow-subtle'
        : 'text-secondary hover:bg-surface-container-low hover:text-on-surface'
    }`;

  const getIconClass = (isActive: boolean) =>
    `material-symbols-outlined text-[20px] transition-colors ${
      isActive ? 'text-sky-brand' : 'text-muted-text group-hover:text-on-surface'
    }`;

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-[#12304D]/40 backdrop-blur-xs z-40"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed left-0 top-0 h-screen w-sidebar-width border-r border-surface-border bg-surface-container-lowest flex flex-col py-5 z-50 shadow-ticket transition-transform duration-200 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="px-5 mb-5 flex items-center justify-between border-b border-surface-border pb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#5BB4FF] to-[#1F84E0] text-white flex items-center justify-center font-bold shadow-tactile-sm">
              <span className="material-symbols-outlined text-[20px]">school</span>
            </div>
            <div>
              <h1 className="text-[17px] leading-tight font-bold text-on-surface tracking-tight">
                Lolos<span className="text-sky-brand">CAT</span>
              </h1>
              <p className="text-[11px] text-muted-text">
                Workspace CPNS 2026
              </p>
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="text-muted-text hover:text-on-surface hover:bg-surface-container p-1.5 rounded-lg cursor-pointer"
              aria-label="Tutup menu"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          )}
        </div>

        {/* Navigation Sections */}
        <nav className="flex-1 overflow-y-auto px-3 space-y-5">
          {/* Group 1 */}
          <div>
            <div className="px-3 mb-2 text-[10px] font-bold text-muted-text uppercase tracking-widest">
              BELAJAR &amp; PERSIAPAN
            </div>
            <div className="space-y-1">
              <NavLink to="/" end className={({ isActive }) => getNavLinkClass(isActive)} onClick={onClose}>
                {({ isActive }) => (
                  <div className="flex items-center gap-3">
                    <span className={getIconClass(isActive)}>dashboard</span>
                    <span>Beranda Try Out</span>
                  </div>
                )}
              </NavLink>

              <NavLink to="/latihan" className={({ isActive }) => getNavLinkClass(isActive)} onClick={onClose}>
                {({ isActive }) => (
                  <>
                    <div className="flex items-center gap-3">
                      <span className={getIconClass(isActive)}>menu_book</span>
                      <span>Modul Latihan</span>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-tiu-soft text-sky-brand-dark">
                      Silabus
                    </span>
                  </>
                )}
              </NavLink>

              <NavLink to="/mistake-bank" className={({ isActive }) => getNavLinkClass(isActive)} onClick={onClose}>
                {({ isActive }) => (
                  <>
                    <div className="flex items-center gap-3">
                      <span className={getIconClass(isActive)}>assignment_late</span>
                      <span>Mistake Bank</span>
                    </div>
                    {unresolvedMistakes > 0 && (
                      <span className="px-2 py-0.5 text-[10px] font-bold bg-twk-soft text-twk rounded-full tabular-nums">
                        {unresolvedMistakes}
                      </span>
                    )}
                  </>
                )}
              </NavLink>

              <NavLink to="/flashcards" className={({ isActive }) => getNavLinkClass(isActive)} onClick={onClose}>
                {({ isActive }) => (
                  <>
                    <div className="flex items-center gap-3">
                      <span className={getIconClass(isActive)}>style</span>
                      <span>Flashcards SKB</span>
                    </div>
                    {dueFlashcards > 0 && (
                      <span className="px-2 py-0.5 text-[10px] font-bold bg-sun-soft text-[#5A3A00] rounded-full tabular-nums">
                        {dueFlashcards} due
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            </div>
          </div>

          {/* Group 2 */}
          <div>
            <div className="px-3 mb-2 text-[10px] font-bold text-muted-text uppercase tracking-widest">
              SIMULASI &amp; EVALUASI
            </div>
            <div className="space-y-1">
              <NavLink to="/simulasi-cat" className={({ isActive }) => getNavLinkClass(isActive)} onClick={onClose}>
                {({ isActive }) => (
                  <>
                    <div className="flex items-center gap-3">
                      <span className={getIconClass(isActive)}>timer</span>
                      <span>Simulasi CAT BKN</span>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sun text-[#5A3A00]">
                      CAT
                    </span>
                  </>
                )}
              </NavLink>

              <NavLink to="/riwayat-ujian" className={({ isActive }) => getNavLinkClass(isActive)} onClick={onClose}>
                {({ isActive }) => (
                  <div className="flex items-center gap-3">
                    <span className={getIconClass(isActive)}>history</span>
                    <span>Riwayat &amp; Evaluasi</span>
                  </div>
                )}
              </NavLink>

              <NavLink to="/leaderboard" className={({ isActive }) => getNavLinkClass(isActive)} onClick={onClose}>
                {({ isActive }) => (
                  <div className="flex items-center gap-3">
                    <span className={getIconClass(isActive)}>leaderboard</span>
                    <span>Leaderboard CAT</span>
                  </div>
                )}
              </NavLink>
            </div>
          </div>

          {/* Group 3 */}
          <div>
            <div className="px-3 mb-2 text-[10px] font-bold text-muted-text uppercase tracking-widest">
              FITUR EKSTRA &amp; AI
            </div>
            <div className="space-y-1">
              <NavLink to="/ai-tutor" className={({ isActive }) => getNavLinkClass(isActive)} onClick={onClose}>
                {({ isActive }) => (
                  <>
                    <div className="flex items-center gap-3">
                      <span className={getIconClass(isActive)}>auto_awesome</span>
                      <span>AI Bedah Soal</span>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-tiu-soft text-sky-brand-dark">
                      BYOK
                    </span>
                  </>
                )}
              </NavLink>

              <NavLink to="/duel" className={({ isActive }) => getNavLinkClass(isActive)} onClick={onClose}>
                {({ isActive }) => (
                  <div className="flex items-center gap-3">
                    <span className={getIconClass(isActive)}>sports_esports</span>
                    <span>Duel Arena 1v1</span>
                  </div>
                )}
              </NavLink>

              <NavLink to="/bank-soal" className={({ isActive }) => getNavLinkClass(isActive)} onClick={onClose}>
                {({ isActive }) => (
                  <div className="flex items-center gap-3">
                    <span className={getIconClass(isActive)}>folder_open</span>
                    <span>Bank Soal &amp; Paket</span>
                  </div>
                )}
              </NavLink>
            </div>
          </div>

          {/* Group 4 */}
          <div>
            <div className="px-3 mb-2 text-[10px] font-bold text-muted-text uppercase tracking-widest">
              PENGATURAN &amp; ALAT
            </div>
            <div className="space-y-1">
              <NavLink to="/settings" className={({ isActive }) => getNavLinkClass(isActive)} onClick={onClose}>
                {({ isActive }) => (
                  <div className="flex items-center gap-3">
                    <span className={getIconClass(isActive)}>settings</span>
                    <span>Koneksi &amp; Tema</span>
                  </div>
                )}
              </NavLink>

              <NavLink to="/stitcher" className={({ isActive }) => getNavLinkClass(isActive)} onClick={onClose}>
                {({ isActive }) => (
                  <div className="flex items-center gap-3">
                    <span className={getIconClass(isActive)}>photo_filter</span>
                    <span>Image Stitcher</span>
                  </div>
                )}
              </NavLink>

              {userRole === 'ADMIN' && (
                <>
                  <NavLink to="/admin" className={({ isActive }) => getNavLinkClass(isActive)} onClick={onClose}>
                    {({ isActive }) => (
                      <>
                        <div className="flex items-center gap-3">
                          <span className={getIconClass(isActive)}>admin_panel_settings</span>
                          <span>Admin Panel</span>
                        </div>
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-primary text-on-primary">
                          ADMIN
                        </span>
                      </>
                    )}
                  </NavLink>
                  <NavLink to="/import" className={({ isActive }) => getNavLinkClass(isActive)} onClick={onClose}>
                    {({ isActive }) => (
                      <>
                        <div className="flex items-center gap-3">
                          <span className={getIconClass(isActive)}>upload_file</span>
                          <span>Import Soal</span>
                        </div>
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-primary text-on-primary">
                          ADMIN
                        </span>
                      </>
                    )}
                  </NavLink>
                </>
              )}
            </div>
          </div>
        </nav>

        {/* Footer / Cloud Status */}
        <div className="px-3 pt-3 border-t border-surface-border mt-auto">
          <div className="p-3 bg-surface-container-low border border-surface-border rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-2.5 h-2.5 rounded-full ${
                  backendConfig.isConnected ? 'bg-tkp' : 'bg-sun'
                }`}
              />
              <div className="text-[11px] leading-tight">
                <span className="font-semibold block text-on-surface">
                  {backendConfig.isConnected ? 'Supabase Cloud' : 'Penyimpanan Lokal'}
                </span>
                <span className="text-muted-text text-[10px]">
                  {backendConfig.isConnected ? 'Sinkronisasi Aktif' : 'Bank Soal Offline Siap'}
                </span>
              </div>
            </div>
            <NavLink to="/settings" onClick={onClose} className="text-muted-text hover:text-sky-brand p-1" title="Pengaturan Koneksi">
              <span className="material-symbols-outlined text-[16px]">tune</span>
            </NavLink>
          </div>
        </div>
      </aside>
    </>
  );
};
