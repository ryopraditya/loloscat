import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider } from './context/AppContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';

import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { SimulasiCAT } from './pages/SimulasiCAT';
import { MistakeBank } from './pages/MistakeBank';
import { Flashcards } from './pages/Flashcards';
import { FlashcardStudy } from './pages/FlashcardStudy';
import { ImportQuestions } from './pages/ImportQuestions';
import { Leaderboard } from './pages/Leaderboard';
import { DuelArena } from './pages/DuelArena';
import { AITutor } from './pages/AITutor';
import { RiwayatUjian } from './pages/RiwayatUjian';
import { BankSoal } from './pages/BankSoal';
import { Latihan } from './pages/Latihan';
import { ImageStitcher } from './pages/ImageStitcher';
import { Settings } from './pages/Settings';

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
