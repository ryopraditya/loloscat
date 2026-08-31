import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { AuthModal } from '../AuthModal';
import { useNavigate } from 'react-router-dom';

interface HeaderProps {
  onToggleMobileMenu: () => void;
  title?: string;
  badge?: string;
}

export const Header: React.FC<HeaderProps> = ({ onToggleMobileMenu, title, badge }) => {
  const { user, signOut } = useAuth();
  const { activePackage, userRole } = useApp();
  const { theme, resolvedTheme, toggleTheme } = useTheme();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const navigate = useNavigate();

  return (
    <>
      <header className="flex justify-between items-center h-16 px-container-padding border-b border-surface-border bg-surface shrink-0 z-20 transition-colors duration-150">
        {/* Left Side: Mobile toggle + Page Title / Target */}
        <div className="flex items-center gap-4">
          <button
            onClick={onToggleMobileMenu}
            className="lg:hidden text-on-surface p-1 hover:bg-surface-container rounded"
          >
            <span className="material-symbols-outlined">menu</span>
          </button>
          
          <div>
            {title ? (
              <h2 className="font-headline-sm text-[16px] md:text-[18px] font-bold text-on-surface flex items-center gap-2">
                {title}
                {badge && (
                  <span className="text-[11px] px-2 py-0.5 font-normal bg-surface-container-high text-on-surface rounded border border-surface-border font-label-caps uppercase">
                    {badge}
                  </span>
                )}
              </h2>
            ) : (
              <div className="hidden sm:flex items-center gap-3">
                <span className="font-label-caps text-[10px] text-muted-text uppercase tracking-wider font-bold">
                  TARGET SKD
                </span>
                <span className="font-data-mono font-bold text-[14px] text-accent bg-surface-container px-2.5 py-0.5 border border-surface-border rounded-md">
                  472 / 550
                </span>
                <span className="text-muted-text text-xs hidden md:inline">· Formasi Arsiparis Ahli Pertama</span>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Active Package info, Role badge, Night Mode toggle, AI button, and Profile */}
        <div className="flex items-center gap-2">
          {/* Account Role Badge */}
          <div
            className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold border ${
              userRole === 'ADMIN'
                ? 'bg-accent/15 text-accent border-accent/30 shadow-sm'
                : 'bg-surface-container text-muted-text border-surface-border'
            }`}
            title={userRole === 'ADMIN' ? 'Akun Administrator (Hak Penuh)' : 'Akun Peserta (Simulasi & Latihan)'}
          >
            <span className="material-symbols-outlined text-[15px]">
              {userRole === 'ADMIN' ? 'admin_panel_settings' : 'school'}
            </span>
            <span>{userRole === 'ADMIN' ? 'Admin' : 'Peserta'}</span>
          </div>

          {activePackage && (
            <span className="hidden xl:inline-block font-body-sm text-[13px] text-on-surface font-semibold bg-surface-container-low px-3 py-1 border border-surface-border rounded truncate max-w-xs">
              {activePackage.title}
            </span>
          )}

          {/* Night Mode / Theme Toggle Button */}
          <button
            onClick={toggleTheme}
            className="p-2 text-secondary hover:text-on-surface hover:bg-surface-container rounded-DEFAULT transition-all flex items-center justify-center"
            title={`Tema: ${theme === 'system' ? 'Sistem (' + resolvedTheme + ')' : theme === 'dark' ? 'Mode Malam Aktif' : 'Mode Terang Aktif'} (Klik untuk berganti tema)`}
            aria-label="Ganti Tema"
          >
            {resolvedTheme === 'dark' ? (
              <span className="material-symbols-outlined text-[20px] text-amber-400">
                dark_mode
              </span>
            ) : (
              <span className="material-symbols-outlined text-[20px] text-slate-700">
                light_mode
              </span>
            )}
          </button>

          <button
            onClick={() => navigate('/ai-tutor')}
            className="p-2 text-secondary hover:text-on-surface hover:bg-surface-container rounded transition-colors"
            title="Buka AI Tutor"
          >
            <span className="material-symbols-outlined text-[20px]">psychology</span>
          </button>

          <button
            onClick={() => navigate('/settings')}
            className="p-2 text-secondary hover:text-on-surface hover:bg-surface-container rounded transition-colors"
            title="Pengaturan & Insforge"
          >
            <span className="material-symbols-outlined text-[20px]">settings</span>
          </button>

          {/* User Profile / Login Button */}
          <div className="relative">
            {user ? (
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2 p-1 rounded hover:bg-surface-container transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-xs border border-surface-border">
                  {user.name ? user.name[0].toUpperCase() : 'U'}
                </div>
                <span className="material-symbols-outlined text-[18px] text-secondary">
                  expand_more
                </span>
              </button>
            ) : (
              <button
                onClick={() => navigate('/login')}
                className="px-3 py-1.5 text-xs font-bold bg-primary text-on-primary rounded hover:bg-surface-tint transition-colors flex items-center gap-1.5 shadow-sm"
              >
                <span className="material-symbols-outlined text-[16px]">login</span>
                <span>Masuk / Login</span>
              </button>
            )}

            {/* Dropdown Menu */}
            {showUserMenu && user && (
              <div
                className="absolute right-0 mt-2 w-64 bg-surface-container-lowest border border-surface-border rounded-DEFAULT shadow-lg py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
                onClick={() => setShowUserMenu(false)}
              >
                <div className="px-4 py-2 border-b border-surface-border space-y-1">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-sm text-on-surface truncate">{user.name || 'Pengguna'}</p>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded font-label-caps uppercase ${
                      userRole === 'ADMIN' ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-secondary'
                    }`}>
                      {userRole}
                    </span>
                  </div>
                  <p className="text-xs text-secondary truncate">{user.email}</p>
                </div>

                <button
                  onClick={() => navigate('/settings')}
                  className="w-full text-left px-4 py-2 text-sm text-on-surface hover:bg-surface-container flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">settings</span>
                  <span>Koneksi Database & AI</span>
                </button>

                <button
                  onClick={async () => {
                    await signOut();
                    navigate('/', { replace: true });
                  }}
                  className="w-full text-left px-4 py-2 text-sm text-on-surface hover:bg-surface-container flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">sync_alt</span>
                  <span>Ganti Akun / Login Lain</span>
                </button>

                <div className="border-t border-surface-border my-1"></div>

                <button
                  onClick={() => signOut()}
                  className="w-full text-left px-4 py-2 text-sm text-error hover:bg-error-container/30 flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">logout</span>
                  <span>Keluar Akun</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Auth Modal */}
      {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}
    </>
  );
};
