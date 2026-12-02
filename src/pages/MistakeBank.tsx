import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { MistakeItem, MistakeReason } from '../types';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { 
  analyzeMistakeIntelligence, 
  calculateMistakePriorityScore, 
  getMistakeSpacingStatus, 
  extractTargetedRemedialQuestions 
} from '../lib/mistakeIntelligence';

const MISTAKE_REASON_LABELS: Record<MistakeReason, { label: string; badgeClass: string }> = {
  MISREAD: { label: 'Kurang Teliti / Salah Baca', badgeClass: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300' },
  CONCEPT_GAP: { label: 'Belum Paham Konsep', badgeClass: 'bg-red-100 text-status-danger dark:bg-red-950/40 dark:text-red-300' },
  TIME_PRESSURE: { label: 'Kehabisan Waktu', badgeClass: 'bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300' },
  CALCULATION_ERROR: { label: 'Salah Hitung', badgeClass: 'bg-purple-100 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300' },
  CARELESS: { label: 'Terburu-buru', badgeClass: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-950/40 dark:text-yellow-300' },
  OTHER: { label: 'Lainnya', badgeClass: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300' },
};

export const MistakeBank: React.FC = () => {
  const { mistakes, resolveMistake, updateMistake, refreshData } = useApp();
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'UNRESOLVED' | 'RESOLVED'>('ALL');
  const [filterSubtopic, setFilterSubtopic] = useState<string>('ALL');
  const [filterReason, setFilterReason] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const mistakeIntel = useMemo(() => {
    return analyzeMistakeIntelligence(mistakes);
  }, [mistakes]);

  // Active Drill Mode State
  const [drillQueue, setDrillQueue] = useState<MistakeItem[]>([]);
  const [drillCurrentIndex, setDrillCurrentIndex] = useState<number>(0);
  const [isBatchDrillActive, setIsBatchDrillActive] = useState<boolean>(false);
  const [selectedDrillAnswer, setSelectedDrillAnswer] = useState<string | null>(null);
  const [drillFeedback, setDrillFeedback] = useState<{ isCorrect: boolean; text: string } | null>(null);
  const [drillSessionScore, setDrillSessionScore] = useState<{ correct: number; total: number }>({ correct: 0, total: 0 });

  // Single Item Modals
  const [viewDiscussionItem, setViewDiscussionItem] = useState<MistakeItem | null>(null);
  const [editingNoteItem, setEditingNoteItem] = useState<MistakeItem | null>(null);
  const [noteDraft, setNoteDraft] = useState<string>('');

  // Revealed keys set for blind review
  const [revealedKeyIds, setRevealedKeyIds] = useState<Set<string>>(new Set());

  // Subtopic list
  const availableSubtopics = useMemo(() => {
    const set = new Set<string>();
    mistakes.forEach((m) => {
      if (m.question?.subtopic) set.add(m.question.subtopic);
    });
    return Array.from(set);
  }, [mistakes]);

  const filteredMistakes = useMemo(() => {
    return mistakes.filter((m) => {
      const q = m.question;
      if (!q) return false;
      const matchCategory = filterCategory === 'ALL' || q.category === filterCategory;
      const matchStatus =
        filterStatus === 'ALL' ||
        (filterStatus === 'UNRESOLVED' && !m.is_resolved) ||
        (filterStatus === 'RESOLVED' && m.is_resolved);
      const matchSubtopic = filterSubtopic === 'ALL' || q.subtopic === filterSubtopic;
      const matchReason = filterReason === 'ALL' || m.mistake_reason === filterReason;
      const matchSearch =
        q.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (q.subtopic && q.subtopic.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (m.notes && m.notes.toLowerCase().includes(searchQuery.toLowerCase()));

      return matchCategory && matchStatus && matchSubtopic && matchReason && matchSearch;
    });
  }, [mistakes, filterCategory, filterStatus, filterSubtopic, filterReason, searchQuery]);

  const unresolvedCount = mistakes.filter((m) => !m.is_resolved).length;
  const resolvedCount = mistakes.filter((m) => m.is_resolved).length;

  const toggleKeyReveal = (id: string) => {
    setRevealedKeyIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Start Batch Remedial Session
  const handleStartBatchRemedial = (itemsToDrill?: MistakeItem[]) => {
    const pool = itemsToDrill || filteredMistakes.filter((m) => !m.is_resolved);
    if (pool.length === 0) {
      alert('Tidak ada butir soal yang perlu di-drill pada filter aktif.');
      return;
    }
    setDrillQueue(pool);
    setDrillCurrentIndex(0);
    setSelectedDrillAnswer(null);
    setDrillFeedback(null);
    setDrillSessionScore({ correct: 0, total: 0 });
    setIsBatchDrillActive(true);
  };

  // Start Single Drill
  const handleStartSingleDrill = (item: MistakeItem) => {
    setDrillQueue([item]);
    setDrillCurrentIndex(0);
    setSelectedDrillAnswer(null);
    setDrillFeedback(null);
    setDrillSessionScore({ correct: 0, total: 0 });
    setIsBatchDrillActive(true);
  };

  const activeDrillItem = drillQueue[drillCurrentIndex];

  // Submit Answer in Drill Session
  const handleCheckDrillAnswer = async () => {
    if (!activeDrillItem || !selectedDrillAnswer || !activeDrillItem.question) return;
    const q = activeDrillItem.question;
    const isCorrect = selectedDrillAnswer === q.correct_answer;

    if (isCorrect) {
      setDrillFeedback({
        isCorrect: true,
        text: 'Luar biasa, benar! Anda telah menguasai butir soal ini.',
      });
      await resolveMistake(activeDrillItem.id);
      setDrillSessionScore((prev) => ({ correct: prev.correct + 1, total: prev.total + 1 }));
    } else {
      setDrillFeedback({
        isCorrect: false,
        text: `Kurang tepat. Kunci yang benar adalah Opsi ${q.correct_answer}. Evaluasi pembahasan detail di bawah.`,
      });
      setDrillSessionScore((prev) => ({ ...prev, total: prev.total + 1 }));
    }
  };

  // Advance in Batch Session
  const handleNextDrillQuestion = () => {
    if (drillCurrentIndex + 1 < drillQueue.length) {
      setDrillCurrentIndex((prev) => prev + 1);
      setSelectedDrillAnswer(null);
      setDrillFeedback(null);
    } else {
      setIsBatchDrillActive(false);
      refreshData();
    }
  };

  // Open note modal
  const handleOpenNoteEditor = (item: MistakeItem) => {
    setEditingNoteItem(item);
    setNoteDraft(item.notes || '');
  };

  // Save note
  const handleSaveNote = async () => {
    if (!editingNoteItem) return;
    await updateMistake(editingNoteItem.id, { notes: noteDraft });
    setEditingNoteItem(null);
  };

  // Change Reason
  const handleChangeReason = async (item: MistakeItem, reason: MistakeReason) => {
    await updateMistake(item.id, { mistake_reason: reason });
  };

  // Toggle Resolved status
  const handleToggleResolved = async (item: MistakeItem) => {
    await updateMistake(item.id, { is_resolved: !item.is_resolved });
  };

  // Mobile Filter Drawer state
  const [showMobileFilterDrawer, setShowMobileFilterDrawer] = useState(false);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filterCategory !== 'ALL') count++;
    if (filterStatus !== 'ALL') count++;
    if (filterSubtopic !== 'ALL') count++;
    if (filterReason !== 'ALL') count++;
    if (searchQuery.trim() !== '') count++;
    return count;
  }, [filterCategory, filterStatus, filterSubtopic, filterReason, searchQuery]);

  const resetFilters = () => {
    setFilterCategory('ALL');
    setFilterStatus('ALL');
    setFilterSubtopic('ALL');
    setFilterReason('ALL');
    setSearchQuery('');
  };

  return (
    <div className="p-4 md:p-container-padding max-w-max-width-content mx-auto space-y-6">
      {/* ── TOP HEADER & PRIMARY CTA ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-surface-border pb-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="font-display-lg text-2xl md:text-3xl font-bold text-on-surface">
              Mistake Bank
            </h2>
            <span className="text-xs px-2.5 py-0.5 bg-rose-50 text-status-danger rounded-full font-data-mono font-bold border border-rose-200">
              {unresolvedCount} Butir Perlu Remedial
            </span>
          </div>
          <p className="font-body-md text-secondary text-xs md:text-sm mt-1">
            Koleksi butir soal salah otomatis dengan prioritas remedial, diagnosis konsep, dan blind review.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {unresolvedCount > 0 && (
            <button
              onClick={() => handleStartBatchRemedial()}
              className="btn-primary py-2.5 px-5 text-sm w-full sm:w-auto"
            >
              <span className="material-symbols-outlined text-[18px]">play_circle</span>
              <span>Mulai Drill Remedial ({unresolvedCount} Soal)</span>
            </button>
          )}
        </div>
      </div>

      {/* ── METRIC SUMMARY ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="card-academic p-4 bg-surface-container-lowest flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-md bg-rose-50 text-status-danger border border-rose-200 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]">assignment_late</span>
          </div>
          <div>
            <span className="text-[10px] font-bold text-secondary font-label-caps uppercase">BELUM DIKUASAI</span>
            <div className="font-data-mono text-xl font-bold text-status-danger">{unresolvedCount} Soal</div>
          </div>
        </div>

        <div className="card-academic p-4 bg-surface-container-lowest flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-md bg-emerald-50 text-status-success border border-emerald-200 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]">task_alt</span>
          </div>
          <div>
            <span className="text-[10px] font-bold text-secondary font-label-caps uppercase">TELAH TUNTAS</span>
            <div className="font-data-mono text-xl font-bold text-status-success">{resolvedCount} Soal</div>
          </div>
        </div>

        <div className="card-academic p-4 bg-surface-container-lowest flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-md bg-teal-50 text-accent border border-teal-200 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]">percent</span>
          </div>
          <div>
            <span className="text-[10px] font-bold text-secondary font-label-caps uppercase">TINGKAT PEMULIHAN</span>
            <div className="font-data-mono text-xl font-bold text-on-surface">
              {mistakes.length > 0 ? Math.round((resolvedCount / mistakes.length) * 100) : 100}%
            </div>
          </div>
        </div>
      </div>

      {/* ── REPEATED MISTAKES ALERT ── */}
      {mistakeIntel.repeatedMistakesCount > 0 && (
        <div className="card-academic p-4 bg-purple-50/70 dark:bg-purple-950/20 border-purple-200 dark:border-purple-800/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300 rounded-md shrink-0">
              <span className="material-symbols-outlined text-xl">priority_high</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-headline-sm text-sm font-bold text-on-surface">
                  Kesalahan Berulang ({mistakeIntel.repeatedMistakesCount} Soal Gagal &ge; 2 Kali)
                </h4>
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-purple-200 text-purple-800">
                  Prioritas
                </span>
              </div>
              <p className="text-xs text-secondary mt-0.5 leading-relaxed">
                Soal-soal ini mengalami kegagalan berulang. Disarankan untuk membedah konsep dan mencoba drill blind-answer.
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              const repeatedItems = mistakes.filter((m) => (m.wrong_count || 1) >= 2 && !m.is_resolved);
              handleStartBatchRemedial(repeatedItems.length > 0 ? repeatedItems : undefined);
            }}
            className="btn-primary bg-purple-700 hover:bg-purple-800 border-purple-800 text-white text-xs py-2 px-3.5 shrink-0"
          >
            <span className="material-symbols-outlined text-[16px]">target</span>
            <span>Drill Soal Berulang ({mistakeIntel.repeatedMistakesCount})</span>
          </button>
        </div>
      )}

      {/* ── DESKTOP FILTER BAR (Visible on md+) ── */}
      <div className="hidden md:flex card-academic p-3.5 bg-surface-container-lowest items-center justify-between gap-3">
        {/* Category Pills */}
        <div className="flex items-center gap-1">
          {['ALL', 'TWK', 'TIU', 'TKP', 'SKB'].map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={`px-3 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                filterCategory === cat
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low text-secondary hover:bg-surface-container border border-surface-border'
              }`}
            >
              {cat === 'ALL' ? 'Semua Kategori' : cat}
            </button>
          ))}
        </div>

        {/* Dropdowns + Search */}
        <div className="flex items-center gap-2 flex-1 justify-end max-w-2xl">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            className="px-2.5 py-1.5 border border-surface-border rounded-md text-xs bg-surface-container-lowest text-on-surface focus:outline-none focus:border-primary"
          >
            <option value="ALL">Semua Status</option>
            <option value="UNRESOLVED">Perlu Drill</option>
            <option value="RESOLVED">Tuntas</option>
          </select>

          <select
            value={filterReason}
            onChange={(e) => setFilterReason(e.target.value)}
            className="px-2.5 py-1.5 border border-surface-border rounded-md text-xs bg-surface-container-lowest text-on-surface focus:outline-none focus:border-primary"
          >
            <option value="ALL">Semua Penyebab</option>
            <option value="MISREAD">Salah Baca / Kurang Teliti</option>
            <option value="CONCEPT_GAP">Belum Paham Konsep</option>
            <option value="TIME_PRESSURE">Kehabisan Waktu</option>
            <option value="CALCULATION_ERROR">Salah Hitung</option>
            <option value="CARELESS">Terburu-buru</option>
            <option value="OTHER">Lainnya</option>
          </select>

          {availableSubtopics.length > 0 && (
            <select
              value={filterSubtopic}
              onChange={(e) => setFilterSubtopic(e.target.value)}
              className="px-2.5 py-1.5 border border-surface-border rounded-md text-xs bg-surface-container-lowest text-on-surface focus:outline-none focus:border-primary max-w-[150px]"
            >
              <option value="ALL">Semua Subtopik</option>
              {availableSubtopics.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          )}

          <div className="relative min-w-[160px]">
            <span className="material-symbols-outlined absolute left-2.5 top-1.5 text-secondary text-[16px]">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari soal..."
              className="w-full pl-8 pr-3 py-1.5 border border-surface-border rounded-md text-xs bg-surface-container-lowest text-on-surface focus:outline-none focus:border-primary"
            />
          </div>
        </div>
      </div>

      {/* ── MOBILE FILTER BAR (Visible on mobile < md) ── */}
      <div className="md:hidden space-y-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowMobileFilterDrawer(true)}
            className="flex-1 btn-secondary py-2 px-3 text-xs flex items-center justify-between"
          >
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">tune</span>
              <span className="font-bold">Filter & Urutkan</span>
            </div>
            {activeFilterCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-primary text-on-primary text-[10px] font-bold font-data-mono">
                {activeFilterCount}
              </span>
            )}
          </button>

          {activeFilterCount > 0 && (
            <button
              onClick={resetFilters}
              className="btn-ghost py-2 px-2 text-xs text-status-danger"
              title="Reset Filter"
            >
              Reset
            </button>
          )}
        </div>

        {/* Active Filter Chips on Mobile */}
        {activeFilterCount > 0 && (
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {filterCategory !== 'ALL' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface-container border border-surface-border text-on-surface font-semibold">
                Kategori: {filterCategory}
                <button onClick={() => setFilterCategory('ALL')} className="text-secondary hover:text-on-surface">×</button>
              </span>
            )}
            {filterStatus !== 'ALL' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface-container border border-surface-border text-on-surface font-semibold">
                Status: {filterStatus === 'UNRESOLVED' ? 'Perlu Drill' : 'Tuntas'}
                <button onClick={() => setFilterStatus('ALL')} className="text-secondary hover:text-on-surface">×</button>
              </span>
            )}
            {filterReason !== 'ALL' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface-container border border-surface-border text-on-surface font-semibold">
                Penyebab: {filterReason}
                <button onClick={() => setFilterReason('ALL')} className="text-secondary hover:text-on-surface">×</button>
              </span>
            )}
            {searchQuery && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface-container border border-surface-border text-on-surface font-semibold">
                Cari: "{searchQuery}"
                <button onClick={() => setSearchQuery('')} className="text-secondary hover:text-on-surface">×</button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* ── MOBILE FILTER DRAWER / BOTTOM SHEET MODAL ── */}
      {showMobileFilterDrawer && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4">
          <div className="bg-surface-container-lowest border-t sm:border border-surface-border rounded-t-2xl sm:rounded-2xl max-w-lg w-full p-5 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto animate-in slide-in-from-bottom-5">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <h3 className="font-headline-md text-base font-bold text-on-surface">
                Filter Mistake Bank
              </h3>
              <button
                onClick={() => setShowMobileFilterDrawer(false)}
                className="text-secondary hover:text-on-surface p-1"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-on-surface mb-1">Cari Soal / Konsep</label>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari teks soal atau catatan..."
                  className="w-full px-3 py-2 border border-surface-border rounded-md bg-surface-container-lowest text-on-surface"
                />
              </div>

              <div>
                <label className="block font-bold text-on-surface mb-1">Kategori Subtes</label>
                <div className="grid grid-cols-5 gap-1.5">
                  {['ALL', 'TWK', 'TIU', 'TKP', 'SKB'].map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setFilterCategory(cat)}
                      className={`py-1.5 rounded-md font-bold text-center border ${
                        filterCategory === cat
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-surface-container-low text-secondary border-surface-border'
                      }`}
                    >
                      {cat === 'ALL' ? 'Semua' : cat}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-bold text-on-surface mb-1">Status Remedial</label>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as any)}
                  className="w-full px-3 py-2 border border-surface-border rounded-md bg-surface-container-lowest text-on-surface"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="UNRESOLVED">Perlu Drill (Belum Tuntas)</option>
                  <option value="RESOLVED">Tuntas (Telah Dikuasai)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-on-surface mb-1">Penyebab Kesalahan</label>
                <select
                  value={filterReason}
                  onChange={(e) => setFilterReason(e.target.value)}
                  className="w-full px-3 py-2 border border-surface-border rounded-md bg-surface-container-lowest text-on-surface"
                >
                  <option value="ALL">Semua Penyebab</option>
                  <option value="MISREAD">Salah Baca / Kurang Teliti</option>
                  <option value="CONCEPT_GAP">Belum Paham Konsep</option>
                  <option value="TIME_PRESSURE">Kehabisan Waktu</option>
                  <option value="CALCULATION_ERROR">Salah Hitung</option>
                  <option value="CARELESS">Terburu-buru</option>
                  <option value="OTHER">Lainnya</option>
                </select>
              </div>

              {availableSubtopics.length > 0 && (
                <div>
                  <label className="block font-bold text-on-surface mb-1">Subtopik</label>
                  <select
                    value={filterSubtopic}
                    onChange={(e) => setFilterSubtopic(e.target.value)}
                    className="w-full px-3 py-2 border border-surface-border rounded-md bg-surface-container-lowest text-on-surface"
                  >
                    <option value="ALL">Semua Subtopik</option>
                    {availableSubtopics.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-2 border-t border-surface-border">
              <button
                onClick={resetFilters}
                className="btn-secondary flex-1 py-2.5"
              >
                Reset
              </button>
              <button
                onClick={() => setShowMobileFilterDrawer(false)}
                className="btn-primary flex-1 py-2.5"
              >
                Terapkan Filter
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── QUESTION LIST (DESKTOP TABLE & MOBILE CARD VIEW) ── */}
      <div className="card-academic bg-surface-container-lowest overflow-hidden">
        {filteredMistakes.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <span className="material-symbols-outlined text-4xl text-secondary">sentiment_satisfied</span>
            <h4 className="font-headline-md text-base font-bold text-on-surface">
              Tidak ada butir soal pada filter ini
            </h4>
            <p className="text-xs text-secondary max-w-sm mx-auto">
              Semua butir soal telah berhasil dikuasai atau belum terdapat catatan salah pada kategori ini.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table View (md+) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="table-util w-full text-xs">
                <thead>
                  <tr>
                    <th className="w-16">Kategori</th>
                    <th>Subtopik / Butir Soal &amp; Catatan</th>
                    <th className="w-36">Penyebab Kesalahan</th>
                    <th className="text-center w-20">Salah</th>
                    <th className="w-36">Jawaban Terakhir</th>
                    <th className="w-28 text-center">Status</th>
                    <th className="text-right w-44">Aksi Remedial</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMistakes.map((item) => {
                    const q = item.question;
                    if (!q) return null;
                    const isKeyRevealed = revealedKeyIds.has(item.id);
                    const priority = calculateMistakePriorityScore(item);
                    const isRepeated = (item.wrong_count || 1) >= 2;

                    return (
                      <tr key={item.id} className="hover:bg-surface-container-low/40 transition-colors">
                        <td>
                          <span className="font-label-caps text-[10px] font-bold px-2 py-0.5 rounded border border-surface-border bg-surface-container-low">
                            {q.category}
                          </span>
                        </td>
                        <td>
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <p className="font-semibold text-xs text-on-surface">
                              {q.subtopic || 'Umum'}
                            </p>
                            {isRepeated && (
                              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-purple-100 text-purple-700 border border-purple-200">
                                Berulang {item.wrong_count}x
                              </span>
                            )}
                            {priority >= 50 && (
                              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-rose-50 text-status-danger border border-rose-200">
                                P{priority}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-secondary line-clamp-2">
                            {q.text}
                          </p>
                          {item.notes && (
                            <div className="mt-1 flex items-center gap-1 text-[11px] text-accent font-medium">
                              <span className="material-symbols-outlined text-[14px]">edit_note</span>
                              <span className="italic line-clamp-1">{item.notes}</span>
                            </div>
                          )}
                        </td>
                        <td>
                          <select
                            value={item.mistake_reason || ''}
                            onChange={(e) => handleChangeReason(item, e.target.value as MistakeReason)}
                            className="px-2 py-1 text-[11px] border border-surface-border rounded-md bg-surface-container-low text-on-surface font-medium focus:outline-none focus:border-primary"
                          >
                            <option value="">Pilih Penyebab...</option>
                            <option value="MISREAD">Salah Baca / Kurang Teliti</option>
                            <option value="CONCEPT_GAP">Belum Paham Konsep</option>
                            <option value="TIME_PRESSURE">Kehabisan Waktu</option>
                            <option value="CALCULATION_ERROR">Salah Hitung</option>
                            <option value="CARELESS">Terburu-buru</option>
                            <option value="OTHER">Lainnya</option>
                          </select>
                        </td>
                        <td className="text-center font-data-mono font-bold text-status-danger">
                          {item.wrong_count}x
                        </td>
                        <td className="text-xs font-data-mono">
                          <div>
                            <span>Dipilih: <b className="text-status-danger">{item.last_user_answer || '-'}</b></span>
                          </div>
                          <div className="mt-0.5">
                            {isKeyRevealed ? (
                              <span>Kunci: <b className="text-status-success">{q.correct_answer}</b></span>
                            ) : (
                              <button
                                onClick={() => toggleKeyReveal(item.id)}
                                className="text-[10px] text-accent hover:underline font-sans cursor-pointer"
                              >
                                [Buka Kunci]
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="text-center">
                          <button
                            onClick={() => handleToggleResolved(item)}
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-sm cursor-pointer transition-all border ${
                              item.is_resolved
                                ? 'bg-emerald-50 text-status-success border-emerald-300 hover:bg-emerald-100'
                                : 'bg-rose-50 text-status-danger border-rose-300 hover:bg-rose-100'
                            }`}
                            title="Klik untuk ubah status"
                          >
                            {item.is_resolved ? '✓ Tuntas' : 'Perlu Drill'}
                          </button>
                        </td>
                        <td className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenNoteEditor(item)}
                              className="p-1 border border-surface-border rounded-md text-secondary hover:text-on-surface hover:bg-surface-container cursor-pointer"
                              title="Tulis Catatan / Key Takeaway"
                            >
                              <span className="material-symbols-outlined text-[16px]">edit_note</span>
                            </button>
                            <button
                              onClick={() => setViewDiscussionItem(item)}
                              className="btn-secondary py-1 px-2.5 text-xs"
                              title="Lihat Pembahasan"
                            >
                              Pembahasan
                            </button>
                            <button
                              onClick={() => handleStartSingleDrill(item)}
                              className="btn-primary py-1 px-3 text-xs"
                            >
                              Drill
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View (< md) */}
            <div className="md:hidden divide-y divide-surface-border">
              {filteredMistakes.map((item) => {
                const q = item.question;
                if (!q) return null;
                const isKeyRevealed = revealedKeyIds.has(item.id);
                const priority = calculateMistakePriorityScore(item);
                const isRepeated = (item.wrong_count || 1) >= 2;

                return (
                  <div key={item.id} className="p-4 space-y-3">
                    {/* Header */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="font-label-caps text-[10px] font-bold px-1.5 py-0.2 rounded border border-surface-border bg-surface-container-low">
                          {q.category}
                        </span>
                        <span className="text-xs font-bold text-on-surface truncate">
                          {q.subtopic || 'Umum'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        {isRepeated && (
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-purple-100 text-purple-700">
                            {item.wrong_count}x Salah
                          </span>
                        )}
                        <button
                          onClick={() => handleToggleResolved(item)}
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-sm border ${
                            item.is_resolved
                              ? 'bg-emerald-50 text-status-success border-emerald-300'
                              : 'bg-rose-50 text-status-danger border-rose-300'
                          }`}
                        >
                          {item.is_resolved ? '✓ Tuntas' : 'Perlu Drill'}
                        </button>
                      </div>
                    </div>

                    {/* Question snippet */}
                    <p className="text-xs text-secondary leading-relaxed line-clamp-3">
                      {q.text}
                    </p>

                    {/* Answer snapshot */}
                    <div className="p-2.5 bg-surface-container-low/60 rounded-md text-xs flex items-center justify-between font-data-mono">
                      <span>Dipilih: <b className="text-status-danger">{item.last_user_answer || '-'}</b></span>
                      {isKeyRevealed ? (
                        <span>Kunci: <b className="text-status-success">{q.correct_answer}</b></span>
                      ) : (
                        <button
                          onClick={() => toggleKeyReveal(item.id)}
                          className="text-[11px] text-accent font-sans font-bold hover:underline"
                        >
                          Lihat Kunci
                        </button>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleOpenNoteEditor(item)}
                          className="btn-secondary py-1.5 px-2.5 text-xs"
                          title="Catatan"
                        >
                          <span className="material-symbols-outlined text-[15px]">edit_note</span>
                          <span>{item.notes ? 'Catatan (1)' : 'Catatan'}</span>
                        </button>
                        <button
                          onClick={() => setViewDiscussionItem(item)}
                          className="btn-secondary py-1.5 px-2.5 text-xs"
                        >
                          Pembahasan
                        </button>
                      </div>

                      <button
                        onClick={() => handleStartSingleDrill(item)}
                        className="btn-primary py-1.5 px-4 text-xs font-bold"
                      >
                        Drill
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* BATCH / SINGLE DRILL REMEDIAL MODAL */}
      {isBatchDrillActive && activeDrillItem && activeDrillItem.question && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="bg-surface-container-lowest border border-surface-border rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 my-8 animate-in zoom-in-95">
            <div className="flex justify-between items-start border-b border-surface-border pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-label-caps text-[10px] font-bold text-secondary uppercase bg-surface-container-low px-2 py-0.5 rounded border border-surface-border">
                    Remedial Drill ({drillCurrentIndex + 1} dari {drillQueue.length})
                  </span>
                  <span className="text-[11px] font-data-mono font-bold text-primary">
                    {activeDrillItem.question.category} · {activeDrillItem.question.subtopic}
                  </span>
                </div>
                <h3 className="font-headline-md text-base font-bold text-on-surface mt-1">
                  Ulangi Pengerjaan Soal Remedial
                </h3>
              </div>
              <button
                onClick={() => setIsBatchDrillActive(false)}
                className="text-secondary hover:text-on-surface p-1 cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* Question Image (Figural SVG / Illustration) */}
            {activeDrillItem.question.image_url && (
              <div className="p-2 bg-white border border-surface-border rounded-xl max-w-xl">
                <img
                  src={activeDrillItem.question.image_url}
                  alt="Gambar Soal Figural"
                  className="w-full max-h-64 object-contain mx-auto rounded-lg"
                />
              </div>
            )}

            {/* Question Text */}
            <div className="text-xs sm:text-sm text-on-surface whitespace-pre-line leading-relaxed font-medium">
              <MarkdownRenderer content={activeDrillItem.question.text} />
            </div>

            {/* Options */}
            <div className="space-y-2 pt-1">
              {activeDrillItem.question.options.map((opt) => (
                <label
                  key={opt.key}
                  onClick={() => !drillFeedback && setSelectedDrillAnswer(opt.key)}
                  className={`flex items-start p-3 border rounded-xl cursor-pointer text-xs transition-colors ${
                    selectedDrillAnswer === opt.key
                      ? 'border-primary bg-surface-container-low font-semibold shadow-sm'
                      : 'border-surface-border bg-surface-container-lowest hover:bg-surface-container-low'
                  }`}
                >
                  <input
                    type="radio"
                    name="drill_ans"
                    checked={selectedDrillAnswer === opt.key}
                    onChange={() => !drillFeedback && setSelectedDrillAnswer(opt.key)}
                    className="mt-0.5 mr-2.5 text-primary"
                  />
                  <span>
                    <b>{opt.key}.</b> {opt.text}
                  </span>
                </label>
              ))}
            </div>

            {/* Feedback Alert */}
            {drillFeedback && (
              <div
                className={`p-3 rounded-xl text-xs border flex items-start gap-2 ${
                  drillFeedback.isCorrect
                    ? 'bg-green-50 dark:bg-green-950/30 text-status-success border-green-200 dark:border-green-800'
                    : 'bg-red-50 dark:bg-red-950/30 text-status-danger border-red-200 dark:border-red-800'
                }`}
              >
                <span className="material-symbols-outlined text-[18px] shrink-0">
                  {drillFeedback.isCorrect ? 'check_circle' : 'error'}
                </span>
                <div>
                  <p className="font-bold">{drillFeedback.isCorrect ? 'Jawaban Benar!' : 'Jawaban Belum Tepat'}</p>
                  <p className="mt-0.5 leading-relaxed">{drillFeedback.text}</p>
                </div>
              </div>
            )}

            {/* Discussion Display */}
            {drillFeedback && activeDrillItem.question.discussion_text && (
              <div className="p-3.5 bg-surface-container-low border border-surface-border rounded-xl text-xs space-y-1.5">
                <span className="font-bold text-primary font-label-caps block text-[10px]">PEMBAHASAN RESMI:</span>
                <div className="text-on-surface leading-relaxed text-xs">
                  <MarkdownRenderer content={activeDrillItem.question.discussion_text} />
                </div>
              </div>
            )}

            {/* Modal Footer Controls */}
            <div className="flex items-center justify-between pt-3 border-t border-surface-border">
              <span className="text-xs text-secondary font-data-mono font-bold">
                Skor Remedial: {drillSessionScore.correct}/{drillSessionScore.total}
              </span>

              <div className="flex gap-2">
                <button
                  onClick={() => setIsBatchDrillActive(false)}
                  className="px-4 py-2 border border-surface-border rounded-xl text-xs font-bold hover:bg-surface-container cursor-pointer"
                >
                  Keluar
                </button>
                {drillFeedback ? (
                  <button
                    onClick={handleNextDrillQuestion}
                    className="px-4 py-2 bg-status-success text-white rounded-xl text-xs font-bold hover:bg-green-800 flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>{drillCurrentIndex + 1 < drillQueue.length ? 'Soal Berikutnya' : 'Selesaikan Drill'}</span>
                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                  </button>
                ) : (
                  <button
                    disabled={!selectedDrillAnswer}
                    onClick={handleCheckDrillAnswer}
                    className="px-5 py-2 bg-primary text-on-primary rounded-xl text-xs font-bold hover:bg-surface-tint disabled:opacity-40 cursor-pointer"
                  >
                    Cek Jawaban
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DISCUSSION MODAL */}
      {viewDiscussionItem && viewDiscussionItem.question && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-surface-container-lowest border border-surface-border rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex justify-between items-start border-b border-surface-border pb-3">
              <h3 className="font-headline-md text-base font-bold text-on-surface">
                Pembahasan Soal ({viewDiscussionItem.question.category})
              </h3>
              <button
                onClick={() => setViewDiscussionItem(null)}
                className="text-secondary hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="text-xs text-on-surface space-y-3">
              <div>
                <span className="font-bold text-secondary font-label-caps block mb-1 text-[10px]">SOAL:</span>
                {viewDiscussionItem.question.image_url && (
                  <div className="mb-2 p-2 bg-white border border-surface-border rounded-xl">
                    <img
                      src={viewDiscussionItem.question.image_url}
                      alt="Gambar Soal Figural"
                      className="w-full max-h-64 object-contain mx-auto rounded-lg"
                    />
                  </div>
                )}
                <div className="bg-surface-container-low p-3.5 rounded-xl border border-surface-border leading-relaxed">
                  <MarkdownRenderer content={viewDiscussionItem.question.text} />
                </div>
              </div>

              <div>
                <span className="font-bold text-secondary font-label-caps block mb-1 text-[10px]">KUNCI JAWABAN:</span>
                <p className="font-bold text-status-success font-data-mono text-xs">
                  Opsi {viewDiscussionItem.question.correct_answer}
                </p>
              </div>

              <div>
                <span className="font-bold text-secondary font-label-caps block mb-1 text-[10px]">PEMBAHASAN:</span>
                <div className="bg-surface-container-low p-3.5 rounded-xl border border-surface-border leading-relaxed">
                  <MarkdownRenderer content={viewDiscussionItem.question.discussion_text || 'Tidak ada teks pembahasan tambahan.'} />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setViewDiscussionItem(null)}
                className="px-4 py-2 bg-primary text-on-primary rounded-xl text-xs font-bold hover:bg-surface-tint cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NOTE EDITOR MODAL */}
      {editingNoteItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-surface-container-lowest border border-surface-border rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex justify-between items-start border-b border-surface-border pb-3">
              <h3 className="font-headline-md text-base font-bold text-on-surface">
                Catatan Evaluasi / Key Takeaway
              </h3>
              <button
                onClick={() => setEditingNoteItem(null)}
                className="text-secondary hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="space-y-3">
              <p className="text-xs text-secondary">
                Tuliskan rumus, konsep statistika, atau poin regulasi penting agar tidak mengulangi kesalahan yang sama:
              </p>
              <textarea
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Contoh: Ingat rumus Bayes P(A|B) dan pasal UU 16/1997 tentang Statistik..."
                rows={4}
                className="w-full p-3 border border-surface-border rounded-xl text-xs bg-surface-bright text-on-surface focus:outline-none focus:border-primary"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-surface-border">
              <button
                onClick={() => setEditingNoteItem(null)}
                className="px-4 py-2 border border-surface-border rounded-xl text-xs font-bold hover:bg-surface-container cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleSaveNote}
                className="px-5 py-2 bg-primary text-on-primary rounded-xl text-xs font-bold hover:bg-surface-tint cursor-pointer shadow-sm"
              >
                Simpan Catatan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
