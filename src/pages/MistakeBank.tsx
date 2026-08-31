import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { MistakeItem, ExamCategory } from '../types';
import { MarkdownRenderer } from '../components/MarkdownRenderer';

export const MistakeBank: React.FC = () => {
  const { mistakes, resolveMistake, refreshData } = useApp();
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'UNRESOLVED' | 'RESOLVED'>('ALL');
  const [filterSubtopic, setFilterSubtopic] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Active Drill Mode State
  const [drillQueue, setDrillQueue] = useState<MistakeItem[]>([]);
  const [drillCurrentIndex, setDrillCurrentIndex] = useState<number>(0);
  const [isBatchDrillActive, setIsBatchDrillActive] = useState<boolean>(false);
  const [selectedDrillAnswer, setSelectedDrillAnswer] = useState<string | null>(null);
  const [drillFeedback, setDrillFeedback] = useState<{ isCorrect: boolean; text: string } | null>(null);
  const [drillSessionScore, setDrillSessionScore] = useState<{ correct: number; total: number }>({ correct: 0, total: 0 });

  // Single Item Modals
  const [viewDiscussionItem, setViewDiscussionItem] = useState<MistakeItem | null>(null);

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
      const matchSearch =
        q.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (q.subtopic && q.subtopic.toLowerCase().includes(searchQuery.toLowerCase()));

      return matchCategory && matchStatus && matchSubtopic && matchSearch;
    });
  }, [mistakes, filterCategory, filterStatus, filterSubtopic, searchQuery]);

  const unresolvedCount = mistakes.filter((m) => !m.is_resolved).length;
  const resolvedCount = mistakes.filter((m) => m.is_resolved).length;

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
        text: 'Luar biasa, benar! Anda telah memahami konsep soal ini dengan tepat.',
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
      // Session finished
      setIsBatchDrillActive(false);
      refreshData();
    }
  };

  return (
    <div className="p-4 md:p-container-padding max-w-max-width-content mx-auto space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-surface-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display-lg text-2xl md:text-3xl font-bold text-on-surface">
              Mistake Bank &amp; Remedial
            </h2>
            <span className="text-xs px-2.5 py-0.5 bg-red-100 text-status-danger rounded-full font-data-mono font-bold border border-red-200">
              {unresolvedCount} Belum Dikuasai
            </span>
          </div>
          <p className="font-body-md text-secondary text-sm mt-1">
            Koleksi otomatis butir soal yang salah dijawab untuk evaluasi terarah dan penguasaan tuntas.
          </p>
        </div>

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

        {/* Status & Subtopic Filters + Search */}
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
              placeholder="Cari subtopik / kata kunci..."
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
                  <th>Subtopik / Butir Soal</th>
                  <th className="text-center w-20">Salah</th>
                  <th className="w-32">Jawaban Anda</th>
                  <th className="w-28 text-center">Status</th>
                  <th className="text-right w-44">Aksi Remedial</th>
                </tr>
              </thead>
              <tbody>
                {filteredMistakes.map((item) => {
                  const q = item.question;
                  if (!q) return null;
                  return (
                    <tr key={item.id} className="hover:bg-surface-container-low/50 transition-colors">
                      <td>
                        <span className="font-label-caps text-[10px] font-bold px-2 py-0.5 rounded border border-surface-border bg-surface-container-low">
                          {q.category}
                        </span>
                      </td>
                      <td>
                        <p className="font-semibold text-xs text-on-surface mb-0.5">
                          {q.subtopic || 'Umum'}
                        </p>
                        <p className="text-xs text-secondary line-clamp-2">
                          {q.text}
                        </p>
                      </td>
                      <td className="text-center font-data-mono font-bold text-status-danger">
                        {item.wrong_count}x
                      </td>
                      <td className="text-xs font-data-mono">
                        Opsi <b className="text-status-danger">{item.last_user_answer || '-'}</b> (Kunci: <b className="text-status-success">{q.correct_answer}</b>)
                      </td>
                      <td className="text-center">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            item.is_resolved
                              ? 'bg-green-100 text-status-success border border-green-200'
                              : 'bg-red-100 text-status-danger border border-red-200'
                          }`}
                        >
                          {item.is_resolved ? 'Tuntas' : 'Perlu Drill'}
                        </span>
                      </td>
                      <td className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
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
    </div>
  );
};
