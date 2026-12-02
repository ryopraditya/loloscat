import React, { useState } from 'react';

interface PassingGradeCalculatorProps {
  initialTwk?: number;
  initialTiu?: number;
  initialTkp?: number;
}

const MAX_TWK = 150;
const MAX_TIU = 175;
const MAX_TKP = 225;

type Pathway2026 = 'UMUM' | 'CUMLAUDE_DIASPORA' | 'DISABILITAS_PAPUA';

const PATHWAY_CONFIG: Record<
  Pathway2026,
  {
    label: string;
    shortLabel: string;
    minTotal: number;
    minTwk: number | null;
    minTiu: number;
    minTkp: number | null;
    note: string;
  }
> = {
  UMUM: {
    label: 'Kebutuhan Umum',
    shortLabel: 'Umum',
    minTotal: 311,
    minTwk: 65,
    minTiu: 80,
    minTkp: 166,
    note: 'Wajib memenuhi ambang batas masing-masing subtes: TWK ≥ 65, TIU ≥ 80, dan TKP ≥ 166 (total min. 311).',
  },
  CUMLAUDE_DIASPORA: {
    label: 'Cumlaude & Diaspora',
    shortLabel: 'Cumlaude / Diaspora',
    minTotal: 311,
    minTwk: null,
    minTiu: 85,
    minTkp: null,
    note: 'Nilai kumulatif SKD minimal 311 dengan nilai TIU minimal 85 (tanpa batas minimal terpisah TWK & TKP).',
  },
  DISABILITAS_PAPUA: {
    label: 'Disabilitas & Putra/Putri Papua',
    shortLabel: 'Disabilitas / Papua',
    minTotal: 286,
    minTwk: null,
    minTiu: 60,
    minTkp: null,
    note: 'Nilai kumulatif SKD minimal 286 dengan nilai TIU minimal 60 (jalur Putra/Putri Kalimantan ditiadakan di 2026).',
  },
};

export const PassingGradeCalculator: React.FC<PassingGradeCalculatorProps> = ({
  initialTwk = 80,
  initialTiu = 90,
  initialTkp = 162,
}) => {
  const [pathway, setPathway] = useState<Pathway2026>('UMUM');
  const [twk, setTwk] = useState<number>(initialTwk);
  const [tiu, setTiu] = useState<number>(initialTiu);
  const [tkp, setTkp] = useState<number>(initialTkp);

  const cfg = PATHWAY_CONFIG[pathway];
  const totalScore = twk + tiu + tkp;
  const totalPass = totalScore >= cfg.minTotal;
  const twkPass = cfg.minTwk === null ? true : twk >= cfg.minTwk;
  const tiuPass = tiu >= cfg.minTiu;
  const tkpPass = cfg.minTkp === null ? true : tkp >= cfg.minTkp;
  const allPassed = totalPass && twkPass && tiuPass && tkpPass;

  const clamp = (val: number, max: number) => Math.max(0, Math.min(max, Number.isNaN(val) ? 0 : val));

  const subtests = [
    {
      key: 'TWK',
      label: 'TWK (Wawasan Kebangsaan)',
      value: twk,
      setValue: (v: number) => setTwk(clamp(v, MAX_TWK)),
      max: MAX_TWK,
      pg: cfg.minTwk,
      step: 5,
      passed: twkPass,
      barColor: 'bg-twk',
      chipClass: 'bg-twk-soft text-twk',
    },
    {
      key: 'TIU',
      label: 'TIU (Inteligensia Umum)',
      value: tiu,
      setValue: (v: number) => setTiu(clamp(v, MAX_TIU)),
      max: MAX_TIU,
      pg: cfg.minTiu,
      step: 5,
      passed: tiuPass,
      barColor: 'bg-tiu',
      chipClass: 'bg-tiu-soft text-tiu',
    },
    {
      key: 'TKP',
      label: 'TKP (Karakteristik Pribadi)',
      value: tkp,
      setValue: (v: number) => setTkp(clamp(v, MAX_TKP)),
      max: MAX_TKP,
      pg: cfg.minTkp,
      step: 1,
      passed: tkpPass,
      barColor: 'bg-tkp',
      chipClass: 'bg-tkp-soft text-tkp',
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
      {/* Left: Inputs & Sliders */}
      <div className="lg:col-span-6 space-y-5">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container text-accent-strong text-xs font-semibold border border-surface-border">
            <span className="material-symbols-outlined text-[15px]">calculate</span>
            <span>Kalkulator Passing Grade · KepmenPANRB 674/2026</span>
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-on-surface leading-tight">
            Cek peluang lolos <span className="text-sky-brand">SKD CPNS 2026</span>
          </h2>
          <p className="text-sm text-secondary leading-relaxed">
            Pilih jalur kebutuhan dan atur target nilai TWK, TIU, dan TKP untuk melihat status kelulusan resmi Lampiran II KepmenPANRB 674/2026.
          </p>
        </div>

        {/* 2026 Pathway Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {(Object.keys(PATHWAY_CONFIG) as Pathway2026[]).map((key) => {
            const active = pathway === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setPathway(key)}
                className={`px-3 py-2 rounded-xl text-left border text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'border-sky-brand bg-tiu-soft text-sky-brand-dark shadow-subtle'
                    : 'border-surface-border bg-surface-container-low text-on-surface-variant hover:border-sky-brand/40'
                }`}
              >
                {PATHWAY_CONFIG[key].shortLabel}
              </button>
            );
          })}
        </div>

        <div className="space-y-4">
          {subtests.map((item) => (
            <div
              key={item.key}
              className="p-4 rounded-2xl bg-surface-container-low border border-surface-border space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-0.5 rounded-md text-xs font-bold ${item.chipClass}`}>
                    {item.key}
                  </span>
                  <span className="text-xs sm:text-[13px] font-medium text-on-surface-variant">
                    {item.pg !== null ? (
                      <>
                        PG Minimal: <b className="tabular-nums">{item.pg}</b>
                      </>
                    ) : (
                      <span>Tanpa batas subtes terpisah</span>
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={0}
                    max={item.max}
                    step={item.step}
                    value={item.value}
                    onChange={(e) => item.setValue(parseInt(e.target.value, 10))}
                    aria-label={`Skor ${item.key}`}
                    className="w-16 px-2.5 py-1 text-right font-bold text-sm tabular-nums bg-surface-container-lowest border border-surface-border rounded-lg text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <span className="text-xs text-muted-text tabular-nums">/ {item.max}</span>
                </div>
              </div>

              <input
                type="range"
                min={0}
                max={item.max}
                step={item.step}
                value={item.value}
                onChange={(e) => item.setValue(parseInt(e.target.value, 10))}
                className="w-full accent-[#1F84E0] cursor-pointer"
                aria-label={`Slider skor ${item.key}`}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Right: Live Result Card */}
      <div className="lg:col-span-6">
        <div className="card-academic p-6 sm:p-7 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-surface-border pb-5">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-text block">
                Estimasi Skor Total SKD ({cfg.label})
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-4xl sm:text-5xl font-extrabold text-on-surface tabular-nums">
                  {totalScore}
                </span>
                <span className="text-base font-medium text-muted-text tabular-nums">
                  / 550 <span className="text-xs">(Min. {cfg.minTotal})</span>
                </span>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border ${
                allPassed
                  ? 'bg-tkp-soft text-tkp border-tkp/30'
                  : 'bg-twk-soft text-status-danger border-status-danger/25'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">
                {allPassed ? 'check_circle' : 'cancel'}
              </span>
              <span>{allPassed ? 'Lolos Passing Grade' : 'Belum Lolos'}</span>
            </span>
          </div>

          {/* Subtest Threshold Bars */}
          <div className="space-y-4">
            {subtests.map((item) => {
              const pct = Math.min(100, Math.round((item.value / item.max) * 100));
              const pgPct = item.pg !== null ? Math.round((item.pg / item.max) * 100) : null;
              const diff = item.pg !== null ? item.value - item.pg : 0;

              return (
                <div key={item.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-on-surface">
                      {item.key}{' '}
                      <span className="font-normal text-secondary tabular-nums">
                        ({item.value} / {item.max})
                      </span>
                    </span>
                    {item.pg !== null ? (
                      <span
                        className={`px-2 py-0.5 rounded-md font-bold text-[11px] tabular-nums ${
                          item.passed ? 'bg-tkp-soft text-tkp' : 'bg-twk-soft text-status-danger'
                        }`}
                      >
                        {item.passed ? `LOLOS (+${diff})` : `KURANG ${Math.abs(diff)}`}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-md font-semibold text-[11px] bg-surface-container text-secondary">
                        Akumulatif ke Total ({cfg.minTotal})
                      </span>
                    )}
                  </div>

                  <div className="relative h-3 bg-surface-container-low rounded-full overflow-hidden border border-surface-border">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${item.barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                    {pgPct !== null && (
                      <div
                        className="absolute top-0 bottom-0 w-1 bg-sun"
                        style={{ left: `${pgPct}%` }}
                        title={`Ambang batas ${item.key}: ${item.pg}`}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-2 text-[11.5px] text-secondary bg-surface-container-low px-3.5 py-2.5 rounded-xl border border-surface-border">
            <p className="leading-relaxed">{cfg.note}</p>
            <div className="flex items-center justify-between pt-1 border-t border-surface-border/60">
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 rounded-xs bg-sun" />
                <span>Garis kuning = batas minimal subtes BKN</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setPathway('UMUM');
                  setTwk(80);
                  setTiu(90);
                  setTkp(162);
                }}
                className="text-sky-brand font-semibold hover:underline cursor-pointer shrink-0 ml-2"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
