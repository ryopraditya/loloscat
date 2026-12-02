import React from 'react';
import { DuelPlayer, DuelRound, Question } from '../../types';
import { MarkdownRenderer } from '../MarkdownRenderer';

interface DuelGameBoardProps {
  currentRoundIndex: number;
  totalRounds: number;
  timeLeft: number;
  timePerRound: number;
  player1: DuelPlayer;
  player2: DuelPlayer;
  currentQuestion: Question;
  selectedKey: string | null;
  eliminatedKeys: string[];
  hasAnswered: boolean;
  onSelectAnswer: (key: string) => void;
  botStatusText?: string;
  roundFeedback?: {
    p1Gained: number;
    p2Gained: number;
    correctAnswer: string;
  } | null;
}

export const DuelGameBoard: React.FC<DuelGameBoardProps> = ({
  currentRoundIndex,
  totalRounds,
  timeLeft,
  timePerRound,
  player1,
  player2,
  currentQuestion,
  selectedKey,
  eliminatedKeys,
  hasAnswered,
  onSelectAnswer,
  botStatusText,
  roundFeedback,
}) => {
  const timePercent = Math.max(0, Math.min(100, (timeLeft / timePerRound) * 100));
  const isTimeCritical = timeLeft <= 5;

  return (
    <div className="space-y-4">
      {/* Top Combat Bar: Player 1 VS Player 2 */}
      <div className="grid grid-cols-12 gap-3 items-center bg-surface-container-lowest border border-surface-border p-4 rounded-2xl shadow-sm">
        {/* Player 1 (You) */}
        <div className="col-span-5 flex items-center gap-3">
          <div className="relative">
            <div className="w-12 h-12 rounded-2xl bg-tiu-soft border-2 border-primary text-sky-brand flex items-center justify-center shadow-xs">
              <span className="material-symbols-outlined text-[24px]">{player1.avatar}</span>
            </div>
            {player1.shieldActive && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-sky-brand text-white rounded-full flex items-center justify-center" title="Perisai Aktif">
                <span className="material-symbols-outlined text-[12px]">shield</span>
              </span>
            )}
            {player1.doubleScoreActive && (
              <span className="absolute -bottom-1.5 -right-1.5 bg-sun text-[#5A3A00] px-1 rounded-full text-[9px] font-bold" title="2x Poin">
                2x
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-xs sm:text-sm text-on-surface truncate block">
                {player1.name}
              </span>
              <span className="text-[10px] bg-primary/10 text-primary font-bold px-1.5 py-0.2 rounded shrink-0">
                ANDA
              </span>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="font-data-mono text-sm sm:text-base font-extrabold text-primary tabular-nums">
                {player1.score} pts
              </span>
              {player1.streak >= 2 && (
                <span className="text-[11px] font-bold text-sun inline-flex items-center gap-0.5">
                  <span className="material-symbols-outlined text-[14px]">local_fire_department</span>
                  {player1.streak}x
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Center Timer & Round Info */}
        <div className="col-span-2 text-center flex flex-col items-center justify-center">
          <span className="text-[10px] font-bold uppercase tracking-wider text-secondary">
            Ronde {currentRoundIndex + 1}/{totalRounds}
          </span>
          <div
            className={`font-data-mono font-black text-xl sm:text-2xl mt-0.5 transition-all tabular-nums ${
              isTimeCritical ? 'text-status-danger animate-pulse scale-110' : 'text-on-surface'
            }`}
          >
            {timeLeft}s
          </div>
        </div>

        {/* Player 2 (Opponent) */}
        <div className="col-span-5 flex items-center justify-end gap-3 text-right">
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-end gap-1.5">
              <span className="font-bold text-xs sm:text-sm text-on-surface truncate block">
                {player2.name}
              </span>
              {player2.isBot && (
                <span className="text-[10px] bg-secondary/10 text-secondary font-bold px-1.5 py-0.2 rounded shrink-0">
                  BOT
                </span>
              )}
            </div>
            <div className="flex items-center justify-end gap-2 mt-0.5">
              {player2.streak >= 2 && (
                <span className="text-[11px] font-bold text-sun inline-flex items-center gap-0.5">
                  <span className="material-symbols-outlined text-[14px]">local_fire_department</span>
                  {player2.streak}x
                </span>
              )}
              <span className="font-data-mono text-sm sm:text-base font-extrabold text-secondary tabular-nums">
                {player2.score} pts
              </span>
            </div>
          </div>
          <div className="relative">
            <div className="w-12 h-12 rounded-2xl bg-surface-container border-2 border-surface-border text-on-surface-variant flex items-center justify-center shadow-xs">
              <span className="material-symbols-outlined text-[24px]">{player2.avatar}</span>
            </div>
            {player2.shieldActive && (
              <span className="absolute -top-1.5 -left-1.5 w-5 h-5 bg-sky-brand text-white rounded-full flex items-center justify-center" title="Perisai Lawan Aktif">
                <span className="material-symbols-outlined text-[12px]">shield</span>
              </span>
            )}
            {player2.isFrozen && (
              <span className="absolute -bottom-1.5 -left-1.5 w-5 h-5 bg-cyan-500 text-white rounded-full flex items-center justify-center animate-spin" title="Lawan Terbekukan">
                <span className="material-symbols-outlined text-[12px]">ac_unit</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Timer Bar */}
      <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${
            isTimeCritical ? 'bg-status-danger' : 'bg-primary'
          }`}
          style={{ width: `${timePercent}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="card-util p-6 bg-surface-container-lowest border border-surface-border rounded-2xl space-y-4 shadow-sm">
        {/* Category & Subtopic Badges */}
        <div className="flex items-center justify-between gap-2 border-b border-surface-border pb-3">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-primary text-on-primary font-label-caps">
              {currentQuestion.category}
            </span>
            {currentQuestion.subtopic && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-surface-container text-on-surface border border-surface-border">
                {currentQuestion.subtopic}
              </span>
            )}
          </div>

          {botStatusText && (
            <span className="text-[11px] font-data-mono text-secondary flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
              <span>{botStatusText}</span>
            </span>
          )}
        </div>

        {/* Question Text */}
        <div className="text-sm sm:text-base leading-relaxed text-on-surface font-medium">
          <MarkdownRenderer content={currentQuestion.text} />
        </div>

        {/* Question Image if any */}
        {currentQuestion.image_url && (
          <div className="rounded-xl overflow-hidden border border-surface-border max-h-60 flex items-center justify-center bg-black/5 p-2">
            <img
              src={currentQuestion.image_url}
              alt="Ilustrasi Soal"
              className="max-h-56 object-contain rounded-lg"
            />
          </div>
        )}

        {/* Options List */}
        <div className="space-y-2.5 pt-2">
          {currentQuestion.options?.map((opt) => {
            const isEliminated = eliminatedKeys.includes(opt.key);
            const isSelected = selectedKey === opt.key;
            const isCorrect = roundFeedback && opt.key === roundFeedback.correctAnswer;
            const isWrongSelected = roundFeedback && isSelected && opt.key !== roundFeedback.correctAnswer;

            if (isEliminated) {
              return (
                <div
                  key={opt.key}
                  className="p-3.5 rounded-xl border border-surface-border bg-surface-container-low/50 opacity-30 cursor-not-allowed flex items-center gap-3 text-xs line-through"
                >
                  <span className="font-bold font-data-mono w-6 text-center">{opt.key}</span>
                  <span className="flex-1 truncate">{opt.text}</span>
                </div>
              );
            }

            let optClass = 'border-surface-border bg-surface-container-lowest hover:bg-surface-container hover:border-primary/40';

            if (isCorrect) {
              optClass = 'border-status-success bg-green-50 dark:bg-green-950/30 text-status-success ring-2 ring-status-success';
            } else if (isWrongSelected) {
              optClass = 'border-status-danger bg-red-50 dark:bg-red-950/30 text-status-danger ring-2 ring-status-danger';
            } else if (isSelected) {
              optClass = 'border-primary bg-primary/10 ring-2 ring-primary';
            }

            return (
              <button
                key={opt.key}
                type="button"
                disabled={hasAnswered}
                onClick={() => onSelectAnswer(opt.key)}
                className={`w-full p-3.5 rounded-xl border text-left flex items-start gap-3 text-xs sm:text-sm transition-all ${optClass} ${
                  hasAnswered ? 'cursor-default' : 'active:scale-[0.99]'
                }`}
              >
                <span className="font-bold font-data-mono w-6 h-6 rounded-lg bg-surface-container flex items-center justify-center shrink-0 mt-0.5 text-xs text-on-surface">
                  {opt.key}
                </span>
                <span className="flex-1 leading-relaxed">
                  <MarkdownRenderer content={opt.text} />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
