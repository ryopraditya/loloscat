import React, { useState } from 'react';

interface PassingGradeCalculatorProps {
  initialTwk?: number;
  initialTiu?: number;
  initialTkp?: number;
}

const MAX_TWK = 150;
const MAX_TIU = 175;
const MAX_TKP = 225;

const PG_TWK = 65;
const PG_TIU = 80;
const PG_TKP = 166;

export const PassingGradeCalculator: React.FC<PassingGradeCalculatorProps> = ({
  initialTwk = 80,
  initialTiu = 90,
  initialTkp = 162,
}) => {
  const [twk, setTwk] = useState<number>(initialTwk);
  const [tiu, setTiu] = useState<number>(initialTiu);
  const [tkp, setTkp] = useState<number>(initialTkp);

  const totalScore = twk + tiu + tkp;
  const twkPass = twk >= PG_TWK;
  const tiuPass = tiu >= PG_TIU;
  const tkpPass = tkp >= PG_TKP;
  const allPassed = twkPass && tiuPass && tkpPass;

  const clamp = (val: number, max: number) => Math.max(0, Math.min(max, Number.isNaN(val) ? 0 : val));

  const subtests = [
    {
      key: 'TWK',
      label: 'TWK (Wawasan Kebangsaan)',
      value: twk,
      setValue: (v: number) => setTwk(clamp(v, MAX_TWK)),
      max: MAX_TWK,
      pg: PG_TWK,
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
      pg: PG_TIU,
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
      pg: PG_TKP,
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
            <span>Kalkulator Passing Grade</span>
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-on-surface leading-tight">
            Cek peluang lolos <span className="text-sky-brand">SKD CPNS 2026</span>
          </h2>
          <p className="text-sm text-secondary leading-relaxed">
            Geser slider atau masukkan target nilai TWK, TIU, dan TKP untuk melihat status kelulusan sesuai ambang batas resmi BKN.
          </p>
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
                    PG Minimal: <b className="tabular-nums">{item.pg}</b>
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
                Estimasi Skor Total SKD
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-4xl sm:text-5xl font-extrabold text-on-surface tabular-nums">
                  {totalScore}
                </span>
                <span className="text-base font-medium text-muted-text tabular-nums">
                  / 550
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
              const pgPct = Math.round((item.pg / item.max) * 100);
              const diff = item.value - item.pg;

              return (
                <div key={item.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-on-surface">
                      {item.key}{' '}
                      <span className="font-normal text-secondary tabular-nums">
                        ({item.value} / {item.max})
                      </span>
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md font-bold text-[11px] tabular-nums ${
                        item.passed ? 'bg-tkp-soft text-tkp' : 'bg-twk-soft text-status-danger'
                      }`}
                    >
                      {item.passed ? `LOLOS (+${diff})` : `KURANG ${Math.abs(diff)}`}
                    </span>
                  </div>

                  <div className="relative h-3 bg-surface-container-low rounded-full overflow-hidden border border-surface-border">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${item.barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                    {/* Amber Passing Grade Marker */}
                    <div
                      className="absolute top-0 bottom-0 w-1 bg-sun"
                      style={{ left: `${pgPct}%` }}
                      title={`Ambang batas ${item.key}: ${item.pg}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[11.5px] text-secondary bg-surface-container-low px-3.5 py-2.5 rounded-xl border border-surface-border">
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-xs bg-sun" />
              <span>Garis kuning menandai batas minimal Passing Grade BKN</span>
            </span>
            <button
              type="button"
              onClick={() => {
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
  );
};
