import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { Flashcard } from '../types';

export const FlashcardStudy: React.FC = () => {
  const { deckId } = useParams<{ deckId: string }>();
  const { decks, rateFlashcard } = useApp();
  const navigate = useNavigate();

  const deck = decks.find((d) => d.id === deckId) || decks[0];
  const rawCards = deck?.cards || [];

  // Options & Modes
  const [prioritizeWeakCards, setPrioritizeWeakCards] = useState<boolean>(true);
  const [isClozeMode, setIsClozeMode] = useState<boolean>(true);

  // Sorted cards
  const cards: Flashcard[] = useMemo(() => {
    if (!prioritizeWeakCards) return rawCards;
    return [...rawCards].sort((a, b) => {
      // Lower mastery and lower ease factor first
      if (a.mastery_level !== b.mastery_level) return a.mastery_level - b.mastery_level;
      return (a.ease_factor || 2.5) - (b.ease_factor || 2.5);
    });
  }, [rawCards, prioritizeWeakCards]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [studiedCount, setStudiedCount] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  const currentCard = cards[currentIndex];

  const handleRate = useCallback(async (rating: 'SULIT' | 'CUKUP' | 'MUDAH') => {
    if (!currentCard || !deck) return;
    await rateFlashcard(deck.id, currentCard.id, rating);
    setStudiedCount((prev) => prev + 1);

    if (currentIndex + 1 < cards.length) {
      setCurrentIndex((prev) => prev + 1);
      setIsRevealed(false);
    } else {
      setIsFinished(true);
    }
  }, [currentCard, deck, rateFlashcard, currentIndex, cards.length]);

  // Keyboard Shortcuts: Space to reveal, 1/2/3 to rate
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsRevealed((prev) => !prev);
      } else if (isRevealed) {
        if (e.key === '1') handleRate('SULIT');
        if (e.key === '2') handleRate('CUKUP');
        if (e.key === '3') handleRate('MUDAH');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isRevealed, handleRate]);

  // Render front text with Cloze bracket deletion if enabled
  const renderFrontContent = (text: string) => {
    if (!isClozeMode) return text;
    // Replace [bracketed terms] with [ ... ]
    return text.replace(/\[(.*?)\]/g, '【 ······ 】');
  };

  if (!deck || cards.length === 0) {
    return (
      <div className="p-8 text-center max-w-md mx-auto space-y-4">
        <h3 className="font-headline-md text-lg font-bold text-on-surface">
          Tidak ada kartu dalam deck ini.
        </h3>
        <button
          onClick={() => navigate('/flashcards')}
          className="px-4 py-2 bg-primary text-on-primary rounded-xl text-xs font-bold"
        >
          Kembali ke Flashcards
        </button>
      </div>
    );
  }

  if (isFinished) {
    return (
      <div className="p-8 text-center max-w-lg mx-auto space-y-6 animate-in zoom-in-95 duration-200">
        <div className="w-16 h-16 rounded-2xl bg-green-100 dark:bg-green-950/40 text-status-success flex items-center justify-center mx-auto shadow-sm">
          <span className="material-symbols-outlined text-4xl">emoji_events</span>
        </div>
        <div>
          <h3 className="font-display-lg text-2xl font-bold text-on-surface">
            Sesi Belajar Selesai!
          </h3>
          <p className="text-sm text-secondary mt-1">
            Anda telah mereview {studiedCount} kartu pada deck <b>{deck.title}</b>.
          </p>
        </div>

        <div className="card-util p-4 bg-surface-container-low rounded-2xl border border-surface-border max-w-sm mx-auto text-xs space-y-2">
          <div className="flex justify-between">
            <span>Tingkat Penguasaan Deck:</span>
            <span className="font-data-mono font-bold text-on-surface">{deck.mastery_percentage}%</span>
          </div>
          <div className="flex justify-between">
            <span>Total Kartu Direview:</span>
            <span className="font-data-mono font-bold text-on-surface">{cards.length} Kartu</span>
          </div>
        </div>

        <div className="flex justify-center gap-3">
          <button
            onClick={() => {
              setCurrentIndex(0);
              setIsRevealed(false);
              setIsFinished(false);
            }}
            className="px-4 py-2 border border-surface-border rounded-xl text-xs font-bold hover:bg-surface-container cursor-pointer"
          >
            Ulangi Deck Ini
          </button>
          <button
            onClick={() => navigate('/flashcards')}
            className="px-4 py-2 bg-primary text-on-primary rounded-xl text-xs font-bold hover:bg-surface-tint cursor-pointer"
          >
            Kembali ke Daftar Deck
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-container-padding max-w-3xl mx-auto space-y-6">
      {/* Top Header & Progress */}
      <div className="flex items-center justify-between border-b border-surface-border pb-3">
        <button
          onClick={() => navigate('/flashcards')}
          className="flex items-center gap-1.5 text-xs text-secondary hover:text-on-surface font-bold cursor-pointer"
        >
          <span className="material-symbols-outlined text-base">arrow_back</span>
          <span>Kembali ke Decks</span>
        </button>

        <div className="text-center">
          <span className="font-semibold text-xs text-on-surface block">{deck.title}</span>
          <span className="font-data-mono text-[11px] text-secondary">
            Kartu {currentIndex + 1} dari {cards.length}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-20 bg-surface-container h-2 rounded-full overflow-hidden">
            <div
              className="bg-primary h-full rounded-full transition-all"
              style={{ width: `${((currentIndex + 1) / cards.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Mode Control Toggles */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs bg-surface-container-lowest p-3 rounded-xl border border-surface-border">
        <label className="flex items-center gap-2 cursor-pointer font-medium text-on-surface">
          <input
            type="checkbox"
            checked={prioritizeWeakCards}
            onChange={(e) => setPrioritizeWeakCards(e.target.checked)}
            className="text-primary focus:ring-primary h-4 w-4 rounded border-surface-border"
          />
          <span>Prioritaskan Kartu Belum Dikuasai (Weak First)</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer font-medium text-on-surface">
          <input
            type="checkbox"
            checked={isClozeMode}
            onChange={(e) => setIsClozeMode(e.target.checked)}
            className="text-primary focus:ring-primary h-4 w-4 rounded border-surface-border"
          />
          <span>Mode Rumpang / Cloze Deletion (【···】)</span>
        </label>
      </div>

      {/* FLASHCARD INTERACTIVE SURFACE */}
      <div className="card-academic p-6 md:p-10 bg-surface-container-lowest min-h-[360px] flex flex-col justify-between relative transition-all">
        {/* Card Category / Tag */}
        <div className="flex justify-between items-center text-xs text-secondary border-b border-surface-border pb-3">
          <span className="font-label-caps uppercase font-bold text-[10px] bg-surface-container-low px-2.5 py-0.5 rounded-sm border border-surface-border text-on-surface">
            {currentCard.category || 'Materi SKB & Regulasi'}
          </span>
          <span className="font-data-mono text-[11px]">
            Tingkat Penguasaan: <b className="text-on-surface">{currentCard.mastery_level}/5</b>
          </span>
        </div>

        {/* Front / Back Content */}
        <div className="my-auto py-6 text-center space-y-5">
          {/* Question / Front */}
          <div>
            <span className="font-label-caps text-[10px] font-bold text-secondary uppercase tracking-widest block mb-2 font-data-mono">
              PERTANYAAN / PASAL REGULASI
            </span>
            <p className="font-body-lg text-lg md:text-xl font-bold text-on-surface leading-relaxed max-w-xl mx-auto">
              {renderFrontContent(currentCard.front_text)}
            </p>
          </div>

          {/* Revealed Answer / Back */}
          {isRevealed && (
            <div className="pt-5 border-t border-surface-border text-left space-y-3 animate-in fade-in slide-in-from-bottom-2 duration-150">
              <span className="font-label-caps text-[10px] font-bold text-secondary uppercase tracking-widest block font-data-mono">
                JAWABAN &amp; DEFINISI LENGKAP:
              </span>
              <div className="font-body-md text-xs md:text-sm text-on-surface leading-relaxed bg-surface-container-low/50 p-4 rounded-md border border-surface-border font-medium">
                <MarkdownRenderer content={currentCard.back_text} />
              </div>

              {currentCard.explanation && (
                <div className="p-3 bg-accent-soft text-on-surface rounded-md border border-accent/20 text-xs">
                  <span className="font-bold block mb-0.5 text-accent text-[11px] font-label-caps uppercase">Penjelasan Tambahan:</span>
                  <MarkdownRenderer content={currentCard.explanation} />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action Bottom */}
        <div className="pt-4 border-t border-surface-border">
          {!isRevealed ? (
            <div className="space-y-2">
              <button
                onClick={() => setIsRevealed(true)}
                className="w-full btn-primary py-3 text-xs md:text-sm"
              >
                <span className="material-symbols-outlined text-[18px]">visibility</span>
                <span>Tampilkan Jawaban</span>
              </button>
              <div className="text-center">
                <span className="text-[11px] text-secondary font-data-mono">
                  Pintasan: Tekan <kbd className="px-1.5 py-0.5 bg-surface-container border border-surface-border rounded text-[10px] font-bold text-on-surface">Space</kbd> untuk membalik kartu
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <span className="text-[10px] font-label-caps text-secondary uppercase block text-center font-bold font-data-mono">
                BAGAIMANA PENGUASAAN ANDA? (Pilih 1, 2, atau 3)
              </span>
              <div className="grid grid-cols-3 gap-2.5">
                <button
                  onClick={() => handleRate('SULIT')}
                  className="py-2.5 px-3 border border-rose-200 bg-rose-50 text-status-danger font-bold text-xs rounded-md hover:bg-rose-100 flex flex-col items-center gap-0.5 cursor-pointer active:translate-y-0.5"
                >
                  <span>1. Lupa / Sulit</span>
                  <span className="text-[10px] font-normal font-data-mono opacity-80">1 hari</span>
                </button>

                <button
                  onClick={() => handleRate('CUKUP')}
                  className="py-2.5 px-3 border border-amber-200 bg-amber-50 text-amber-800 font-bold text-xs rounded-md hover:bg-amber-100 flex flex-col items-center gap-0.5 cursor-pointer active:translate-y-0.5"
                >
                  <span>2. Sedang</span>
                  <span className="text-[10px] font-normal font-data-mono opacity-80">{Math.max(2, currentCard.interval_days)} hari</span>
                </button>

                <button
                  onClick={() => handleRate('MUDAH')}
                  className="py-2.5 px-3 border border-emerald-200 bg-emerald-50 text-status-success font-bold text-xs rounded-md hover:bg-emerald-100 flex flex-col items-center gap-0.5 cursor-pointer active:translate-y-0.5"
                >
                  <span>3. Mudah</span>
                  <span className="text-[10px] font-normal font-data-mono opacity-80">{Math.max(4, Math.round(currentCard.interval_days * 2.5))} hari</span>
                </button>
              </div>
              <div className="text-center">
                <span className="text-[11px] text-secondary font-data-mono">
                  Pintasan: <kbd className="px-1 py-0.2 bg-surface-container border border-surface-border rounded text-[10px] font-bold text-on-surface">1</kbd> Sulit · <kbd className="px-1 py-0.2 bg-surface-container border border-surface-border rounded text-[10px] font-bold text-on-surface">2</kbd> Sedang · <kbd className="px-1 py-0.2 bg-surface-container border border-surface-border rounded text-[10px] font-bold text-on-surface">3</kbd> Mudah
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
