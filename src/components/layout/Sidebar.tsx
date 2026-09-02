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
  const { insforgeConfig } = useAuth();

  const unresolvedMistakes = mistakes.filter((m) => !m.is_resolved).length;
  const dueFlashcards = decks.reduce((acc, d) => acc + (d.cards?.filter(c => new Date(c.next_review_at) <= new Date()).length || 0), 0);

  const getNavLinkClass = (isActive: boolean) =>
    `group relative flex items-center justify-between px-3.5 py-2.5 rounded-md text-xs sm:text-sm font-medium transition-all duration-150 ${
      isActive
        ? 'bg-surface-container text-on-surface font-semibold shadow-sm border-l-2 border-accent pl-3'
        : 'text-secondary hover:bg-surface-container/60 hover:text-on-surface pl-3.5'
    }`;

  const getIconClass = (isActive: boolean) =>
    `material-symbols-outlined text-[20px] transition-colors ${
      isActive ? 'text-accent' : 'text-muted-text group-hover:text-on-surface'
    }`;

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed left-0 top-0 h-screen w-sidebar-width border-r border-surface-border bg-surface-container-lowest flex flex-col py-5 z-50 transition-transform duration-200 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="px-5 mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-accent text-slate-950 flex items-center justify-center font-bold shadow-md shadow-accent/20">
              <span className="material-symbols-outlined text-[22px]">psychology</span>
            </div>
            <div>
              <h1 className="font-display-lg text-[18px] leading-tight font-bold text-on-surface tracking-tight">
                LolosCAT
              </h1>
              <p className="font-body-sm text-[11px] text-muted-text">
                Study Workspace · CPNS
              </p>
            </div>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="lg:hidden text-muted-text hover:text-on-surface p-1"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          )}
        </div>

        {/* Navigation Sections */}
        <nav className="flex-1 overflow-y-auto px-3 space-y-6">
          {/* Group 1: BELAJAR & PERSIAPAN */}
          <div>
            <div className="px-3 mb-2 text-[10px] font-bold text-muted-text uppercase tracking-widest font-label-caps">
              BELAJAR & PERSIAPAN
            </div>
            <div className="space-y-1">
              <NavLink to="/" end className={({ isActive }) => getNavLinkClass(isActive)} onClick={onClose}>
                {({ isActive }) => (
                  <div className="flex items-center gap-3">
                    <span className={getIconClass(isActive)}>dashboard</span>
                    <span>Dashboard</span>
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
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-accent/10 text-accent font-data-mono">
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
                      <span className="px-1.5 py-0.5 text-[10px] font-data-mono font-bold bg-state-mistake/15 text-state-mistake rounded">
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
                      <span className="px-1.5 py-0.5 text-[10px] font-data-mono font-bold bg-state-review/15 text-state-review rounded">
                        {dueFlashcards} due
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            </div>
          </div>

          {/* Group 2: SIMULASI & EVALUASI */}
          <div>
            <div className="px-3 mb-2 text-[10px] font-bold text-muted-text uppercase tracking-widest font-label-caps">
              SIMULASI & EVALUASI
            </div>
            <div className="space-y-1">
              <NavLink to="/simulasi-cat" className={({ isActive }) => getNavLinkClass(isActive)} onClick={onClose}>
                {({ isActive }) => (
                  <>
                    <div className="flex items-center gap-3">
                      <span className={getIconClass(isActive)}>timer</span>
                      <span>Simulasi CAT BKN</span>
                    </div>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-surface-container-high text-secondary font-data-mono">
                      110 Soal
                    </span>
                  </>
                )}
              </NavLink>

              <NavLink to="/riwayat-ujian" className={({ isActive }) => getNavLinkClass(isActive)} onClick={onClose}>
                {({ isActive }) => (
                  <div className="flex items-center gap-3">
                    <span className={getIconClass(isActive)}>history</span>
                    <span>Riwayat & Evaluasi</span>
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

          {/* Group 3: FITUR EKSTRA & AI */}
          <div>
            <div className="px-3 mb-2 text-[10px] font-bold text-muted-text uppercase tracking-widest font-label-caps">
              FITUR EKSTRA & AI
            </div>
            <div className="space-y-1">
              <NavLink to="/ai-tutor" className={({ isActive }) => getNavLinkClass(isActive)} onClick={onClose}>
                {({ isActive }) => (
                  <>
                    <div className="flex items-center gap-3">
                      <span className={getIconClass(isActive)}>auto_awesome</span>
                      <span>AI Bedah Soal</span>
                    </div>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-accent/10 text-accent font-data-mono">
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
                    <span>Bank Soal & Paket</span>
                  </div>
                )}
              </NavLink>
            </div>
          </div>

          {/* Group 4: PENGATURAN & ALAT */}
          <div>
            <div className="px-3 mb-2 text-[10px] font-bold text-muted-text uppercase tracking-widest font-label-caps">
              PENGATURAN & ALAT
            </div>
            <div className="space-y-1">
              <NavLink to="/settings" className={({ isActive }) => getNavLinkClass(isActive)} onClick={onClose}>
                {({ isActive }) => (
                  <div className="flex items-center gap-3">
                    <span className={getIconClass(isActive)}>settings</span>
                    <span>Koneksi & Tema</span>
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
                <NavLink to="/import" className={({ isActive }) => getNavLinkClass(isActive)} onClick={onClose}>
                  {({ isActive }) => (
                    <>
                      <div className="flex items-center gap-3">
                        <span className={getIconClass(isActive)}>upload_file</span>
                        <span>Import Soal</span>
                      </div>
                      <span className="text-[9px] font-bold px-1 py-0.2 rounded bg-primary text-on-primary font-data-mono">
                        ADMIN
                      </span>
                    </>
                  )}
                </NavLink>
              )}
            </div>
          </div>
        </nav>

        {/* Footer / Cloud Status */}
        <div className="px-3 pt-3 border-t border-surface-border mt-auto">
          <div className="p-2.5 bg-surface-container-low border border-surface-border rounded-md flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div
                className={`w-2 h-2 rounded-full ${
                  insforgeConfig.isConnected ? 'bg-state-mastered shadow-xs shadow-state-mastered/50' : 'bg-state-review'
                }`}
              />
              <div className="text-[11px] leading-tight">
                <span className="font-semibold block text-on-surface">
                  {insforgeConfig.isConnected ? 'Tersinkron Cloud' : 'Penyimpanan Lokal'}
                </span>
                <span className="text-muted-text text-[10px]">
                  {insforgeConfig.isConnected ? 'Data Aman Terenkripsi' : 'Mode Offline Aktif'}
                </span>
              </div>
            </div>
            <NavLink to="/settings" className="text-muted-text hover:text-accent p-1" title="Pengaturan Koneksi">
              <span className="material-symbols-outlined text-[16px]">tune</span>
            </NavLink>
          </div>
        </div>
      </aside>
    </>
  );
};
