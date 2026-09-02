import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ExamResult } from '../types';

interface PostExamDebriefProps {
  currentResult: ExamResult;
  previousResult?: ExamResult | null;
  onClose: () => void;
  onLaunchRemedial: () => void;
}

export const PostExamDebrief: React.FC<PostExamDebriefProps> = ({
  currentResult,
  previousResult,
  onClose,
  onLaunchRemedial,
}) => {
  const navigate = useNavigate();

  // 1. Calculate Deltas vs Previous Result
  const scoreDelta = previousResult ? currentResult.total_score - previousResult.total_score : 0;
  const twkDelta = previousResult ? currentResult.score_twk - previousResult.score_twk : 0;
  const tiuDelta = previousResult ? currentResult.score_tiu - previousResult.score_tiu : 0;
  const tkpDelta = previousResult ? currentResult.score_tkp - previousResult.score_tkp : 0;

  // 2. Time Pacing
  const totalQuestions = currentResult.total_questions || 110;
  const avgSeconds = Math.round(currentResult.time_spent_seconds / totalQuestions);
  const timeMinutes = Math.round(currentResult.time_spent_seconds / 60);

  // 3. Status Badges
  const isPassed = currentResult.is_passed;
  const twkPassed = currentResult.score_twk >= 65;
  const tiuPassed = currentResult.score_tiu >= 80;
  const tkpPassed = currentResult.score_tkp >= 166;

  // 4. Improvements & Declines
  const improvements: string[] = [];
  const declines: string[] = [];

  if (previousResult) {
    if (twkDelta > 0) improvements.push(`TWK naik +${twkDelta} poin (${previousResult.score_twk} ➔ ${currentResult.score_twk})`);
    else if (twkDelta < 0) declines.push(`TWK turun ${twkDelta} poin (${previousResult.score_twk} ➔ ${currentResult.score_twk})`);

    if (tiuDelta > 0) improvements.push(`TIU naik +${tiuDelta} poin (${previousResult.score_tiu} ➔ ${currentResult.score_tiu})`);
    else if (tiuDelta < 0) declines.push(`TIU turun ${tiuDelta} poin (${previousResult.score_tiu} ➔ ${currentResult.score_tiu})`);

    if (tkpDelta > 0) improvements.push(`TKP naik +${tkpDelta} poin (${previousResult.score_tkp} ➔ ${currentResult.score_tkp})`);
    else if (tkpDelta < 0) declines.push(`TKP turun ${tkpDelta} poin (${previousResult.score_tkp} ➔ ${currentResult.score_tkp})`);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto">
      <div className="bg-surface-container-lowest border border-surface-border rounded-2xl max-w-2xl w-full p-6 shadow-2xl my-8 space-y-6 animate-in zoom-in-95 duration-200">
        {/* Header Debrief */}
        <div className="text-center pb-4 border-b border-surface-border">
          <span
            className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase mb-2 ${
              isPassed ? 'bg-green-100 text-status-success border border-green-300' : 'bg-red-100 text-status-danger border border-red-300'
            }`}
          >
            {isPassed ? '✓ MEMENUHI PASSING GRADE BKN' : '✗ BELUM MEMENUHI PASSING GRADE'}
          </span>
          <h3 className="font-display-lg text-3xl md:text-4xl font-extrabold text-on-surface">
            {currentResult.total_score}{' '}
            <span className="text-base text-secondary font-normal font-data-mono">
              / {totalQuestions * 5}
            </span>
          </h3>
          <p className="text-xs text-secondary mt-1">
            {currentResult.package_title} · Waktu Pengerjaan: {timeMinutes} menit ({avgSeconds}s / butir)
          </p>
        </div>

        {/* Subtest Score Cards with Official BKN Thresholds */}
        <div className="grid grid-cols-3 gap-3">
          {/* TWK */}
          <div className="p-3 bg-surface-container-low border border-surface-border rounded-xl text-center">
            <span className="block text-[11px] font-bold text-secondary font-label-caps">TWK (PG: 65)</span>
            <span className="font-data-mono text-2xl font-bold text-on-surface block">
              {currentResult.score_twk}
            </span>
            <span className={`text-[10px] font-bold ${twkPassed ? 'text-status-success' : 'text-status-danger'}`}>
              {twkPassed ? `Lolos (+${currentResult.score_twk - 65})` : `Gagal (${currentResult.score_twk - 65})`}
            </span>
            {previousResult && twkDelta !== 0 && (
              <span className={`block text-[9px] font-data-mono font-bold mt-0.5 ${twkDelta > 0 ? 'text-status-success' : 'text-status-danger'}`}>
                {twkDelta > 0 ? `▲ +${twkDelta}` : `▼ ${twkDelta}`}
              </span>
            )}
          </div>

          {/* TIU */}
          <div className="p-3 bg-surface-container-low border border-surface-border rounded-xl text-center">
            <span className="block text-[11px] font-bold text-secondary font-label-caps">TIU (PG: 80)</span>
            <span className="font-data-mono text-2xl font-bold text-on-surface block">
              {currentResult.score_tiu}
            </span>
            <span className={`text-[10px] font-bold ${tiuPassed ? 'text-status-success' : 'text-status-danger'}`}>
              {tiuPassed ? `Lolos (+${currentResult.score_tiu - 80})` : `Gagal (${currentResult.score_tiu - 80})`}
            </span>
            {previousResult && tiuDelta !== 0 && (
              <span className={`block text-[9px] font-data-mono font-bold mt-0.5 ${tiuDelta > 0 ? 'text-status-success' : 'text-status-danger'}`}>
                {tiuDelta > 0 ? `▲ +${tiuDelta}` : `▼ ${tiuDelta}`}
              </span>
            )}
          </div>

          {/* TKP */}
          <div className="p-3 bg-surface-container-low border border-surface-border rounded-xl text-center">
            <span className="block text-[11px] font-bold text-secondary font-label-caps">TKP (PG: 166)</span>
            <span className="font-data-mono text-2xl font-bold text-on-surface block">
              {currentResult.score_tkp}
            </span>
            <span className={`text-[10px] font-bold ${tkpPassed ? 'text-status-success' : 'text-status-danger'}`}>
              {tkpPassed ? `Lolos (+${currentResult.score_tkp - 166})` : `Gagal (${currentResult.score_tkp - 166})`}
            </span>
            {previousResult && tkpDelta !== 0 && (
              <span className={`block text-[9px] font-data-mono font-bold mt-0.5 ${tkpDelta > 0 ? 'text-status-success' : 'text-status-danger'}`}>
                {tkpDelta > 0 ? `▲ +${tkpDelta}` : `▼ ${tkpDelta}`}
              </span>
            )}
          </div>
        </div>

        {/* Comparison vs Previous Simulation */}
        {previousResult && (
          <div className="p-4 bg-surface-container-low border border-surface-border rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-on-surface font-label-caps uppercase">
                KOMPARASI DENGAN SIMULASI SEBELUMNYA
              </span>
              <span className={`font-data-mono text-xs font-bold ${scoreDelta >= 0 ? 'text-status-success' : 'text-status-danger'}`}>
                {scoreDelta >= 0 ? `+${scoreDelta}` : scoreDelta} Poin Total
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {improvements.length > 0 && (
                <div className="p-2.5 bg-green-50/50 dark:bg-green-950/20 border border-green-200 dark:border-green-800/30 rounded-lg space-y-1">
                  <span className="text-[10px] font-bold text-status-success block">📈 PENINGKATAN</span>
                  {improvements.map((imp, idx) => (
                    <p key={idx} className="text-secondary text-[11px]">• {imp}</p>
                  ))}
                </div>
              )}
              {declines.length > 0 && (
                <div className="p-2.5 bg-red-50/50 dark:bg-red-950/20 border border-red-200 dark:border-red-800/30 rounded-lg space-y-1">
                  <span className="text-[10px] font-bold text-status-danger block">📉 PERLU EVALUASI</span>
                  {declines.map((dec, idx) => (
                    <p key={idx} className="text-secondary text-[11px]">• {dec}</p>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Top Topic to Improve */}
        {currentResult.breakdown?.weak_subtopics && currentResult.breakdown.weak_subtopics.length > 0 && (
          <div className="p-4 bg-surface-container-low border border-surface-border rounded-xl space-y-2">
            <h4 className="font-headline-sm text-xs font-bold text-on-surface uppercase tracking-wider font-label-caps">
              PEMETAAN SUBTOPIK LEMAH (OTOMATIS MASUK MISTAKE BANK)
            </h4>
            <div className="space-y-1.5">
              {currentResult.breakdown.weak_subtopics.slice(0, 3).map((st, idx) => (
                <div
                  key={idx}
                  className="flex justify-between text-xs items-center bg-surface-container-lowest p-2.5 rounded-lg border border-surface-border"
                >
                  <span className="font-semibold text-on-surface">{st.category} — {st.name}</span>
                  <span className="font-data-mono font-bold text-status-warning">{st.accuracy}% akurasi</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-surface-border">
          {currentResult.wrong_count && currentResult.wrong_count > 0 ? (
            <button
              onClick={() => {
                onClose();
                navigate('/mistake-bank');
              }}
              className="px-4 py-2.5 bg-purple-600 text-white font-bold text-xs rounded-xl hover:bg-purple-700 flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">assignment_late</span>
              <span>Bedah {currentResult.wrong_count} Soal di Mistake Bank</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onClose();
                navigate('/riwayat-ujian');
              }}
              className="px-4 py-2 border border-surface-border rounded-xl text-xs font-bold hover:bg-surface-container cursor-pointer"
            >
              Lihat Riwayat
            </button>
            <button
              onClick={() => {
                onClose();
                navigate('/');
              }}
              className="px-5 py-2.5 bg-primary text-on-primary rounded-xl text-xs font-bold hover:bg-surface-tint shadow-sm cursor-pointer"
            >
              Kembali ke Dashboard
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
