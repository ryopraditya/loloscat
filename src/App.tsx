import React, { useState, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider } from './context/AppContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';

import { Dashboard } from './pages/Dashboard';

// Lazy-loaded routes for code-splitting
const Login = lazy(() => import('./pages/Login').then(m => ({ default: m.Login })));
const SimulasiCAT = lazy(() => import('./pages/SimulasiCAT').then(m => ({ default: m.SimulasiCAT })));
const MistakeBank = lazy(() => import('./pages/MistakeBank').then(m => ({ default: m.MistakeBank })));
const Flashcards = lazy(() => import('./pages/Flashcards').then(m => ({ default: m.Flashcards })));
const FlashcardStudy = lazy(() => import('./pages/FlashcardStudy').then(m => ({ default: m.FlashcardStudy })));
const ImportQuestions = lazy(() => import('./pages/ImportQuestions').then(m => ({ default: m.ImportQuestions })));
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
      <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
      <p className="text-xs text-secondary font-data-mono">Memuat Modul...</p>
    </div>
  </div>
);

const MainApp: React.FC = () => {
  const { isLoading } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-secondary font-data-mono">Memuat Workspace LolosCAT...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-surface font-sans text-on-surface">
      {/* Persistent Sidebar */}
      <Sidebar
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Viewport */}
      <div className="flex-1 lg:ml-sidebar-width flex flex-col min-h-screen">
        <Header onToggleMobileMenu={() => setMobileMenuOpen(true)} />

        <main className="flex-1 bg-surface">
          <Suspense fallback={<RouteLoadingFallback />}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/duel" element={<DuelArena />} />
              <Route path="/latihan" element={<Latihan />} />
              <Route path="/simulasi-cat" element={<SimulasiCAT />} />
              <Route path="/leaderboard" element={<Leaderboard />} />
              <Route path="/mistake-bank" element={<MistakeBank />} />
              <Route path="/flashcards" element={<Flashcards />} />
              <Route path="/flashcards/study/:deckId" element={<FlashcardStudy />} />
              <Route path="/bank-soal" element={<BankSoal />} />
              <Route path="/stitcher" element={<ImageStitcher />} />
              <Route path="/import" element={<ImportQuestions />} />
              <Route path="/ai-tutor" element={<AITutor />} />
              <Route path="/riwayat-ujian" element={<RiwayatUjian />} />
              <Route path="/login" element={<Login />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<Dashboard />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppProvider>
          <Router>
            <MainApp />
          </Router>
        </AppProvider>
      </AuthProvider>
    </ThemeProvider>
  );
};
