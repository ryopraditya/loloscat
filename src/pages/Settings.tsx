import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { getAIConfig, saveAIConfig, clearAIConfig, GEMINI_MODELS, GROQ_MODELS } from '../lib/ai';
import { generateBackupData, validateBackupPayload } from '../lib/backup';

export const Settings: React.FC = () => {
  const { insforgeConfig, updateConfig, user } = useAuth();
  const { 
    packages, 
    results, 
    mistakes, 
    decks, 
    refreshData, 
    userRole, 
    clearAllResultsAndLeaderboard, 
    clearDuelHistory 
  } = useApp();
  const { theme, resolvedTheme, setTheme } = useTheme();

  // Insforge config state
  const [baseUrl, setBaseUrl] = useState(insforgeConfig.baseUrl);
  const [anonKey, setAnonKey] = useState(insforgeConfig.anonKey);
  const [bucketName, setBucketName] = useState(insforgeConfig.bucketName);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // AI config state
  const currentAI = getAIConfig();
  const [aiProvider, setAiProvider] = useState<'gemini' | 'groq'>(currentAI.provider);
  const [geminiModel, setGeminiModel] = useState<string>(currentAI.geminiModel || 'gemini-3.7-flash');
  const [groqModel, setGroqModel] = useState<string>(currentAI.groqModel || 'qwen/qwen3.6-27b');
  const [geminiKey, setGeminiKey] = useState(currentAI.geminiApiKey);
  const [groqKey, setGroqKey] = useState(currentAI.groqApiKey);
  const [aiSaveSuccess, setAiSaveSuccess] = useState(false);

  const handleSaveInsforge = (e: React.FormEvent) => {
    e.preventDefault();
    updateConfig({
      baseUrl,
      anonKey,
      bucketName,
    });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const handleSaveAI = (e: React.FormEvent) => {
    e.preventDefault();
    saveAIConfig({
      provider: aiProvider,
      geminiModel: geminiModel,
      groqModel: groqModel,
      geminiApiKey: geminiKey,
      groqApiKey: groqKey,
    });
    setAiSaveSuccess(true);
    setTimeout(() => setAiSaveSuccess(false), 2500);
  };

  const [backupStatus, setBackupStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // FR-009: Export personal data to JSON
  const handleExportBackup = () => {
    const backupData = generateBackupData(user, packages, results, mistakes, decks);
    const blob = new Blob([JSON.stringify(backupData, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `loloscat_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupStatus({ type: 'success', message: 'File backup JSON berhasil diunduh!' });
    setTimeout(() => setBackupStatus(null), 3000);
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const rawJson = JSON.parse(evt.target?.result as string);
        const validation = validateBackupPayload(rawJson);

        if (!validation.isValid || !validation.payload) {
          setBackupStatus({ type: 'error', message: validation.error || 'Format file backup tidak valid.' });
          return;
        }

        const { payload, summary } = validation;
        if (payload.packages) localStorage.setItem('loloscat_packages', JSON.stringify(payload.packages));
        if (payload.exam_results) localStorage.setItem('loloscat_results', JSON.stringify(payload.exam_results));
        if (payload.mistake_bank) localStorage.setItem('loloscat_mistakes', JSON.stringify(payload.mistake_bank));
        if (payload.flashcard_decks) localStorage.setItem('loloscat_decks', JSON.stringify(payload.flashcard_decks));

        setBackupStatus({
          type: 'success',
          message: `Pulihkan berhasil: ${summary?.packagesCount || 0} paket, ${summary?.resultsCount || 0} riwayat, ${summary?.mistakesCount || 0} mistake, ${summary?.decksCount || 0} dek flashcard.`,
        });
        await refreshData();
      } catch (err: any) {
        setBackupStatus({ type: 'error', message: 'Gagal membaca file backup JSON: ' + err.message });
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="p-4 md:p-container-padding max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="border-b border-surface-border pb-4">
        <h2 className="font-display-lg text-2xl md:text-3xl font-bold text-on-surface">
          Pengaturan & Integrasi Cloud
        </h2>
        <p className="font-body-md text-secondary text-sm">
          Konfigurasi kenyamanan tema, koneksi backend Insforge, dan API Key AI Tutor
        </p>
      </div>

      {/* SECTION 0: TEMA TAMPILAN / NIGHT MODE */}
      <div className="card-academic p-6 bg-surface-container-lowest space-y-4">
        <div className="flex items-center justify-between border-b border-surface-border pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-surface-container text-primary flex items-center justify-center border border-surface-border">
              <span className="material-symbols-outlined text-[22px]">dark_mode</span>
            </div>
            <div>
              <h3 className="font-headline-md text-base font-bold text-on-surface">
                Tema Tampilan & Mode Malam
              </h3>
              <p className="text-xs text-secondary">
                Pilih kenyamanan visual untuk belajar dan simulasi CAT
              </p>
            </div>
          </div>

          <span className="text-xs font-bold text-secondary font-label-caps uppercase px-2.5 py-1 bg-surface-container border border-surface-border rounded">
            Aktif: {resolvedTheme === 'dark' ? 'Mode Malam 🌙' : 'Mode Terang ☀️'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Light Mode Option */}
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`p-3.5 rounded-md border text-left flex items-start gap-3 transition-colors cursor-pointer ${
              theme === 'light'
                ? 'border-primary bg-surface-container ring-1 ring-primary/40'
                : 'border-surface-border bg-surface-container-lowest hover:bg-surface-container-low'
            }`}
          >
            <span className="material-symbols-outlined text-xl text-amber-500 shrink-0 mt-0.5">
              light_mode
            </span>
            <div>
              <span className="font-bold text-xs text-on-surface block">Mode Terang</span>
              <span className="text-[11px] text-secondary">Tampilan bersih kontras tinggi</span>
            </div>
          </button>

          {/* Dark / Night Mode Option */}
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`p-3.5 rounded-md border text-left flex items-start gap-3 transition-colors cursor-pointer ${
              theme === 'dark'
                ? 'border-primary bg-surface-container ring-1 ring-primary/40'
                : 'border-surface-border bg-surface-container-lowest hover:bg-surface-container-low'
            }`}
          >
            <span className="material-symbols-outlined text-xl text-blue-400 shrink-0 mt-0.5">
              dark_mode
            </span>
            <div>
              <span className="font-bold text-xs text-on-surface block">Mode Malam</span>
              <span className="text-[11px] text-secondary">Ramah mata belajar larut malam</span>
            </div>
          </button>

          {/* System Option */}
          <button
            type="button"
            onClick={() => setTheme('system')}
            className={`p-3.5 rounded-md border text-left flex items-start gap-3 transition-colors cursor-pointer ${
              theme === 'system'
                ? 'border-primary bg-surface-container ring-1 ring-primary/40'
                : 'border-surface-border bg-surface-container-lowest hover:bg-surface-container-low'
            }`}
          >
            <span className="material-symbols-outlined text-xl text-slate-500 shrink-0 mt-0.5">
              desktop_windows
            </span>
            <div>
              <span className="font-bold text-xs text-on-surface block">Otomatis Sistem</span>
              <span className="text-[11px] text-secondary">Menyesuaikan pengaturan OS</span>
            </div>
          </button>
        </div>
      </div>

      {/* SECTION 1: INSFORGE BACKEND CONFIG */}
      <div className="card-academic p-6 bg-surface-container-lowest space-y-4">
        <div className="flex items-center justify-between border-b border-surface-border pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-surface-container text-primary flex items-center justify-center border border-surface-border">
              <span className="material-symbols-outlined text-[22px]">database</span>
            </div>
            <div>
              <h3 className="font-headline-md text-base font-bold text-on-surface">
                Insforge Cloud (Auth, Database, &amp; Storage)
              </h3>
              <p className="text-xs text-secondary">
                Backend-as-a-Service untuk sinkronisasi soal, nilai, dan aset gambar
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div
              className={`w-2.5 h-2.5 rounded-full ${
                insforgeConfig.isConnected ? 'bg-status-success animate-pulse' : 'bg-status-warning'
              }`}
            />
            <span className="font-data-mono text-xs font-bold text-on-surface">
              {insforgeConfig.isConnected ? 'Connected' : 'Offline Mode'}
            </span>
          </div>
        </div>

        {saveSuccess && (
          <div className="p-3 bg-emerald-50 text-status-success rounded-md text-xs border border-emerald-200 flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">check_circle</span>
            <span>Konfigurasi Insforge berhasil disimpan!</span>
          </div>
        )}

        <form onSubmit={handleSaveInsforge} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-on-surface mb-1">
              Insforge Base URL (Project URL)
            </label>
            <input
              type="url"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://your-project.insforge.app"
              className="w-full px-3 py-2 border border-surface-border rounded-md text-xs bg-surface-container-lowest text-on-surface focus:outline-none focus:border-primary font-data-mono"
            />
            <span className="text-[11px] text-secondary mt-0.5 block">
              Dapat diperoleh dari dashboard project Insforge Anda.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-on-surface mb-1">
                Insforge Anon / Public API Key
              </label>
              <input
                type="password"
                value={anonKey}
                onChange={(e) => setAnonKey(e.target.value)}
                placeholder="eyJh..."
                className="w-full px-3 py-2 border border-surface-border rounded-md text-xs bg-surface-container-lowest text-on-surface focus:outline-none focus:border-primary font-data-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-on-surface mb-1">
                Storage Bucket Name
              </label>
              <input
                type="text"
                value={bucketName}
                onChange={(e) => setBucketName(e.target.value)}
                placeholder="exam-assets"
                className="w-full px-3 py-2 border border-surface-border rounded-md text-xs bg-surface-container-lowest text-on-surface focus:outline-none focus:border-primary font-data-mono"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <a
              href="file:///d:/DEVELOPMENT/LolosCAT/insforge_schema.sql"
              target="_blank"
              rel="noreferrer"
              className="text-xs text-accent font-bold hover:underline flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">description</span>
              <span>Buka Skrip DDL Database (insforge_schema.sql)</span>
            </a>

            <button
              type="submit"
              className="btn-primary py-2 px-4 text-xs font-bold"
            >
              Simpan Konfigurasi Insforge
            </button>
          </div>
        </form>
      </div>

      {/* SECTION 2: BYOK AI ASSISTANT CONFIG */}
      <div className="card-util p-6 bg-surface-container-lowest space-y-4">
        <div className="flex items-center gap-3 border-b border-surface-border pb-3">
          <div className="w-10 h-10 rounded bg-blue-100 text-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]">psychology</span>
          </div>
          <div>
            <h3 className="font-headline-md text-base font-bold text-on-surface">
              BYOK AI Tutor (Google Gemini / Groq Cloud)
            </h3>
            <p className="text-xs text-secondary">
              Pilih model terbaru Google Gemini (Flash 3.7 / 3.6 / 2.5) atau Groq Cloud (Qwen 3.6 27B / MiniMax / Llama 3.3)
            </p>
          </div>
        </div>

        {aiSaveSuccess && (
          <div className="p-3 bg-green-50 text-status-success rounded text-xs border border-green-200 flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">check_circle</span>
            <span>Konfigurasi AI Provider & Model berhasil disimpan!</span>
          </div>
        )}

        <form onSubmit={handleSaveAI} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-on-surface mb-1">
              Provider AI Utama
            </label>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="radio"
                  name="ai_prov"
                  checked={aiProvider === 'gemini'}
                  onChange={() => setAiProvider('gemini')}
                  className="text-primary"
                />
                <span>Google Gemini (Gemini 3.7 / 3.6 / 2.5 Flash)</span>
              </label>

              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="radio"
                  name="ai_prov"
                  checked={aiProvider === 'groq'}
                  onChange={() => setAiProvider('groq')}
                  className="text-primary"
                />
                <span>Groq Cloud (Qwen 3.6 27B / MiniMax / Llama 3.3)</span>
              </label>
            </div>
          </div>

          {aiProvider === 'gemini' ? (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-on-surface mb-1">
                  Pilih Model Google Gemini
                </label>
                <select
                  value={geminiModel}
                  onChange={(e) => setGeminiModel(e.target.value)}
                  className="w-full px-3 py-2 border border-surface-border rounded text-xs bg-surface-bright text-on-surface focus:outline-none focus:border-primary font-data-mono"
                >
                  {GEMINI_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} {m.badge ? `[${m.badge}]` : ''} {m.contextWindow ? `(${m.contextWindow} Context)` : ''}
                    </option>
                  ))}
                </select>
                <span className="text-[11px] text-secondary mt-0.5 block">
                  Model terpilih: <code className="font-bold">{geminiModel}</code>
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface mb-1">
                  Google Gemini API Key
                </label>
                <input
                  type="password"
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full px-3 py-2 border border-surface-border rounded text-xs bg-surface-bright text-on-surface focus:outline-none focus:border-primary font-data-mono"
                />
                <span className="text-[11px] text-secondary mt-0.5 block">
                  Dapatkan gratis di <b>aistudio.google.com</b>.
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-on-surface mb-1">
                  Pilih Model Groq Cloud
                </label>
                <select
                  value={groqModel}
                  onChange={(e) => setGroqModel(e.target.value)}
                  className="w-full px-3 py-2 border border-surface-border rounded text-xs bg-surface-bright text-on-surface focus:outline-none focus:border-primary font-data-mono"
                >
                  {GROQ_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} {m.badge ? `[${m.badge}]` : ''} {m.contextWindow ? `(${m.contextWindow} Context)` : ''}
                    </option>
                  ))}
                </select>
                <span className="text-[11px] text-secondary mt-0.5 block">
                  Model terpilih: <code className="font-bold">{groqModel}</code>
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface mb-1">
                  Groq Cloud API Key
                </label>
                <input
                  type="password"
                  value={groqKey}
                  onChange={(e) => setGroqKey(e.target.value)}
                  placeholder="gsk_..."
                  className="w-full px-3 py-2 border border-surface-border rounded text-xs bg-surface-bright text-on-surface focus:outline-none focus:border-primary font-data-mono"
                />
                <span className="text-[11px] text-secondary mt-0.5 block">
                  Dapatkan gratis di <b>console.groq.com</b>.
                </span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => {
                clearAIConfig();
                setGeminiKey('');
                setGroqKey('');
                setAiSaveSuccess(true);
                setTimeout(() => setAiSaveSuccess(false), 2500);
              }}
              className="px-4 py-2 border border-surface-border text-on-surface rounded font-medium text-xs hover:bg-red-50 hover:text-status-danger hover:border-red-200 transition-colors flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">delete_forever</span>
              <span>Hapus Kunci API Tersimpan</span>
            </button>

            <button
              type="submit"
              className="px-5 py-2 bg-primary text-on-primary rounded font-bold text-xs hover:bg-surface-tint"
            >
              Simpan Konfigurasi AI
            </button>
          </div>
        </form>
      </div>

      {/* SECTION 3: BACKUP & DATA EXPORT (FR-009) */}
      <div className="card-util p-6 bg-surface-container-lowest space-y-4">
        <div className="flex items-center gap-3 border-b border-surface-border pb-3">
          <div className="w-10 h-10 rounded bg-amber-100 text-amber-800 flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]">save</span>
          </div>
          <div>
            <h3 className="font-headline-md text-base font-bold text-on-surface">
              Ekspor & Cadangan Data Personal (FR-009)
            </h3>
            <p className="text-xs text-secondary">
              Unduh cadangan paket soal, riwayat ujian, mistake bank, dan flashcards ke format file JSON lokal
            </p>
          </div>
        </div>

        {backupStatus && (
          <div
            className={`p-3 rounded text-xs border flex items-center gap-2 ${
              backupStatus.type === 'success'
                ? 'bg-green-50 text-status-success border-green-200'
                : 'bg-red-50 text-status-danger border-red-200'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">
              {backupStatus.type === 'success' ? 'check_circle' : 'error'}
            </span>
            <span>{backupStatus.message}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-4">
          <button
            onClick={handleExportBackup}
            className="px-4 py-2.5 border border-surface-border bg-surface-container-low hover:bg-surface-container rounded text-xs font-bold flex items-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">download</span>
            <span>Ekspor Semua Data ke File JSON</span>
          </button>

          <label className="px-4 py-2.5 border border-surface-border bg-surface-container-low hover:bg-surface-container rounded text-xs font-bold flex items-center gap-2 cursor-pointer">
            <input
              type="file"
              accept=".json"
              onChange={handleImportBackup}
              className="hidden"
            />
            <span className="material-symbols-outlined text-[18px]">restore</span>
            <span>Pulihkan Cadangan dari File JSON</span>
          </label>
        </div>
      </div>

      {/* SECTION 4: ADMIN DANGER ZONE / RESET UJI COBA */}
      {userRole === 'ADMIN' && (
        <div className="card-util p-6 bg-surface-container-lowest border-2 border-status-danger/30 space-y-4">
          <div className="flex items-center gap-3 border-b border-status-danger/20 pb-3">
            <div className="w-10 h-10 rounded bg-status-danger/10 text-status-danger flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]">delete_forever</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-headline-md text-base font-bold text-on-surface">
                  Pembersihan Data Uji Coba (Admin Zone)
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-status-danger/10 text-status-danger font-label-caps border border-status-danger/20">
                  KHUSUS ADMIN
                </span>
              </div>
              <p className="text-xs text-secondary">
                Kosongkan seluruh data skor hasil simulasi, peringkat leaderboard, dan duel multiplayer setelah selesai tahap pengetesan.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="p-4 bg-surface-container-low rounded border border-surface-border space-y-3 flex flex-col justify-between">
              <div>
                <h4 className="font-bold text-xs text-on-surface flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-status-danger text-[16px]">leaderboard</span>
                  <span>Leaderboard & Riwayat Ujian</span>
                </h4>
                <p className="text-[11px] text-secondary mt-1 leading-relaxed">
                  Menghapus semua arsip pengerjaan ujian dan mengosongkan papan skor leaderboard secara permanen.
                </p>
              </div>
              <button
                onClick={async () => {
                  if (window.confirm('Yakin ingin mereset seluruh leaderboard dan riwayat ujian? Tindakan ini tidak dapat dibatalkan.')) {
                    await clearAllResultsAndLeaderboard();
                    setBackupStatus({ type: 'success', message: 'Data Leaderboard dan Riwayat Ujian berhasil dibersihkan total!' });
                    setTimeout(() => setBackupStatus(null), 3000);
                  }
                }}
                className="px-3.5 py-2 bg-status-danger/10 hover:bg-status-danger text-status-danger hover:text-white border border-status-danger/30 rounded text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">delete_sweep</span>
                <span>Reset Leaderboard & Riwayat</span>
              </button>
            </div>

            <div className="p-4 bg-surface-container-low rounded border border-surface-border space-y-3 flex flex-col justify-between">
              <div>
                <h4 className="font-bold text-xs text-on-surface flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-accent text-[16px]">swords</span>
                  <span>Riwayat & MMR Duel Arena</span>
                </h4>
                <p className="text-[11px] text-secondary mt-1 leading-relaxed">
                  Mereset rekor pertandingan PVP/Bot dan mengembalikan MMR duel arena ke tier awal (750 MMR).
                </p>
              </div>
              <button
                onClick={async () => {
                  if (window.confirm('Yakin ingin mereset riwayat duel arena dan MMR?')) {
                    await clearDuelHistory();
                    setBackupStatus({ type: 'success', message: 'Riwayat Duel Arena dan MMR berhasil direset ke awal!' });
                    setTimeout(() => setBackupStatus(null), 3000);
                  }
                }}
                className="px-3.5 py-2 bg-surface-container hover:bg-surface-bright text-on-surface border border-surface-border rounded text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">restart_alt</span>
                <span>Reset Duel Arena & MMR</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
