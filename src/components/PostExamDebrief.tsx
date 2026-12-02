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
}) => {
  const navigate = useNavigate();

  const scoreDelta = previousResult ? currentResult.total_score - previousResult.total_score : 0;
  const twkDelta = previousResult ? currentResult.score_twk - previousResult.score_twk : 0;
  const tiuDelta = previousResult ? currentResult.score_tiu - previousResult.score_tiu : 0;
  const tkpDelta = previousResult ? currentResult.score_tkp - previousResult.score_tkp : 0;

  const totalQuestions = currentResult.total_questions || 110;
  const avgSeconds = Math.round(currentResult.time_spent_seconds / Math.max(1, totalQuestions));
  const timeMinutes = Math.round(currentResult.time_spent_seconds / 60);

  const isPassed = currentResult.is_passed;
  const twkPassed = currentResult.score_twk >= 65;
  const tiuPassed = currentResult.score_tiu >= 80;
  const tkpPassed = currentResult.score_tkp >= 166;

  const improvements: string[] = [];
  const declines: string[] = [];

  if (previousResult) {
    if (twkDelta > 0) improvements.push(`TWK naik +${twkDelta} (${previousResult.score_twk} → ${currentResult.score_twk})`);
    else if (twkDelta < 0) declines.push(`TWK turun ${twkDelta} (${previousResult.score_twk} → ${currentResult.score_twk})`);

    if (tiuDelta > 0) improvements.push(`TIU naik +${tiuDelta} (${previousResult.score_tiu} → ${currentResult.score_tiu})`);
    else if (tiuDelta < 0) declines.push(`TIU turun ${tiuDelta} (${previousResult.score_tiu} → ${currentResult.score_tiu})`);

    if (tkpDelta > 0) improvements.push(`TKP naik +${tkpDelta} (${previousResult.score_tkp} → ${currentResult.score_tkp})`);
    else if (tkpDelta < 0) declines.push(`TKP turun ${tkpDelta} (${previousResult.score_tkp} → ${currentResult.score_tkp})`);
  }

  const antiCheat = currentResult.breakdown?.anticheat;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#12304D]/65 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
      <div className="bg-surface-container-lowest border border-surface-border rounded-3xl shadow-ticket max-w-2xl w-full p-4 sm:p-8 my-6 space-y-5">
        {/* Header Debrief */}
        <div className="text-center pb-5 border-b border-surface-border space-y-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold border ${
              isPassed
                ? 'bg-tkp-soft text-tkp border-tkp/30'
                : 'bg-twk-soft text-status-danger border-status-danger/25'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">
              {isPassed ? 'check_circle' : 'cancel'}
            </span>
            <span>{isPassed ? 'MEMENUHI PASSING GRADE BKN' : 'BELUM MEMENUHI PASSING GRADE'}</span>
          </span>

          <h3 className="text-4xl sm:text-5xl font-extrabold text-on-surface tabular-nums">
            {currentResult.total_score}{' '}
            <span className="text-lg text-muted-text font-medium">/ {totalQuestions * 5}</span>
          </h3>
          <p className="text-xs text-secondary">
            {currentResult.package_title} · Waktu: {timeMinutes} menit ({avgSeconds} detik/soal)
          </p>
        </div>

        {/* Subtest Score Cards */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'TWK', pg: 65, score: currentResult.score_twk, passed: twkPassed, delta: twkDelta, chip: 'bg-twk-soft text-twk' },
            { label: 'TIU', pg: 80, score: currentResult.score_tiu, passed: tiuPassed, delta: tiuDelta, chip: 'bg-tiu-soft text-tiu' },
            { label: 'TKP', pg: 166, score: currentResult.score_tkp, passed: tkpPassed, delta: tkpDelta, chip: 'bg-tkp-soft text-tkp' },
          ].map((item) => (
            <div key={item.label} className="p-3.5 bg-surface-container-low border border-surface-border rounded-2xl text-center space-y-1">
              <span className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-bold ${item.chip}`}>
                {item.label} (PG {item.pg})
              </span>
              <span className="text-2xl font-extrabold text-on-surface block tabular-nums">
                {item.score}
              </span>
              <span className={`text-[11px] font-bold tabular-nums block ${item.passed ? 'text-tkp' : 'text-status-danger'}`}>
                {item.passed ? `Lolos (+${item.score - item.pg})` : `Kurang ${item.pg - item.score}`}
              </span>
              {previousResult && item.delta !== 0 && (
                <span className={`block text-[10px] font-bold tabular-nums ${item.delta > 0 ? 'text-tkp' : 'text-status-danger'}`}>
                  {item.delta > 0 ? `▲ +${item.delta}` : `▼ ${item.delta}`}
                </span>
              )}
            </div>
          ))}
        </div>

        {/* Comparison */}
        {previousResult && (
          <div className="p-4 bg-surface-container-low border border-surface-border rounded-2xl space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-on-surface uppercase tracking-wider">Perbandingan Simulasi Sebelumnya</span>
              <span className={`font-bold tabular-nums ${scoreDelta >= 0 ? 'text-tkp' : 'text-status-danger'}`}>
                {scoreDelta >= 0 ? `+${scoreDelta}` : scoreDelta} Poin
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {improvements.length > 0 && (
                <div className="p-3 bg-tkp-soft/60 border border-tkp/20 rounded-xl space-y-1">
                  <span className="text-[10.5px] font-bold text-tkp block">PENINGKATAN</span>
                  {improvements.map((imp, idx) => (
                    <p key={idx} className="text-on-surface-variant text-[11.5px]">• {imp}</p>
                  ))}
                </div>
              )}
              {declines.length > 0 && (
                <div className="p-3 bg-twk-soft/60 border border-twk/20 rounded-xl space-y-1">
                  <span className="text-[10.5px] font-bold text-status-danger block">PERLU EVALUASI</span>
                  {declines.map((dec, idx) => (
                    <p key={idx} className="text-on-surface-variant text-[11.5px]">• {dec}</p>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Weak Subtopics */}
        {currentResult.breakdown?.weak_subtopics && currentResult.breakdown.weak_subtopics.length > 0 && (
          <div className="p-4 bg-surface-container-low border border-surface-border rounded-2xl space-y-2.5">
            <h4 className="text-xs font-bold text-on-surface uppercase tracking-wider">
              Subtopik Perlu Perhatian
            </h4>
            <div className="space-y-2">
              {currentResult.breakdown.weak_subtopics.slice(0, 3).map((st, idx) => (
                <div
                  key={idx}
                  className="flex justify-between text-xs items-center bg-surface-container-lowest px-3.5 py-2.5 rounded-xl border border-surface-border"
                >
                  <span className="font-semibold text-on-surface">{st.category} — {st.name}</span>
                  <span className="font-bold text-sun tabular-nums">{st.accuracy}% akurasi</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Anti-Cheat Integrity Summary */}
        {antiCheat && (
          <div
            className={`p-4 rounded-2xl border space-y-2.5 text-xs ${
              antiCheat.verified
                ? 'bg-tkp-soft/60 border-tkp/25'
                : antiCheat.mode === 'FLEXIBLE'
                ? 'bg-surface-container-low border-surface-border'
                : 'bg-twk-soft/60 border-status-danger/25'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-on-surface">
                <span
                  className={`material-symbols-outlined text-[18px] ${
                    antiCheat.verified
                      ? 'text-tkp'
                      : antiCheat.mode === 'FLEXIBLE'
                      ? 'text-sky-brand'
                      : 'text-status-danger'
                  }`}
                >
                  {antiCheat.verified ? 'verified_user' : antiCheat.mode === 'FLEXIBLE' ? 'pause_circle' : 'gpp_bad'}
                </span>
                <span>
                  {antiCheat.verified
                    ? 'Skor Terverifikasi Masuk Leaderboard'
                    : antiCheat.mode === 'FLEXIBLE'
                    ? 'Mode Latihan Fleksibel (Riwayat Pribadi)'
                    : 'Tidak Memenuhi Verifikasi Anti-Cheat Leaderboard'}
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-surface-container-lowest border border-surface-border font-bold text-[11px] tabular-nums">
                Integritas {antiCheat.integrityScore}%
              </span>
            </div>

            <div className="flex flex-wrap gap-3 text-[11px] text-secondary tabular-nums">
              <span>Pindah Tab: <b className="text-on-surface">{antiCheat.tabSwitchCount}x</b></span>
              <span>Keluar Layar Penuh: <b className="text-on-surface">{antiCheat.fullscreenExitCount}x</b></span>
              <span>Jeda: <b className="text-on-surface">{antiCheat.pauseCount}x</b></span>
              <span>Kecepatan: <b className="text-on-surface">{antiCheat.avgSecondsPerQuestion} dtk/soal</b></span>
            </div>

            {antiCheat.disqualifiedReasons.length > 0 && (
              <ul className="space-y-0.5 text-[11px] text-status-danger font-medium list-disc pl-4">
                {antiCheat.disqualifiedReasons.map((reason, idx) => (
                  <li key={idx}>{reason}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-surface-border">
          {currentResult.wrong_count && currentResult.wrong_count > 0 ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate('/mistake-bank');
              }}
              className="btn-secondary w-full sm:w-auto text-xs py-2.5 px-4 border-twk/30 text-twk hover:bg-twk-soft"
            >
              <span className="material-symbols-outlined text-[16px]">assignment_late</span>
              <span>Bedah {currentResult.wrong_count} Soal di Mistake Bank</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate('/riwayat-ujian');
              }}
              className="btn-secondary w-full sm:w-auto py-2.5 px-4 text-xs"
            >
              Lihat Riwayat &amp; Pembahasan
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn-primary w-full sm:w-auto py-2.5 px-5 text-xs"
            >
              Selesai &amp; Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
