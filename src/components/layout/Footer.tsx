import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-surface-dim border-t border-surface-border mt-12">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#5BB4FF] to-[#1F84E0] text-white flex items-center justify-center shadow-tactile-sm">
                <span className="material-symbols-outlined text-[20px]">school</span>
              </div>
              <span className="font-bold text-[17px] text-on-surface tracking-tight">
                Lolos<span className="text-sky-brand">CAT</span>
              </span>
            </div>
            <p className="text-xs sm:text-[13.5px] text-secondary leading-relaxed max-w-md">
              Platform simulasi Try Out CAT SKD &amp; SKB CPNS 2026 yang terstruktur, cepat, dan mendukung rendering rumus matematika LaTeX serta analitik passing grade BKN.
            </p>
          </div>

          {/* Layanan */}
          <div className="md:col-span-2 space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-on-surface">Latihan</h4>
            <ul className="space-y-2 text-[13px] text-secondary">
              <li><Link to="/simulasi-cat" className="hover:text-sky-brand transition-colors">Try Out SKD</Link></li>
              <li><Link to="/latihan" className="hover:text-sky-brand transition-colors">Modul Drill</Link></li>
              <li><Link to="/bank-soal" className="hover:text-sky-brand transition-colors">Bank Soal</Link></li>
              <li><Link to="/flashcards" className="hover:text-sky-brand transition-colors">Flashcards SKB</Link></li>
            </ul>
          </div>

          {/* Evaluasi */}
          <div className="md:col-span-2 space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-on-surface">Evaluasi</h4>
            <ul className="space-y-2 text-[13px] text-secondary">
              <li><Link to="/riwayat-ujian" className="hover:text-sky-brand transition-colors">Riwayat Skor</Link></li>
              <li><Link to="/mistake-bank" className="hover:text-sky-brand transition-colors">Mistake Bank</Link></li>
              <li><Link to="/leaderboard" className="hover:text-sky-brand transition-colors">Leaderboard</Link></li>
              <li><Link to="/ai-tutor" className="hover:text-sky-brand transition-colors">AI Bedah Soal</Link></li>
            </ul>
          </div>

          {/* Workspace */}
          <div className="md:col-span-3 space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-on-surface">Alat &amp; Arena</h4>
            <ul className="space-y-2 text-[13px] text-secondary">
              <li><Link to="/duel" className="hover:text-sky-brand transition-colors">Duel Arena 1v1</Link></li>
              <li><Link to="/stitcher" className="hover:text-sky-brand transition-colors">Image Stitcher</Link></li>
              <li><Link to="/settings" className="hover:text-sky-brand transition-colors">Pengaturan &amp; Tema</Link></li>
              <li><Link to="/login" className="hover:text-sky-brand transition-colors">Akun Peserta</Link></li>
            </ul>
          </div>
        </div>

        {/* Disclaimer Box */}
        <div className="bg-surface-container-lowest border border-surface-border rounded-2xl p-4 sm:p-5 text-xs text-secondary leading-relaxed">
          <span className="font-semibold text-on-surface">Catatan Independen:</span> LolosCAT adalah workspace latihan mandiri persiapan seleksi CPNS (SKD &amp; SKB) dan tidak berafiliasi dengan instansi pemerintah atau BKN. Informasi resmi seleksi mengacu pada portal{' '}
          <span className="font-semibold text-sky-brand">sscasn.bkn.go.id</span>.
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-text pt-2 border-t border-surface-border">
          <span>© 2026 LolosCAT Workspace.</span>
          <span>SKD 110 Soal · 100 Menit · Passing Grade BKN</span>
        </div>
      </div>
    </footer>
  );
};
