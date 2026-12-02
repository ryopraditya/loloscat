import React, { useState, useRef, useEffect } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { AuthModal } from '../AuthModal';

interface HeaderProps {
  onToggleMobileMenu: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleMobileMenu }) => {
  const { user, signOut } = useAuth();
  const { userRole, mistakes, decks } = useApp();
  const { theme, resolvedTheme, toggleTheme } = useTheme();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const unresolvedMistakes = mistakes.filter((m) => !m.is_resolved).length;
  const dueFlashcards = decks.reduce(
    (acc, d) => acc + (d.cards?.filter((c) => new Date(c.next_review_at) <= new Date()).length || 0),
    0
  );

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setShowMoreMenu(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    setShowMoreMenu(false);
    setShowUserMenu(false);
  }, [location.pathname]);

  const navPillClass = (isActive: boolean) =>
    `inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13.5px] font-medium transition-all ${
      isActive
        ? 'bg-surface-container text-accent-strong font-semibold'
        : 'text-secondary hover:text-on-surface hover:bg-surface-container/60'
    }`;

  const extraRoutes = [
    {
      to: '/mistake-bank',
      icon: 'assignment_late',
      label: 'Mistake Bank',
      desc: 'Review soal yang masih keliru',
      badge: unresolvedMistakes > 0 ? `${unresolvedMistakes}` : undefined,
      badgeTone: 'bg-twk-soft text-twk',
    },
    {
      to: '/flashcards',
      icon: 'style',
      label: 'Flashcards SKB',
      desc: 'Hafalan regulasi & materi',
      badge: dueFlashcards > 0 ? `${dueFlashcards} due` : undefined,
      badgeTone: 'bg-sun-soft text-[#5A3A00]',
    },
    {
      to: '/ai-tutor',
      icon: 'auto_awesome',
      label: 'AI Bedah Soal',
      desc: 'Pembahasan interaktif BYOK',
      badge: 'AI',
      badgeTone: 'bg-tiu-soft text-sky-brand-dark',
    },
    {
      to: '/duel',
      icon: 'sports_esports',
      label: 'Duel Arena 1v1',
      desc: 'Tanding cepat realtime',
    },
    {
      to: '/leaderboard',
      icon: 'leaderboard',
      label: 'Leaderboard CAT',
      desc: 'Peringkat skor nasional',
    },
    {
      to: '/stitcher',
      icon: 'photo_filter',
      label: 'Image Stitcher',
      desc: 'Gabungkan foto soal buku',
    },
    {
      to: '/settings',
      icon: 'settings',
      label: 'Koneksi & Tema',
      desc: 'Status Supabase & preferensi',
    },
    ...(userRole === 'ADMIN'
      ? [
          {
            to: '/admin',
            icon: 'admin_panel_settings',
            label: 'Admin Panel',
            desc: 'Pusat kendali & moderasi platform',
            badge: 'ADMIN',
            badgeTone: 'bg-primary text-on-primary',
          },
          {
            to: '/import',
            icon: 'upload_file',
            label: 'Import Soal',
            desc: 'Unggah JSON / CSV bank soal',
            badge: 'ADMIN',
            badgeTone: 'bg-primary text-on-primary',
          },
        ]
      : []),
  ];

  const isExtraActive = extraRoutes.some((r) => location.pathname.startsWith(r.to));

  return (
    <>
      <header className="sticky top-0 z-30 h-16 sm:h-[74px] w-full bg-surface/90 backdrop-blur-md border-b border-surface-border transition-colors duration-150">
        <div className="max-w-[1160px] mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-3">
          {/* Left: Drawer Button + Brand */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleMobileMenu}
              className="p-2 rounded-xl border border-surface-border bg-surface-container-lowest text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
              aria-label="Buka menu navigasi"
              title="Menu Lengkap"
            >
              <span className="material-symbols-outlined text-[20px]">menu</span>
            </button>

            <Link to="/" className="flex items-center gap-2 sm:gap-2.5 group">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-[#5BB4FF] to-[#1F84E0] text-white flex items-center justify-center shadow-tactile-sm">
                <span className="material-symbols-outlined text-[20px] sm:text-[21px]">school</span>
              </div>
              <div className="leading-none">
                <span className="font-bold text-[17px] tracking-tight text-on-surface block">
                  Lolos<span className="text-sky-brand">CAT</span>
                </span>
                <span className="text-[10.5px] font-medium text-muted-text hidden sm:block">
                  Try Out CPNS 2026
                </span>
              </div>
            </Link>
          </div>

          {/* Center: Inline Nav Pills (Desktop) */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Navigasi Utama">
            <NavLink to="/" end className={({ isActive }) => navPillClass(isActive)}>
              Beranda
            </NavLink>

            <NavLink to="/simulasi-cat" className={({ isActive }) => navPillClass(isActive)}>
              <span>Try Out</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sun text-[#5A3A00] leading-none">
                CAT
              </span>
            </NavLink>

            <NavLink to="/latihan" className={({ isActive }) => navPillClass(isActive)}>
              Latihan
            </NavLink>

            <NavLink to="/bank-soal" className={({ isActive }) => navPillClass(isActive)}>
              Bank Soal
            </NavLink>

            <NavLink to="/riwayat-ujian" className={({ isActive }) => navPillClass(isActive)}>
              Riwayat
            </NavLink>

            {/* Dropdown Fitur Lain */}
            <div className="relative" ref={moreMenuRef}>
              <button
                type="button"
                onClick={() => setShowMoreMenu((prev) => !prev)}
                className={navPillClass(isExtraActive || showMoreMenu) + ' cursor-pointer'}
              >
                <span>Fitur Lain</span>
                <span className="material-symbols-outlined text-[17px]">
                  {showMoreMenu ? 'expand_less' : 'expand_more'}
                </span>
              </button>

              {showMoreMenu && (
                <div className="absolute left-0 mt-2 w-72 bg-surface-container-lowest border border-surface-border rounded-2xl shadow-ticket p-2 z-50">
                  {extraRoutes.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) =>
                        `flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl transition-colors ${
                          isActive
                            ? 'bg-surface-container text-accent-strong'
                            : 'hover:bg-surface-container-low text-on-surface'
                        }`
                      }
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-lg bg-surface-container text-sky-brand flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold truncate">{item.label}</p>
                          <p className="text-[11px] text-secondary truncate">{item.desc}</p>
                        </div>
                      </div>
                      {item.badge && (
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${item.badgeTone}`}>
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          </nav>

          {/* Right: Theme Toggle, Auth, CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-surface-border bg-surface-container-lowest text-secondary hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
              title={`Tema: ${theme === 'system' ? 'Sistem (' + resolvedTheme + ')' : theme === 'dark' ? 'Mode Malam' : 'Mode Terang'}`}
              aria-label="Ganti Tema"
            >
              <span className="material-symbols-outlined text-[19px]">
                {resolvedTheme === 'dark' ? 'light_mode' : 'dark_mode'}
              </span>
            </button>

            <div className="relative" ref={userMenuRef}>
              {user ? (
                <button
                  type="button"
                  onClick={() => setShowUserMenu((prev) => !prev)}
                  className="flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 rounded-xl border border-surface-border bg-surface-container-lowest hover:bg-surface-container transition-colors cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#5BB4FF] to-[#1F84E0] text-white flex items-center justify-center font-bold text-xs">
                    {user.name ? user.name[0].toUpperCase() : 'U'}
                  </div>
                  <span className="hidden sm:inline text-xs font-semibold text-on-surface max-w-[90px] truncate">
                    {user.name?.split(' ')[0] || 'Peserta'}
                  </span>
                  <span className="material-symbols-outlined text-[16px] text-secondary">
                    expand_more
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="btn-secondary py-2 px-3.5 text-[13px]"
                >
                  Masuk
                </button>
              )}

              {showUserMenu && user && (
                <div className="absolute right-0 mt-2 w-64 bg-surface-container-lowest border border-surface-border rounded-2xl shadow-ticket py-2 z-50">
                  <div className="px-4 py-2.5 border-b border-surface-border space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-sm text-on-surface truncate">{user.name || 'Pengguna'}</p>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                          userRole === 'ADMIN'
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface-container text-accent-strong'
                        }`}
                      >
                        {userRole}
                      </span>
                    </div>
                    <p className="text-xs text-secondary truncate">{user.email}</p>
                  </div>

                  {userRole === 'ADMIN' && (
                    <button
                      type="button"
                      onClick={() => navigate('/admin')}
                      className="w-full text-left px-4 py-2.5 text-sm font-semibold text-sky-brand hover:bg-surface-container flex items-center gap-2.5 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px]">admin_panel_settings</span>
                      <span>Admin Command Center</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => navigate('/settings')}
                    className="w-full text-left px-4 py-2.5 text-sm text-on-surface hover:bg-surface-container flex items-center gap-2.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px] text-sky-brand">settings</span>
                    <span>Koneksi Database &amp; AI</span>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      await signOut();
                      navigate('/login', { replace: true });
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-on-surface hover:bg-surface-container flex items-center gap-2.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px] text-sky-brand">sync_alt</span>
                    <span>Ganti Akun</span>
                  </button>

                  <div className="border-t border-surface-border my-1" />

                  <button
                    type="button"
                    onClick={() => signOut()}
                    className="w-full text-left px-4 py-2.5 text-sm text-status-danger hover:bg-twk-soft flex items-center gap-2.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">logout</span>
                    <span>Keluar Akun</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate('/simulasi-cat')}
              className="btn-primary py-2 px-4 text-[13px] hidden sm:inline-flex"
            >
              <span>Mulai Try Out</span>
            </button>
          </div>
        </div>
      </header>

      {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}
    </>
  );
};
