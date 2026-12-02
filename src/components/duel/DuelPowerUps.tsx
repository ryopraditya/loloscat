import React from 'react';
import { DuelPowerUp, DuelPowerUpType } from '../../types';

interface DuelPowerUpsProps {
  powerUps: DuelPowerUp[];
  onUsePowerUp: (type: DuelPowerUpType) => void;
  disabled?: boolean;
  activeClue?: string | null;
  onDismissClue?: () => void;
}

export const DuelPowerUps: React.FC<DuelPowerUpsProps> = ({
  powerUps,
  onUsePowerUp,
  disabled = false,
  activeClue,
  onDismissClue,
}) => {
  return (
    <div className="space-y-3">
      {/* Active Clue Banner */}
      {activeClue && (
        <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-start justify-between gap-3 animate-in fade-in zoom-in-95 duration-150">
          <div className="flex items-start gap-2.5">
            <span className="material-symbols-outlined text-[20px] text-amber-600 dark:text-amber-400 shrink-0 mt-0.5">
              lightbulb
            </span>
            <div>
              <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 block uppercase tracking-wider">
                Petunjuk Aktif
              </span>
              <p className="text-xs text-on-surface font-medium mt-0.5">{activeClue}</p>
            </div>
          </div>
          {onDismissClue && (
            <button
              type="button"
              onClick={onDismissClue}
              className="text-secondary hover:text-on-surface p-1 rounded transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          )}
        </div>
      )}

      {/* Power-Up Buttons Toolbar */}
      <div className="grid grid-cols-5 gap-2">
        {powerUps.map((p) => {
          const powerType = (p.type || p.id) as DuelPowerUpType;
          const isUsed = p.isUsed || (p.usesLeft !== undefined && p.usesLeft <= 0);
          const isUsable = !isUsed && !disabled;
          return (
            <button
              key={powerType}
              type="button"
              disabled={!isUsable}
              onClick={() => onUsePowerUp(powerType)}
              title={`${p.name}: ${p.description}`}
              className={`p-2.5 rounded-xl border flex flex-col items-center justify-center text-center transition-all relative ${
                isUsed
                  ? 'border-surface-border bg-surface-container-low opacity-40 cursor-not-allowed'
                  : isUsable
                  ? 'border-surface-border bg-surface-container-lowest hover:bg-surface-container hover:border-primary/40 active:scale-95 shadow-xs'
                  : 'border-surface-border bg-surface-container-low opacity-60 cursor-not-allowed'
              }`}
            >
              <span className="material-symbols-outlined text-[22px] mb-1 text-sky-brand">{p.icon}</span>
              <span className="text-[10px] font-bold text-on-surface truncate w-full">
                {p.name}
              </span>
              {isUsed && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-secondary/50" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
