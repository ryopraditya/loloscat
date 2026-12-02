import React from 'react';
import { DuelPlayer, DuelRound } from '../../types';
import { getMMRTier } from '../../lib/duelEngine';
import { MarkdownRenderer } from '../MarkdownRenderer';

interface DuelResultsModalProps {
  player1: DuelPlayer;
  player2: DuelPlayer;
  rounds: DuelRound[];
  userMMR: number;
  onRematch: () => void;
  onBackToLobby: () => void;
}

export const DuelResultsModal: React.FC<DuelResultsModalProps> = ({
  player1,
  player2,
  rounds,
  userMMR,
  onRematch,
  onBackToLobby,
}) => {
  const isWinner = player1.score > player2.score;
  const isDraw = player1.score === player2.score;
  const isLoser = player1.score < player2.score;

  const mmrChange = isWinner ? 25 : isDraw ? 5 : -18;
  const newMMR = Math.max(100, userMMR + mmrChange);
  const newTier = getMMRTier(newMMR);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div 
        className="bg-surface-container-lowest text-on-surface border border-surface-border rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Result Header Banner */}
        <div className="text-center space-y-2">
          <div
            className={`inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-1 shadow-subtle ${
              isWinner
                ? 'bg-tkp-soft text-tkp'
                : isDraw
                ? 'bg-sun-soft text-[#5A3A00]'
                : 'bg-twk-soft text-status-danger'
            }`}
          >
            <span className="material-symbols-outlined text-[34px]">
              {isWinner ? 'emoji_events' : isDraw ? 'handshake' : 'sentiment_dissatisfied'}
            </span>
          </div>
          <h2
            className={`font-display-lg text-2xl sm:text-3xl font-extrabold ${
              isWinner
                ? 'text-status-success'
                : isDraw
                ? 'text-amber-500'
                : 'text-status-danger'
            }`}
          >
            {isWinner ? 'KEMENANGAN MUTLAK!' : isDraw ? 'HASIL IMBANG!' : 'PERJUANGAN TANGGUH!'}
          </h2>
          <p className="text-xs sm:text-sm text-secondary">
            {isWinner
              ? 'Selamat! Ketepatan dan kecepatan Anda unggul atas lawan.'
              : isDraw
              ? 'Pertandingan sangat sengit dengan skor identik!'
              : 'Jangan berkecil hati, evaluasi kesalahan dan coba lagi!'}
          </p>
        </div>

        {/* MMR & Score Summary Cards */}
        <div className="grid grid-cols-2 gap-4">
          {/* Player 1 Card */}
          <div className={`p-4 rounded-xl border ${isWinner ? 'border-status-success bg-green-50/50 dark:bg-green-950/20' : 'border-surface-border bg-surface-container-low'}`}>
            <div className="flex items-center gap-2.5 mb-2">
              <span className="w-9 h-9 rounded-xl bg-tiu-soft text-sky-brand flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">{player1.avatar}</span>
              </span>
              <div className="min-w-0">
                <span className="font-bold text-xs text-on-surface block truncate">{player1.name} (Anda)</span>
                <span className="text-[10px] text-secondary font-data-mono">Max Streak: {player1.maxStreak}x</span>
              </div>
            </div>
            <div className="flex items-baseline justify-between pt-2 border-t border-surface-border">
              <span className="text-xs text-secondary font-medium">Total Skor</span>
              <span className="font-data-mono text-xl font-black text-primary">{player1.score} pts</span>
            </div>
          </div>

          {/* Player 2 Card */}
          <div className={`p-4 rounded-xl border ${isLoser ? 'border-status-success bg-green-50/50 dark:bg-green-950/20' : 'border-surface-border bg-surface-container-low'}`}>
            <div className="flex items-center gap-2.5 mb-2">
              <span className="w-9 h-9 rounded-xl bg-surface-container text-on-surface-variant flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">{player2.avatar}</span>
              </span>
              <div className="min-w-0">
                <span className="font-bold text-xs text-on-surface block truncate">{player2.name}</span>
                <span className="text-[10px] text-secondary font-data-mono">Max Streak: {player2.maxStreak}x</span>
              </div>
            </div>
            <div className="flex items-baseline justify-between pt-2 border-t border-surface-border">
              <span className="text-xs text-secondary font-medium">Total Skor</span>
              <span className="font-data-mono text-xl font-black text-secondary">{player2.score} pts</span>
            </div>
          </div>
        </div>

        {/* MMR Rating Progress */}
        <div className="p-4 bg-surface-container-low rounded-xl border border-surface-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-sun-soft text-[#5A3A00] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]">{newTier.badge}</span>
            </span>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-secondary">Peringkat MMR Duel</span>
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs text-on-surface">{newTier.name}</span>
                <span className={`font-data-mono text-xs font-bold ${mmrChange >= 0 ? 'text-status-success' : 'text-status-danger'}`}>
                  {mmrChange >= 0 ? `+${mmrChange}` : mmrChange} MMR
                </span>
              </div>
            </div>
          </div>
          <span className="font-data-mono text-base font-black text-on-surface">{newMMR} pts</span>
        </div>

        {/* Detailed Question Review */}
        <div className="space-y-3">
          <h4 className="font-bold text-xs text-on-surface uppercase tracking-wider">
            Evaluasi Ronde ({rounds.length} Soal)
          </h4>
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {rounds.map((r, idx) => {
              const p1Ans = player1.answers[idx];
              const p2Ans = player2.answers[idx];
              const isP1Correct = p1Ans?.isCorrect;

              return (
                <div
                  key={idx}
                  className="p-3 bg-surface-container-lowest border border-surface-border rounded-xl flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 font-data-mono font-bold text-[11px] ${
                      isP1Correct ? 'bg-status-success text-white' : 'bg-status-danger text-white'
                    }`}>
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-on-surface font-medium max-w-xs sm:max-w-md">
                        {r.question.text}
                      </p>
                      <span className="text-[10px] text-secondary font-data-mono">
                        Kunci: <b>{r.question.correct_answer}</b> | Anda: <b>{p1Ans?.selected || p1Ans?.selectedKey || '-'}</b> ({p1Ans?.timeTaken !== undefined ? `${p1Ans.timeTaken}s` : (p1Ans?.timeMs ? `${(p1Ans.timeMs / 1000).toFixed(1)}s` : '-')})
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0 font-data-mono font-bold">
                    <span className={isP1Correct ? 'text-status-success' : 'text-status-danger'}>
                      +{p1Ans?.points !== undefined ? p1Ans.points : (p1Ans?.scoreGained || 0)} pts
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Modal Action Buttons */}
        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onBackToLobby}
            className="flex-1 py-3 border border-surface-border rounded-xl font-bold text-xs sm:text-sm text-on-surface hover:bg-surface-container transition-colors text-center"
          >
            Kembali ke Arena
          </button>
          <button
            type="button"
            onClick={onRematch}
            className="flex-1 py-3 bg-primary text-on-primary rounded-xl font-bold text-xs sm:text-sm hover:bg-surface-tint transition-all shadow-md shadow-primary/20 text-center flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">replay</span>
            <span>Tanding Lagi</span>
          </button>
        </div>
      </div>
    </div>
  );
};
