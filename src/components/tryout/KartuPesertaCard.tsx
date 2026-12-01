import React from 'react';

interface KartuPesertaCardProps {
  title?: string;
  totalQuestions?: number;
  durationMinutes?: number;
  maxScore?: number;
  twkCount?: number;
  tiuCount?: number;
  tkpCount?: number;
  skbCount?: number;
  badgeText?: string;
}

export const KartuPesertaCard: React.FC<KartuPesertaCardProps> = ({
  title = 'Try Out SKD CPNS',
  totalQuestions = 110,
  durationMinutes = 100,
  maxScore = 550,
  twkCount = 30,
  tiuCount = 35,
  tkpCount = 45,
  skbCount = 0,
  badgeText = 'Sistem CAT',
}) => {
  const hrs = Math.floor(durationMinutes / 60);
  const mins = durationMinutes % 60;
  const formattedTimer = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:00`;

  const denom = Math.max(1, totalQuestions);
  const twkPct = Math.round((twkCount / denom) * 100);
  const tiuPct = Math.round((tiuCount / denom) * 100);
  const tkpPct = Math.round((tkpCount / denom) * 100);
  const skbPct = Math.round((skbCount / denom) * 100);

  return (
    <div className="bg-surface-container-lowest border border-surface-border rounded-2xl shadow-ticket overflow-hidden w-full max-w-[440px] mx-auto">
      {/* Blue Gradient Header */}
      <div className="bg-gradient-to-br from-[#5BB4FF] to-[#1F84E0] px-6 py-5 text-white flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/85 block">
            KARTU PESERTA
          </span>
          <h3 className="text-lg font-bold text-white leading-snug mt-0.5 truncate">
            {title}
          </h3>
        </div>
        <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-xs text-[11px] font-semibold text-white shrink-0 border border-white/25">
          {badgeText}
        </span>
      </div>

      {/* 2x2 Spec Grid */}
      <div className="px-6 pt-5 pb-4 grid grid-cols-2 gap-y-4 gap-x-6">
        <div>
          <span className="text-[11.5px] text-muted-text block">Jumlah soal</span>
          <span className="text-[15px] font-bold text-on-surface tabular-nums">
            {totalQuestions} butir
          </span>
        </div>
        <div>
          <span className="text-[11.5px] text-muted-text block">Durasi</span>
          <span className="text-[15px] font-bold text-on-surface tabular-nums">
            {durationMinutes} menit
          </span>
        </div>
        <div>
          <span className="text-[11.5px] text-muted-text block">Nilai maksimal</span>
          <span className="text-[15px] font-bold text-on-surface tabular-nums">
            {maxScore}
          </span>
        </div>
        <div>
          <span className="text-[11.5px] text-muted-text block">Hasil</span>
          <span className="text-[15px] font-bold text-on-surface">
            Langsung keluar
          </span>
        </div>
      </div>

      {/* Perforated Dashed Divider with Semicircular Notches */}
      <div className="relative flex items-center px-6 py-2">
        <div className="w-4 h-4 rounded-full bg-surface border border-surface-border -ml-8 shrink-0" />
        <div className="flex-1 border-t-2 border-dashed border-surface-border mx-2" />
        <div className="w-4 h-4 rounded-full bg-surface border border-surface-border -mr-8 shrink-0" />
      </div>

      {/* Proportion Bars */}
      <div className="px-6 py-4 space-y-3">
        {skbCount > 0 ? (
          <div className="flex items-center gap-3">
            <span className="w-12 text-center py-0.5 rounded-md bg-tiu-soft text-sky-brand-dark text-[11px] font-bold shrink-0">
              SKB
            </span>
            <div className="flex-1 h-2 bg-surface-container-low rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-brand rounded-full transition-all duration-500"
                style={{ width: `${Math.max(8, skbPct)}%` }}
              />
            </div>
            <span className="text-xs font-medium text-secondary tabular-nums w-14 text-right">
              {skbCount} soal
            </span>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <span className="w-12 text-center py-0.5 rounded-md bg-twk-soft text-twk text-[11px] font-bold shrink-0">
                TWK
              </span>
              <div className="flex-1 h-2 bg-surface-container-low rounded-full overflow-hidden">
                <div
                  className="h-full bg-twk rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(6, twkPct)}%` }}
                />
              </div>
              <span className="text-xs font-medium text-secondary tabular-nums w-14 text-right">
                {twkCount} soal
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="w-12 text-center py-0.5 rounded-md bg-tiu-soft text-tiu text-[11px] font-bold shrink-0">
                TIU
              </span>
              <div className="flex-1 h-2 bg-surface-container-low rounded-full overflow-hidden">
                <div
                  className="h-full bg-tiu rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(6, tiuPct)}%` }}
                />
              </div>
              <span className="text-xs font-medium text-secondary tabular-nums w-14 text-right">
                {tiuCount} soal
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="w-12 text-center py-0.5 rounded-md bg-tkp-soft text-tkp text-[11px] font-bold shrink-0">
                TKP
              </span>
              <div className="flex-1 h-2 bg-surface-container-low rounded-full overflow-hidden">
                <div
                  className="h-full bg-tkp rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(6, tkpPct)}%` }}
                />
              </div>
              <span className="text-xs font-medium text-secondary tabular-nums w-14 text-right">
                {tkpCount} soal
              </span>
            </div>
          </>
        )}
      </div>

      {/* Ticket Footer */}
      <div className="px-6 py-3.5 bg-surface-container-low border-t border-surface-border flex items-center justify-between text-xs">
        <span className="text-muted-text">
          Panjang bar = porsi soal dari {totalQuestions}
        </span>
        <span className="text-secondary">
          Timer <b className="text-sky-brand font-bold tabular-nums">{formattedTimer}</b>
        </span>
      </div>
    </div>
  );
};
