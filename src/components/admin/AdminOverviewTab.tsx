import React from 'react';
import { BackendHealthStatus, ItemAnalysisSummary } from '../../types';
import { AdminPlatformOverview } from '../../lib/backend';

interface AdminOverviewTabProps {
  overview: AdminPlatformOverview | null;
  itemAnalysis: ItemAnalysisSummary;
  health: BackendHealthStatus | null;
  isCheckingHealth: boolean;
  onRunHealthCheck: () => void;
}

export const AdminOverviewTab: React.FC<AdminOverviewTabProps> = ({
  overview,
  itemAnalysis,
  health,
  isCheckingHealth,
  onRunHealthCheck,
}) => {
  const kpis = [
    {
      label: 'Total Pengguna',
      value: overview ? overview.totalUsers : 0,
      sub: overview
        ? `${overview.googleUsers} Google · ${overview.guestUsers} Tamu · ${overview.suspendedUsers} Suspend`
        : 'Memuat...',
      icon: 'group',
      tone: 'bg-tiu-soft text-tiu',
    },
    {
      label: 'Try Out & Pass Rate',
      value: overview ? `${overview.totalExamResults}` : '0',
      sub: overview ? `Lulus PG: ${overview.passRatePercent}% · Rerata: ${overview.avgTotalScore}` : 'Memuat...',
      icon: 'fact_check',
      tone: 'bg-tkp-soft text-tkp',
    },
    {
      label: 'Bank Soal Cloud & Lokal',
      value: `${overview?.cloudPackagesCount ?? 0} Paket`,
      sub: `${overview?.cloudQuestionsCount ?? 0} Cloud · ${overview?.localBankCount ?? 0} Lokal JSON`,
      icon: 'library_books',
      tone: 'bg-twk-soft text-twk',
    },
    {
      label: 'Laporan & Duel Aktif',
      value: `${overview?.openReportsCount ?? 0} Tiket`,
      sub: `${overview?.activeDuelRoomsCount ?? 0} Room Duel aktif`,
      icon: 'flag',
      tone: 'bg-amber-50 text-amber-700',
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((card) => (
          <div key={card.label} className="card-academic p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-secondary uppercase tracking-wider">{card.label}</span>
              <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${card.tone}`}>
                <span className="material-symbols-outlined text-[20px]">{card.icon}</span>
              </span>
            </div>
            <div className="text-2xl font-extrabold text-on-surface tabular-nums">{card.value}</div>
            <p className="text-[11px] text-secondary leading-snug">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Subtest Averages & Supabase Health Check */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 card-academic p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-surface-border pb-3">
            <h3 className="font-bold text-sm text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-sky-brand text-[18px]">analytics</span>
              <span>Rata-rata Nilai Subtes &amp; Sebaran Soal</span>
            </h3>
            <span className="text-xs font-semibold text-secondary tabular-nums">
              {itemAnalysis.totalQuestions} Soal Terindeks
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-xl bg-twk-soft/60 border border-twk/15">
              <span className="text-[11px] font-bold text-twk block">TWK Rerata</span>
              <span className="text-xl font-extrabold text-on-surface tabular-nums">{overview?.avgTwk ?? 0}</span>
              <span className="text-[10px] text-secondary block mt-0.5">{itemAnalysis.byCategory.TWK || 0} soal</span>
            </div>
            <div className="p-3 rounded-xl bg-tiu-soft/70 border border-tiu/15">
              <span className="text-[11px] font-bold text-tiu block">TIU Rerata</span>
              <span className="text-xl font-extrabold text-on-surface tabular-nums">{overview?.avgTiu ?? 0}</span>
              <span className="text-[10px] text-secondary block mt-0.5">{itemAnalysis.byCategory.TIU || 0} soal</span>
            </div>
            <div className="p-3 rounded-xl bg-tkp-soft/60 border border-tkp/15">
              <span className="text-[11px] font-bold text-tkp block">TKP Rerata</span>
              <span className="text-xl font-extrabold text-on-surface tabular-nums">{overview?.avgTkp ?? 0}</span>
              <span className="text-[10px] text-secondary block mt-0.5">{itemAnalysis.byCategory.TKP || 0} soal</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-surface-container-low border border-surface-border flex items-center justify-between text-xs">
            <span className="font-semibold text-on-surface">Bank Soal SKB Multi-Formasi</span>
            <span className="font-bold text-sky-brand tabular-nums">{itemAnalysis.byCategory.SKB || 0} butir siap</span>
          </div>
        </div>

        {/* Supabase Health Check */}
        <div className="lg:col-span-6 card-academic p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-surface-border pb-3">
            <h3 className="font-bold text-sm text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-tkp text-[18px]">monitor_heart</span>
              <span>Kesehatan Layanan Supabase</span>
            </h3>
            <button
              type="button"
              onClick={onRunHealthCheck}
              disabled={isCheckingHealth}
              className="btn-secondary py-1 px-3 text-xs"
            >
              <span className="material-symbols-outlined text-[15px]">refresh</span>
              <span>{isCheckingHealth ? 'Mengecek...' : 'Cek Ulang'}</span>
            </button>
          </div>

          {health ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {[
                  { label: 'Database', ok: health.dbReachable, extra: health.dbLatencyMs !== null ? `${health.dbLatencyMs} ms` : '-' },
                  { label: 'Google Auth', ok: health.authAuthenticated, extra: health.authProvider || '-' },
                  { label: 'Storage', ok: health.storageReachable, extra: 'exam-assets' },
                  { label: 'Realtime', ok: health.realtimeAvailable, extra: 'WebSocket' },
                ].map((svc) => (
                  <div key={svc.label} className="p-2.5 rounded-xl bg-surface-container-low border border-surface-border">
                    <div className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${svc.ok ? 'bg-tkp' : 'bg-status-danger'}`} />
                      <span className="font-bold text-on-surface">{svc.label}</span>
                    </div>
                    <span className="text-[10px] text-secondary block mt-1 truncate">{svc.extra}</span>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-secondary">
                <div>Profil: <b className="text-on-surface">{health.tableCounts.user_profiles ?? '-'}</b></div>
                <div>Paket: <b className="text-on-surface">{health.tableCounts.question_packages ?? '-'}</b></div>
                <div>Hasil CAT: <b className="text-on-surface">{health.tableCounts.exam_results ?? '-'}</b></div>
                <div>Skor Lead: <b className="text-on-surface">{health.tableCounts.leaderboard_entries ?? '-'}</b></div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-secondary">Klik Cek Ulang untuk menguji konektivitas database, storage, dan realtime.</p>
          )}
        </div>
      </div>

      {/* Item Analysis: Hardest & Defective Questions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card-academic p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-surface-border pb-3">
            <h3 className="font-bold text-sm text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-status-danger text-[18px]">troubleshoot</span>
              <span>Butir Soal Tersulit (Sering Salah)</span>
            </h3>
            <span className="text-[11px] text-secondary">Top {itemAnalysis.hardestQuestions.length}</span>
          </div>

          {itemAnalysis.hardestQuestions.length === 0 ? (
            <p className="text-xs text-secondary py-6 text-center">
              Belum ada statistik kesalahan soal yang tercatat.
            </p>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {itemAnalysis.hardestQuestions.map((item) => (
                <div
                  key={item.question_id}
                  className="p-3 rounded-xl bg-surface-container-low border border-surface-border text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded bg-surface-container font-bold text-[10px] text-sky-brand">
                      {item.category} · {item.subtopic}
                    </span>
                    <span className="font-bold text-status-danger tabular-nums">
                      {item.wrong_count}x salah
                    </span>
                  </div>
                  <p className="text-on-surface line-clamp-2">{item.question_text}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card-academic p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-surface-border pb-3">
            <h3 className="font-bold text-sm text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-amber-600 text-[18px]">rule</span>
              <span>Audit Kualitas &amp; LaTeX ({itemAnalysis.latexErrorCount} error LaTeX)</span>
            </h3>
            <span className="text-[11px] text-secondary">{itemAnalysis.defectiveQuestions.length} temuan</span>
          </div>

          {itemAnalysis.defectiveQuestions.length === 0 ? (
            <div className="py-8 text-center text-xs text-tkp font-semibold flex flex-col items-center gap-2">
              <span className="material-symbols-outlined text-3xl">verified</span>
              <span>Seluruh paket soal bersih dari error format &amp; sintaks LaTeX.</span>
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {itemAnalysis.defectiveQuestions.map((def, idx) => (
                <div
                  key={`${def.question_id}-${idx}`}
                  className="p-3 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-amber-800 dark:text-amber-300 truncate">{def.package_title}</span>
                    <span className="text-[10px] font-bold text-secondary">{def.category}</span>
                  </div>
                  <p className="text-on-surface line-clamp-1">{def.preview || def.question_id}</p>
                  <p className="text-[11px] text-status-danger font-medium">{def.issues.join(' · ')}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
