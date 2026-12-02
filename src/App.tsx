import React, { useState, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PlatformProvider, usePlatform } from './context/PlatformContext';
import { AppProvider } from './context/AppContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { AdminRoute } from './components/AdminRoute';

import { Dashboard } from './pages/Dashboard';

// Lazy-loaded routes for code-splitting
const Login = lazy(() => import('./pages/Login').then(m => ({ default: m.Login })));
const SimulasiCAT = lazy(() => import('./pages/SimulasiCAT').then(m => ({ default: m.SimulasiCAT })));
const MistakeBank = lazy(() => import('./pages/MistakeBank').then(m => ({ default: m.MistakeBank })));
const Flashcards = lazy(() => import('./pages/Flashcards').then(m => ({ default: m.Flashcards })));
const FlashcardStudy = lazy(() => import('./pages/FlashcardStudy').then(m => ({ default: m.FlashcardStudy })));
const ImportQuestions = lazy(() => import('./pages/ImportQuestions').then(m => ({ default: m.ImportQuestions })));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard').then(m => ({ default: m.AdminDashboard })));
const Leaderboard = lazy(() => import('./pages/Leaderboard').then(m => ({ default: m.Leaderboard })));
const DuelArena = lazy(() => import('./pages/DuelArena').then(m => ({ default: m.DuelArena })));
const AITutor = lazy(() => import('./pages/AITutor').then(m => ({ default: m.AITutor })));
const RiwayatUjian = lazy(() => import('./pages/RiwayatUjian').then(m => ({ default: m.RiwayatUjian })));
const BankSoal = lazy(() => import('./pages/BankSoal').then(m => ({ default: m.BankSoal })));
const Latihan = lazy(() => import('./pages/Latihan').then(m => ({ default: m.Latihan })));
const ImageStitcher = lazy(() => import('./pages/ImageStitcher').then(m => ({ default: m.ImageStitcher })));
const Settings = lazy(() => import('./pages/Settings').then(m => ({ default: m.Settings })));

const RouteLoadingFallback: React.FC = () => (
  <div className="flex items-center justify-center p-12 min-h-[50vh]">
    <div className="text-center space-y-3">
      <div className="w-9 h-9 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
      <p className="text-xs text-secondary font-medium">Memuat Modul...</p>
    </div>
  </div>
);

const FeatureDisabledCard: React.FC<{ featureName: string }> = ({ featureName }) => (
  <div className="max-w-lg mx-auto my-12 px-4">
    <div className="card-academic p-8 text-center space-y-3">
      <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 mx-auto flex items-center justify-center">
        <span className="material-symbols-outlined text-2xl">lock</span>
      </div>
      <h2 className="text-lg font-extrabold text-on-surface">{featureName} Dinonaktifkan Sementara</h2>
      <p className="text-xs text-secondary leading-relaxed">
        Administrator sedang menonaktifkan modul ini sementara waktu. Silakan gunakan modul Simulasi CAT, Latihan, atau Bank Soal.
      </p>
    </div>
  </div>
);

const MainApp: React.FC = () => {
  const { user, isAdmin, isLoading, signOut } = useAuth();
  const { appSettings } = usePlatform();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const hideFooter = location.pathname.startsWith('/simulasi-cat');

  if (isLoading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-secondary font-medium">Memuat Workspace LolosCAT...</p>
        </div>
      </div>
    );
  }

  if (user?.is_suspended && !isAdmin) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-4">
        <div className="card-academic max-w-md w-full p-7 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-twk-soft text-status-danger mx-auto flex items-center justify-center">
            <span className="material-symbols-outlined text-3xl">block</span>
          </div>
          <h1 className="text-xl font-extrabold text-on-surface">Akun Ditangguhkan</h1>
          <p className="text-xs text-secondary leading-relaxed">
            {user.suspended_reason || 'Akun Anda sedang ditangguhkan oleh Administrator platform.'}
          </p>
          <button
            type="button"
            onClick={() => signOut()}
            className="btn-primary py-2.5 px-5 text-xs mx-auto"
          >
            Keluar Akun
          </button>
        </div>
      </div>
    );
  }

  const showMaintenanceGate = appSettings.maintenance_mode && !isAdmin && !location.pathname.startsWith('/login');

  return (
    <div className="min-h-screen bg-surface font-sans text-on-surface flex flex-col">
      {/* Slide-over Navigation Drawer */}
      <Sidebar
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      {/* Sticky Frosted-Glass Top Navigation */}
      <Header onToggleMobileMenu={() => setMobileMenuOpen(true)} />

      {isAdmin && appSettings.maintenance_mode && (
        <div className="bg-amber-100 dark:bg-amber-950/60 border-b border-amber-300 dark:border-amber-800 px-4 py-2 text-center text-xs font-bold text-amber-900 dark:text-amber-200">
          Mode Maintenance Aktif — hanya akun Google Administrator yang melihat halaman penuh.
        </div>
      )}

      {/* Main Content Viewport */}
      <main className="flex-1 bg-surface">
        {showMaintenanceGate ? (
          <div className="max-w-lg mx-auto my-16 px-4">
            <div className="card-academic p-8 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-tiu-soft text-sky-brand mx-auto flex items-center justify-center">
                <span className="material-symbols-outlined text-3xl">engineering</span>
              </div>
              <h1 className="text-xl font-extrabold text-on-surface">Pemeliharaan Sistem</h1>
              <p className="text-xs sm:text-sm text-secondary leading-relaxed">
                {appSettings.maintenance_message}
              </p>
              <a href="/login" className="btn-secondary inline-flex py-2 px-4 text-xs">
                Login Administrator
              </a>
            </div>
          </div>
        ) : (
          <Suspense fallback={<RouteLoadingFallback />}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route
                path="/duel"
                element={
                  appSettings.feature_flags.duel_arena || isAdmin ? (
                    <DuelArena />
                  ) : (
                    <FeatureDisabledCard featureName="Duel Arena 1v1" />
                  )
                }
              />
              <Route path="/latihan" element={<Latihan />} />
              <Route path="/simulasi-cat" element={<SimulasiCAT />} />
              <Route
                path="/leaderboard"
                element={
                  appSettings.feature_flags.public_leaderboard || isAdmin ? (
                    <Leaderboard />
                  ) : (
                    <FeatureDisabledCard featureName="Leaderboard Publik" />
                  )
                }
              />
              <Route path="/mistake-bank" element={<MistakeBank />} />
              <Route path="/flashcards" element={<Flashcards />} />
              <Route path="/flashcards/study/:deckId" element={<FlashcardStudy />} />
              <Route path="/bank-soal" element={<BankSoal />} />
              <Route path="/stitcher" element={<ImageStitcher />} />
              <Route
                path="/import"
                element={
                  <AdminRoute>
                    <ImportQuestions />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <AdminDashboard />
                  </AdminRoute>
                }
              />
              <Route
                path="/ai-tutor"
                element={
                  appSettings.feature_flags.ai_tutor || isAdmin ? (
                    <AITutor />
                  ) : (
                    <FeatureDisabledCard featureName="AI Tutor" />
                  )
                }
              />
              <Route path="/riwayat-ujian" element={<RiwayatUjian />} />
              <Route path="/login" element={<Login />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<Dashboard />} />
            </Routes>
          </Suspense>
        )}
      </main>

      {!hideFooter && <Footer />}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <PlatformProvider>
          <AppProvider>
            <Router>
              <MainApp />
            </Router>
          </AppProvider>
        </PlatformProvider>
      </AuthProvider>
    </ThemeProvider>
  );
};
