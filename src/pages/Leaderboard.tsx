import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { LeaderboardEntry, ExamCategory } from '../types';
import { getLeaderboardData } from '../lib/backend';

export const Leaderboard: React.FC = () => {
  const { packages, setActivePackage, userRole, clearAllResultsAndLeaderboard, deleteLeaderboardItem } = useApp();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [onlyPassed, setOnlyPassed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showClearModal, setShowClearModal] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<LeaderboardEntry | null>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);

  const loadLeaderboard = async () => {
    setIsLoading(true);
    try {
      const data = await getLeaderboardData();
      setEntries(data);
    } catch (err) {
      console.error('Failed to load leaderboard data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadLeaderboard();
  }, []);

  const handleClearAll = async () => {
    setIsActionLoading(true);
    try {
      await clearAllResultsAndLeaderboard();
      await loadLeaderboard();
      setShowClearModal(false);
    } catch (err) {
      console.error('Failed to clear leaderboard:', err);
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleDeleteItem = async () => {
    if (!itemToDelete) return;
    setIsActionLoading(true);
    try {
      await deleteLeaderboardItem(itemToDelete.id);
      await loadLeaderboard();
      setItemToDelete(null);
    } catch (err) {
      console.error('Failed to delete leaderboard entry:', err);
    } finally {
      setIsActionLoading(false);
    }
  };

  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      // Category filter
      if (selectedCategory !== 'ALL' && entry.category !== selectedCategory) {
        return false;
      }
      // Only passed filter
      if (onlyPassed && !entry.is_passed) {
        return false;
      }
      // Search filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchName = entry.user_name.toLowerCase().includes(query);
        const matchPkg = entry.package_title.toLowerCase().includes(query);
        if (!matchName && !matchPkg) return false;
      }
      return true;
    });
  }, [entries, selectedCategory, onlyPassed, searchQuery]);

  const topThree = filteredEntries.slice(0, 3);
  const remainingEntries = filteredEntries.slice(3);

  const currentUserEntry = useMemo(() => {
    if (!user) return null;
    return entries.find(
      (e) => e.user_id === user.id || e.user_name.toLowerCase() === user.name?.toLowerCase()
    );
  }, [entries, user]);

  return (
    <div className="p-4 md:p-container-padding max-w-max-width-content mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-surface-border pb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-label-caps text-[10px] font-bold px-2 py-0.5 rounded border uppercase text-accent bg-accent/10 border-accent/20">
              Papan Peringkat Nasional
            </span>
            <span className="text-xs text-secondary font-data-mono">
              Live Evaluation · Standar BKN
            </span>
          </div>
          <h2 className="font-display-lg text-2xl md:text-3xl font-bold text-on-surface">
            Leaderboard Simulasi CAT
          </h2>
          <p className="font-body-md text-secondary text-sm">
            Peringkat perolehan nilai peserta simulasi CAT CPNS SKD &amp; SKB Multi-Formasi se-Indonesia
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {userRole === 'ADMIN' && (
            <button
              onClick={() => setShowClearModal(true)}
              className="px-3.5 py-2 border border-status-danger/30 bg-red-500/10 hover:bg-red-500/20 text-status-danger rounded text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Reset Semua Data Leaderboard & Riwayat Ujian"
            >
              <span className="material-symbols-outlined text-[16px]">delete_sweep</span>
              <span>Reset Leaderboard (Admin)</span>
            </button>
          )}

          <button
            onClick={() => loadLeaderboard()}
            className="px-3.5 py-2 border border-surface-border bg-surface-container-low hover:bg-surface-container text-on-surface rounded text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
            title="Muat Ulang Leaderboard"
          >
            <span className="material-symbols-outlined text-[16px] text-secondary">refresh</span>
            <span>Refresh</span>
          </button>

          <button
            onClick={() => {
              if (packages.length > 0) {
                setActivePackage(packages[0]);
              }
              navigate('/simulasi-cat');
            }}
            className="btn-primary py-2 px-4 text-xs"
          >
            <span className="material-symbols-outlined text-[16px]">play_arrow</span>
            <span>Ikuti Simulasi CAT</span>
          </button>
        </div>
      </div>

      {/* Visible Anti-Cheat Leaderboard Protection Banner */}
      <div className="card-academic p-4 sm:p-5 bg-gradient-to-r from-[#E2F6EF]/70 via-surface-container-lowest to-surface-container-lowest dark:from-[#0E2822] border border-tkp/25 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-tkp-soft text-tkp flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]">verified_user</span>
          </div>
          <div className="text-xs space-y-1">
            <div className="font-bold text-sm text-on-surface flex flex-wrap items-center gap-2">
              <span>Proteksi Anti-Cheat Leaderboard Aktif</span>
              <span className="px-2 py-0.5 rounded-full bg-tkp text-white text-[10px] font-bold">
                Fair Play Standar BKN
              </span>
            </div>
            <p className="text-secondary leading-relaxed">
              Hanya skor dari <b>Mode Resmi Leaderboard</b> yang lolos verifikasi integritas yang ditampilkan di peringkat publik.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 text-[10.5px] font-semibold shrink-0">
          {[
            { icon: 'fullscreen', label: 'Layar Penuh' },
            { icon: 'tab_unselected', label: 'Deteksi Pindah Tab' },
            { icon: 'content_paste_off', label: 'Blokir Copas' },
            { icon: 'timer', label: 'Tanpa Pause & Cek Kecepatan' },
          ].map((rule) => (
            <span
              key={rule.label}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-container-lowest border border-surface-border text-on-surface"
            >
              <span className="material-symbols-outlined text-[13px] text-tkp">{rule.icon}</span>
              <span>{rule.label}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Current User Quick Rank Banner (if exists) */}
      {currentUserEntry && (
        <div className="card-util p-4 bg-gradient-to-r from-accent/10 via-surface-container-low to-surface-container-lowest border-l-4 border-l-accent flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-accent text-white font-black text-sm flex items-center justify-center shadow-sm">
              #{currentUserEntry.rank || '-'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-on-surface">{currentUserEntry.user_name}</span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-accent/20 text-accent font-label-caps">
                  Posisi Anda
                </span>
              </div>
              <p className="text-xs text-secondary">
                Total Skor: <b className="text-on-surface font-data-mono">{currentUserEntry.total_score}</b> (TWK {currentUserEntry.score_twk} · TIU {currentUserEntry.score_tiu} · TKP {currentUserEntry.score_tkp})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className={`text-xs font-bold px-2.5 py-1 rounded border ${
              currentUserEntry.is_passed 
                ? 'bg-green-50 text-status-success border-green-200' 
                : 'bg-red-50 text-status-danger border-red-200'
            }`}>
              {currentUserEntry.is_passed ? '✓ Lolos Passing Grade' : '✕ Belum Lolos'}
            </span>
          </div>
        </div>
      )}

      {/* Top 3 Podium (Rank 1, 2, 3) */}
      {topThree.length >= 3 && !searchQuery && selectedCategory === 'ALL' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          {/* Rank 2 - Silver */}
          <div className="card-academic p-5 bg-surface-container-lowest border-t-2 border-t-slate-400 flex flex-col justify-between order-2 md:order-1 relative overflow-hidden">
            <div className="flex justify-between items-start mb-3">
              <span className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 border border-slate-300 flex items-center justify-center font-extrabold text-sm">2</span>
              <span className="font-data-mono font-bold text-xs px-2 py-0.2 rounded bg-slate-100 text-slate-700 border border-slate-300">
                Peringkat #2
              </span>
            </div>
            <div className="space-y-1 mb-4">
              <h4 className="font-bold text-base text-on-surface line-clamp-1">{topThree[1].user_name}</h4>
              <p className="text-xs text-secondary line-clamp-1">{topThree[1].package_title}</p>
            </div>
            <div className="pt-3 border-t border-surface-border flex items-baseline justify-between">
              <div>
                <span className="text-[10px] text-secondary font-label-caps block">TOTAL SKOR</span>
                <span className="font-data-mono text-2xl font-bold text-on-surface">{topThree[1].total_score}</span>
              </div>
              <div className="text-right text-xs font-data-mono text-secondary">
                <span>TWK: {topThree[1].score_twk}</span><br />
                <span>TIU: {topThree[1].score_tiu} · TKP: {topThree[1].score_tkp}</span>
              </div>
            </div>
          </div>

          {/* Rank 1 - Gold (Center, prominent) */}
          <div className="card-academic p-5 bg-surface-container-lowest border-t-2 border-t-amber-500 flex flex-col justify-between order-1 md:order-2 relative overflow-hidden">
            <div className="flex justify-between items-start mb-3">
              <span className="w-9 h-9 rounded-xl bg-sun-soft text-[#5A3A00] border border-sun/40 flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]">emoji_events</span>
              </span>
              <span className="font-data-mono font-bold text-xs px-2.5 py-0.2 rounded bg-amber-50 text-amber-800 border border-amber-300">
                Peringkat #1
              </span>
            </div>
            <div className="space-y-1 mb-4">
              <h4 className="font-bold text-lg text-on-surface line-clamp-1">{topThree[0].user_name}</h4>
              <p className="text-xs text-secondary line-clamp-1">{topThree[0].package_title}</p>
            </div>
            <div className="pt-3 border-t border-surface-border flex items-baseline justify-between">
              <div>
                <span className="text-[10px] text-amber-800 font-label-caps font-bold block">TOTAL SKOR</span>
                <span className="font-data-mono text-3xl font-bold text-on-surface">{topThree[0].total_score}</span>
              </div>
              <div className="text-right text-xs font-data-mono text-secondary">
                <span className="text-status-success font-bold">Lolos Passing Grade</span><br />
                <span>TWK: {topThree[0].score_twk} · TIU: {topThree[0].score_tiu} · TKP: {topThree[0].score_tkp}</span>
              </div>
            </div>
          </div>

          {/* Rank 3 - Bronze */}
          <div className="card-academic p-5 bg-surface-container-lowest border-t-2 border-t-amber-700 flex flex-col justify-between order-3 md:order-3 relative overflow-hidden">
            <div className="flex justify-between items-start mb-3">
              <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-900 border border-amber-300 flex items-center justify-center font-extrabold text-sm">3</span>
              <span className="font-data-mono font-bold text-xs px-2 py-0.2 rounded bg-amber-100 text-amber-900 border border-amber-300">
                Peringkat #3
              </span>
            </div>
            <div className="space-y-1 mb-4">
              <h4 className="font-bold text-base text-on-surface line-clamp-1">{topThree[2].user_name}</h4>
              <p className="text-xs text-secondary line-clamp-1">{topThree[2].package_title}</p>
            </div>
            <div className="pt-3 border-t border-surface-border flex items-baseline justify-between">
              <div>
                <span className="text-[10px] text-secondary font-label-caps block">TOTAL SKOR</span>
                <span className="font-data-mono text-2xl font-bold text-on-surface">{topThree[2].total_score}</span>
              </div>
              <div className="text-right text-xs font-data-mono text-secondary">
                <span>TWK: {topThree[2].score_twk}</span><br />
                <span>TIU: {topThree[2].score_tiu} · TKP: {topThree[2].score_tkp}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters & Search Toolbar */}
      <div className="card-util p-4 bg-surface-container-lowest space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Category Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setSelectedCategory('ALL')}
              className={`px-3 py-1.5 rounded text-xs font-bold transition-all ${
                selectedCategory === 'ALL'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'bg-surface-container text-secondary hover:text-on-surface'
              }`}
            >
              Semua Kategori
            </button>
            <button
              onClick={() => setSelectedCategory('SKD')}
              className={`px-3 py-1.5 rounded text-xs font-bold transition-all ${
                selectedCategory === 'SKD'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'bg-surface-container text-secondary hover:text-on-surface'
              }`}
            >
              SKD CPNS
            </button>
            <button
              onClick={() => setSelectedCategory('SKB')}
              className={`px-3 py-1.5 rounded text-xs font-bold transition-all ${
                selectedCategory === 'SKB'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'bg-surface-container text-secondary hover:text-on-surface'
              }`}
            >
              SKB Multi-Formasi
            </button>
            <button
              onClick={() => setSelectedCategory('DRILL')}
              className={`px-3 py-1.5 rounded text-xs font-bold transition-all ${
                selectedCategory === 'DRILL'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'bg-surface-container text-secondary hover:text-on-surface'
              }`}
            >
              Drill Bab
            </button>
          </div>

          {/* Search Box & Passing Grade Filter */}
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-1.5 text-xs text-on-surface cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyPassed}
                onChange={(e) => setOnlyPassed(e.target.checked)}
                className="rounded border-surface-border text-primary focus:ring-primary"
              />
              <span className="font-medium">Hanya Lolos PG</span>
            </label>

            <div className="relative min-w-[220px]">
              <span className="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-secondary text-[18px]">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama peserta..."
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-surface-border rounded bg-surface-bright text-on-surface focus:outline-none focus:border-primary"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Leaderboard Table */}
      <div className="card-util bg-surface-container-lowest overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-secondary font-data-mono">Memuat Peringkat Peserta...</p>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="p-12 text-center text-secondary text-xs space-y-2">
            <span className="material-symbols-outlined text-4xl text-muted-text">leaderboard</span>
            <p className="font-bold text-on-surface">Tidak ada data hasil pengerjaan simulasi</p>
            <p className="text-secondary text-[11px]">Cobalah mengubah filter pencarian atau ikuti simulasi ujian terlebih dahulu.</p>
          </div>
        ) : (
          <>
            {/* Mobile Cards View (Zero horizontal clipping on phones) */}
            <div className="md:hidden divide-y divide-surface-border">
              {filteredEntries.map((entry, index) => {
                const rankNum = entry.rank || index + 1;
                const integrity = entry.integrity_score ?? 100;
                const isVerified = entry.anticheat_verified !== false;
                return (
                  <div key={entry.id} className="p-4 space-y-2.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-full font-bold text-xs flex items-center justify-center shrink-0 ${
                            rankNum === 1
                              ? 'bg-sun-soft text-[#5A3A00]'
                              : rankNum === 2
                              ? 'bg-slate-200 text-slate-700'
                              : rankNum === 3
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-surface-container text-secondary'
                          }`}
                        >
                          {rankNum <= 3 ? rankNum : `#${rankNum}`}
                        </span>
                        <div className="min-w-0">
                          <div className="font-bold text-on-surface truncate">{entry.user_name}</div>
                          <div className="text-[11px] text-secondary truncate">{entry.package_title}</div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-lg font-extrabold text-on-surface tabular-nums font-data-mono">
                          {entry.total_score}
                        </div>
                        <div className="text-[10px] text-secondary tabular-nums">
                          {Math.round(entry.time_spent_seconds / 60)}m
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center bg-surface-container-low rounded-xl p-2 tabular-nums text-[11px]">
                      <div>TWK: <b className="text-twk">{entry.score_twk}</b></div>
                      <div>TIU: <b className="text-tiu">{entry.score_tiu}</b></div>
                      <div>TKP: <b className="text-tkp">{entry.score_tkp}</b></div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded border inline-flex items-center gap-1 ${
                            entry.is_passed
                              ? 'bg-green-50 text-status-success border-green-200'
                              : 'bg-red-50 text-status-danger border-red-200'
                          }`}
                        >
                          {entry.is_passed ? 'Lolos PG' : 'Belum Lolos'}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-tkp-soft text-tkp border border-tkp/20 inline-flex items-center gap-1 tabular-nums">
                          <span className="material-symbols-outlined text-[12px]">verified_user</span>
                          <span>{isVerified ? `Anti-Cheat ${integrity}%` : 'Terverifikasi'}</span>
                        </span>
                      </div>
                      {userRole === 'ADMIN' && (
                        <button
                          onClick={() => setItemToDelete(entry)}
                          className="p-1 text-status-danger rounded hover:bg-surface-container cursor-pointer"
                          title="Hapus Nilai Peserta Ini"
                        >
                          <span className="material-symbols-outlined text-[16px]">delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="table-util w-full text-xs">
                <thead>
                  <tr>
                    <th className="w-14 text-center">Rank</th>
                    <th>Kandidat Peserta</th>
                    <th>Paket Simulasi</th>
                    <th className="text-center w-16">TWK</th>
                    <th className="text-center w-16">TIU</th>
                    <th className="text-center w-16">TKP</th>
                    <th className="text-center w-24">Total Skor</th>
                    <th>Status Kelulusan</th>
                    <th>Integritas Anti-Cheat</th>
                    <th className="text-right">Durasi</th>
                    <th className="text-right">Waktu Selesai</th>
                    {userRole === 'ADMIN' && <th className="text-center w-12">Aksi</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredEntries.map((entry, index) => {
                    const rankNum = entry.rank || index + 1;
                    const isGold = rankNum === 1;
                    const isSilver = rankNum === 2;
                    const isBronze = rankNum === 3;
                    const integrity = entry.integrity_score ?? 100;

                    return (
                      <tr
                        key={entry.id}
                        className={`hover:bg-surface-container-low/60 transition-colors ${
                          isGold ? 'bg-yellow-50/30 font-medium' : ''
                        }`}
                      >
                        <td className="text-center">
                          {isGold && <span className="inline-flex w-6 h-6 rounded-full bg-sun-soft text-[#5A3A00] font-bold text-xs items-center justify-center">1</span>}
                          {isSilver && <span className="inline-flex w-6 h-6 rounded-full bg-slate-200 text-slate-700 font-bold text-xs items-center justify-center">2</span>}
                          {isBronze && <span className="inline-flex w-6 h-6 rounded-full bg-amber-100 text-amber-900 font-bold text-xs items-center justify-center">3</span>}
                          {!isGold && !isSilver && !isBronze && (
                            <span className="font-data-mono font-bold text-secondary">
                              #{rankNum}
                            </span>
                          )}
                        </td>
                        <td>
                          <div className="flex items-center gap-2.5">
                            <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-[11px] ${
                              isGold 
                                ? 'bg-yellow-400 text-slate-950 font-black' 
                                : isSilver 
                                ? 'bg-slate-300 text-slate-900' 
                                : isBronze 
                                ? 'bg-amber-600 text-white' 
                                : 'bg-surface-container text-on-surface'
                            }`}>
                              {entry.user_avatar || entry.user_name[0].toUpperCase()}
                            </div>
                            <div>
                              <span className="font-semibold text-on-surface block leading-tight">
                                {entry.user_name}
                              </span>
                              <span className="text-[10px] text-secondary font-label-caps">
                                {entry.user_role || 'PESERTA'}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="font-medium text-on-surface line-clamp-1">
                            {entry.package_title}
                          </span>
                          <span className="text-[10px] text-secondary font-label-caps">
                            {entry.category}
                          </span>
                        </td>
                        <td className="text-center font-data-mono font-semibold">
                          {entry.score_twk}
                        </td>
                        <td className="text-center font-data-mono font-semibold">
                          {entry.score_tiu}
                        </td>
                        <td className="text-center font-data-mono font-semibold">
                          {entry.score_tkp}
                        </td>
                        <td className="text-center font-data-mono font-bold text-sm text-on-surface">
                          {entry.total_score}
                        </td>
                        <td>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded border inline-flex items-center gap-1 ${
                              entry.is_passed
                                ? 'bg-green-50 text-status-success border-green-200'
                                : 'bg-red-50 text-status-danger border-red-200'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[12px]">
                              {entry.is_passed ? 'check' : 'close'}
                            </span>
                            <span>{entry.is_passed ? 'Lolos Passing Grade' : 'Belum Lolos'}</span>
                          </span>
                        </td>
                        <td>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-tkp-soft text-tkp border border-tkp/20 inline-flex items-center gap-1 tabular-nums whitespace-nowrap">
                            <span className="material-symbols-outlined text-[12px]">verified_user</span>
                            <span>Terverifikasi · {integrity}%</span>
                          </span>
                        </td>
                        <td className="text-right text-secondary font-data-mono">
                          {Math.round(entry.time_spent_seconds / 60)}m
                        </td>
                        <td className="text-right text-secondary font-data-mono text-[11px]">
                          {new Date(entry.completed_at).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </td>
                        {userRole === 'ADMIN' && (
                          <td className="text-center">
                            <button
                              onClick={() => setItemToDelete(entry)}
                              className="p-1 text-secondary hover:text-status-danger rounded hover:bg-surface-container transition-colors cursor-pointer"
                              title="Hapus Nilai Peserta Ini"
                            >
                              <span className="material-symbols-outlined text-[16px]">delete</span>
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* ============================================================= */}
      {/* MODAL: KONFIRMASI RESET TOTAL LEADERBOARD */}
      {/* ============================================================= */}
      {showClearModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-in fade-in duration-200">
          <div className="bg-surface-container-lowest border border-surface-border rounded-lg max-w-md w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center gap-3 text-status-danger">
              <div className="w-10 h-10 rounded-full bg-status-danger/10 flex items-center justify-center">
                <span className="material-symbols-outlined text-2xl">warning</span>
              </div>
              <div>
                <h3 className="font-headline-md text-base font-bold text-on-surface">
                  Reset Semua Data Leaderboard?
                </h3>
                <p className="text-xs text-secondary">Tindakan Khusus Administrator</p>
              </div>
            </div>

            <p className="text-xs text-secondary leading-relaxed bg-surface-container-low p-3 rounded border border-surface-border">
              Seluruh peringkat nilai leaderboard dan riwayat pengerjaan simulasi ujian uji coba akan <b>dihapus permanen</b>. Database akan kembali bersih 100%.
            </p>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                onClick={() => setShowClearModal(false)}
                disabled={isActionLoading}
                className="px-4 py-2 text-xs font-bold text-secondary hover:text-on-surface hover:bg-surface-container rounded transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleClearAll}
                disabled={isActionLoading}
                className="px-4 py-2 bg-status-danger hover:bg-red-700 text-white text-xs font-bold rounded transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                {isActionLoading ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Membersihkan...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[16px]">delete_forever</span>
                    <span>Ya, Bersihkan Total</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* MODAL: KONFIRMASI HAPUS SINGLE ENTRY */}
      {/* ============================================================= */}
      {itemToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-in fade-in duration-200">
          <div className="bg-surface-container-lowest border border-surface-border rounded-lg max-w-md w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center gap-3 text-status-danger">
              <div className="w-10 h-10 rounded-full bg-status-danger/10 flex items-center justify-center">
                <span className="material-symbols-outlined text-2xl">delete</span>
              </div>
              <div>
                <h3 className="font-headline-md text-base font-bold text-on-surface">
                  Hapus Data Nilai Peserta?
                </h3>
                <p className="text-xs text-secondary">{itemToDelete.user_name} ({itemToDelete.package_title})</p>
              </div>
            </div>

            <p className="text-xs text-secondary leading-relaxed bg-surface-container-low p-3 rounded border border-surface-border">
              Data skor total <b>{itemToDelete.total_score}</b> atas nama <b>{itemToDelete.user_name}</b> akan dihapus dari papan peringkat dan arsip riwayat.
            </p>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                onClick={() => setItemToDelete(null)}
                disabled={isActionLoading}
                className="px-4 py-2 text-xs font-bold text-secondary hover:text-on-surface hover:bg-surface-container rounded transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleDeleteItem}
                disabled={isActionLoading}
                className="px-4 py-2 bg-status-danger hover:bg-red-700 text-white text-xs font-bold rounded transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                {isActionLoading ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Menghapus...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[16px]">delete</span>
                    <span>Hapus Entri</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
