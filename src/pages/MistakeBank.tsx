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

  return (
    <div className="p-4 md:p-container-padding max-w-max-width-content mx-auto space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-surface-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display-lg text-2xl md:text-3xl font-bold text-on-surface">
              Mistake Bank &amp; Remedial 2.0
            </h2>
            <span className="text-xs px-2.5 py-0.5 bg-red-100 text-status-danger rounded-full font-data-mono font-bold border border-red-200">
              {unresolvedCount} Belum Dikuasai
            </span>
          </div>
          <p className="font-body-md text-secondary text-sm mt-1">
            Koleksi otomatis butir soal yang salah dijawab dengan klasifikasi penyebab kesalahan, catatan konsep, dan blind drill.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {unresolvedCount > 0 && (
            <button
              onClick={() => handleStartBatchRemedial()}
              className="px-5 py-2.5 bg-primary text-on-primary font-bold text-xs rounded-xl hover:bg-surface-tint transition-all flex items-center gap-2 shadow-md cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">play_circle</span>
              <span>Mulai Remedial Drill ({unresolvedCount} Soal)</span>
            </button>
          )}
        </div>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card-util p-4 bg-surface-container-lowest rounded-2xl border border-surface-border flex items-center gap-3 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-red-50 text-status-danger border border-red-200 flex items-center justify-center">
            <span className="material-symbols-outlined text-[22px]">assignment_late</span>
          </div>
          <div>
            <span className="text-[10px] font-bold text-secondary font-label-caps uppercase">BELUM DIKUASAI</span>
            <div className="font-data-mono text-xl font-extrabold text-status-danger">{unresolvedCount} Soal</div>
          </div>
        </div>

        <div className="card-util p-4 bg-surface-container-lowest rounded-2xl border border-surface-border flex items-center gap-3 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-green-50 text-status-success border border-green-200 flex items-center justify-center">
            <span className="material-symbols-outlined text-[22px]">task_alt</span>
          </div>
          <div>
            <span className="text-[10px] font-bold text-secondary font-label-caps uppercase">TELAH TUNTAS</span>
            <div className="font-data-mono text-xl font-extrabold text-status-success">{resolvedCount} Soal</div>
          </div>
        </div>

        <div className="card-util p-4 bg-surface-container-lowest rounded-2xl border border-surface-border flex items-center gap-3 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-primary border border-blue-200 flex items-center justify-center">
            <span className="material-symbols-outlined text-[22px]">percent</span>
          </div>
          <div>
            <span className="text-[10px] font-bold text-secondary font-label-caps uppercase">TINGKAT PEMULIHAN</span>
            <div className="font-data-mono text-xl font-extrabold text-primary">
              {mistakes.length > 0 ? Math.round((resolvedCount / mistakes.length) * 100) : 100}%
            </div>
          </div>
        </div>
      </div>

      {/* ── MISTAKE INTELLIGENCE: REPEATED MISTAKES & CAUSE TRENDS ── */}
      {mistakeIntel.repeatedMistakesCount > 0 && (
        <div className="card-util p-4 md:p-5 bg-purple-50/70 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800/40 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300 rounded-xl shrink-0">
              <span className="material-symbols-outlined text-2xl">priority_high</span>
            </div>
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <h4 className="font-headline-sm text-sm font-bold text-on-surface">
                  Deteksi Kesalahan Berulang ({mistakeIntel.repeatedMistakesCount} Soal Gagal &ge; 2 Kali)
                </h4>
                <span className="text-[10px] font-bold px-2 py-0.2 rounded-full bg-purple-200 text-purple-800">
                  Prioritas Utama
                </span>
              </div>
              <p className="text-xs text-secondary max-w-2xl leading-relaxed">
                Soal-soal ini mengalami kegagalan berulang. Disarankan untuk membedah konsep dan mencoba ulang dengan mode blind-answer.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                const repeatedItems = mistakes.filter((m) => (m.wrong_count || 1) >= 2 && !m.is_resolved);
                handleStartBatchRemedial(repeatedItems.length > 0 ? repeatedItems : undefined);
              }}
              className="px-4 py-2 bg-purple-600 text-white font-bold text-xs rounded-xl hover:bg-purple-700 transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">target</span>
              <span>Drill Soal Berulang ({mistakeIntel.repeatedMistakesCount})</span>
            </button>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="card-util p-4 bg-surface-container-lowest rounded-2xl border border-surface-border flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 shadow-sm">
        {/* Category Buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          {['ALL', 'TWK', 'TIU', 'TKP', 'SKB'].map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                filterCategory === cat
                  ? 'bg-primary text-on-primary'
                  : 'border border-surface-border bg-surface-container-low text-secondary hover:bg-surface-container'
              }`}
            >
              {cat === 'ALL' ? 'Semua Kategori' : cat}
            </button>
          ))}
        </div>

        {/* Status, Reason & Subtopic Filters + Search */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            className="px-2.5 py-1.5 border border-surface-border rounded-lg text-xs bg-surface-bright text-on-surface"
          >
            <option value="ALL">Semua Status</option>
            <option value="UNRESOLVED">Perlu Drill (Belum Tuntas)</option>
            <option value="RESOLVED">Tuntas (Telah Dikuasai)</option>
          </select>

          <select
            value={filterReason}
            onChange={(e) => setFilterReason(e.target.value)}
            className="px-2.5 py-1.5 border border-surface-border rounded-lg text-xs bg-surface-bright text-on-surface"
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
              className="px-2.5 py-1.5 border border-surface-border rounded-lg text-xs bg-surface-bright text-on-surface max-w-[140px]"
            >
              <option value="ALL">Semua Subtopik</option>
              {availableSubtopics.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          )}

          <div className="relative flex-1 min-w-[180px]">
            <span className="material-symbols-outlined absolute left-2.5 top-2 text-secondary text-[16px]">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari subtopik / catatan..."
              className="w-full pl-8 pr-3 py-1.5 border border-surface-border rounded-lg text-xs bg-surface-bright text-on-surface focus:outline-none focus:border-primary"
            />
          </div>
        </div>
      </div>

      {/* Mistake Items Table */}
      <div className="card-util bg-surface-container-lowest rounded-2xl border border-surface-border overflow-hidden shadow-sm">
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
          <div className="overflow-x-auto">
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
                  const reasonMeta = item.mistake_reason ? MISTAKE_REASON_LABELS[item.mistake_reason] : null;
                  const priority = calculateMistakePriorityScore(item);
                  const isRepeated = (item.wrong_count || 1) >= 2;

                  return (
                    <tr key={item.id} className="hover:bg-surface-container-low/50 transition-colors">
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
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-red-100 text-status-danger border border-red-200">
                              P{priority}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-secondary line-clamp-2">
                          {q.text}
                        </p>
                        {item.notes && (
                          <div className="mt-1 flex items-center gap-1 text-[11px] text-primary font-medium">
                            <span className="material-symbols-outlined text-[14px]">edit_note</span>
                            <span className="italic line-clamp-1">{item.notes}</span>
                          </div>
                        )}
                      </td>
                      <td>
                        <select
                          value={item.mistake_reason || ''}
                          onChange={(e) => handleChangeReason(item, e.target.value as MistakeReason)}
                          className="px-2 py-1 text-[11px] border border-surface-border rounded-lg bg-surface-container-low text-on-surface font-medium focus:outline-none focus:border-primary"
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
                              className="text-[10px] text-primary hover:underline font-sans cursor-pointer"
                            >
                              [Buka Kunci]
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="text-center">
                        <button
                          onClick={() => handleToggleResolved(item)}
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-full cursor-pointer transition-all border ${
                            item.is_resolved
                              ? 'bg-green-100 text-status-success border-green-300 hover:bg-green-200'
                              : 'bg-red-100 text-status-danger border-red-300 hover:bg-red-200'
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
                            className="p-1 border border-surface-border rounded-lg text-secondary hover:text-on-surface hover:bg-surface-container cursor-pointer"
                            title="Tulis Catatan / Key Takeaway"
                          >
                            <span className="material-symbols-outlined text-[16px]">edit_note</span>
                          </button>
                          <button
                            onClick={() => setViewDiscussionItem(item)}
                            className="px-2.5 py-1 border border-surface-border rounded-lg text-xs text-secondary hover:text-on-surface hover:bg-surface-container cursor-pointer"
                            title="Lihat Pembahasan"
                          >
                            Pembahasan
                          </button>
                          <button
                            onClick={() => handleStartSingleDrill(item)}
                            className="px-3 py-1 bg-primary text-on-primary rounded-lg text-xs font-bold hover:bg-surface-tint cursor-pointer"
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
                Tuliskan rumus, pasal regulasi kearsipan, atau poin penting agar tidak mengulangi kesalahan yang sama:
              </p>
              <textarea
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Contoh: Ingat Pasal 21 UU 43/2009 tentang retensi arsip inaktif..."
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
