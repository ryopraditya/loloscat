import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export const Flashcards: React.FC = () => {
  const { decks } = useApp();
  const navigate = useNavigate();

  const totalCards = decks.reduce((acc, d) => acc + (d.cards?.length || 0), 0);
  const totalDue = decks.reduce(
    (acc, d) =>
      acc + (d.cards?.filter((c) => new Date(c.next_review_at) <= new Date()).length || 0),
    0
  );

  return (
    <div className="p-4 md:p-container-padding max-w-max-width-content mx-auto space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-surface-border pb-4">
        <div>
          <h2 className="font-display-lg text-2xl md:text-3xl font-bold text-on-surface flex items-center gap-2">
            Flashcards SKB &amp; Regulasi ASN
            <span className="text-xs px-2.5 py-0.5 bg-yellow-100 text-yellow-800 rounded-sm font-data-mono font-bold">
              {totalDue} Jatuh Tempo
            </span>
          </h2>
          <p className="font-body-md text-secondary text-sm">
            Hafalan Spaced Repetition untuk konsep Statistisi BPS, rumus cepat TIU, &amp; materi SKB
          </p>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="card-academic p-4 bg-surface-container-lowest flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-md bg-surface-container text-primary flex items-center justify-center border border-surface-border">
            <span className="material-symbols-outlined text-[20px]">folder_copy</span>
          </div>
          <div>
            <span className="text-[10px] font-bold text-secondary font-label-caps uppercase">TOTAL DECKS</span>
            <div className="font-data-mono text-xl font-bold text-on-surface">{decks.length} Decks</div>
          </div>
        </div>

        <div className="card-academic p-4 bg-surface-container-lowest flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-md bg-amber-50 text-amber-800 flex items-center justify-center border border-amber-200">
            <span className="material-symbols-outlined text-[20px]">schedule</span>
          </div>
          <div>
            <span className="text-[10px] font-bold text-secondary font-label-caps uppercase">JATUH TEMPO</span>
            <div className="font-data-mono text-xl font-bold text-amber-700 dark:text-amber-400">{totalDue} Kartu</div>
          </div>
        </div>

        <div className="card-academic p-4 bg-surface-container-lowest flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-md bg-emerald-50 text-status-success flex items-center justify-center border border-emerald-200">
            <span className="material-symbols-outlined text-[20px]">verified</span>
          </div>
          <div>
            <span className="text-[10px] font-bold text-secondary font-label-caps uppercase">TOTAL KARTU MATERI</span>
            <div className="font-data-mono text-xl font-bold text-status-success">{totalCards} Kartu</div>
          </div>
        </div>
      </div>

      {/* Decks Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {decks.map((deck) => {
          const cards = deck.cards || [];
          const dueCount = cards.filter((c) => new Date(c.next_review_at) <= new Date()).length;
          return (
            <div
              key={deck.id}
              className="card-academic p-5 bg-surface-container-lowest flex flex-col justify-between hover:border-primary transition-colors"
            >
              <div>
                <div className="flex justify-between items-start mb-2">
                  <span className="font-label-caps text-[10px] font-bold text-secondary uppercase bg-surface-container px-2 py-0.5 rounded border border-surface-border text-on-surface">
                    {deck.regulation_ref || 'Materi SKB & Regulasi'}
                  </span>
                  <span className="font-data-mono text-xs font-bold text-on-surface">
                    {deck.mastery_percentage}% Penguasaan
                  </span>
                </div>

                <h3 className="font-headline-md text-base md:text-lg font-bold text-on-surface mb-1">
                  {deck.title}
                </h3>
                <p className="text-xs text-secondary mb-4 leading-relaxed line-clamp-2">
                  {deck.description}
                </p>

                {/* Mastery Bar */}
                <div className="w-full bg-surface-container h-1.5 rounded-full overflow-hidden mb-4">
                  <div
                    className="bg-primary h-full rounded-full transition-all"
                    style={{ width: `${deck.mastery_percentage}%` }}
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-surface-border flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-secondary font-data-mono">
                  <span>{cards.length} kartu</span>
                  <span>·</span>
                  <span className={dueCount > 0 ? 'text-amber-700 dark:text-amber-400 font-bold' : ''}>
                    {dueCount} due
                  </span>
                </div>

                <button
                  onClick={() => navigate(`/flashcards/study/${deck.id}`)}
                  className="btn-primary py-1.5 px-3.5 text-xs"
                >
                  <span>STUDY NOW</span>
                  <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
