import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { askAITutor, getAIConfig } from '../lib/ai';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { useApp } from '../context/AppContext';
import { Question } from '../types';

interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

export const AITutor: React.FC = () => {
  const { packages, mistakes } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const aiConfig = getAIConfig();

  // Incoming state from router navigation
  const incomingPrefill = (location.state as any)?.prefillPrompt as string | undefined;
  const incomingQuestion = (location.state as any)?.questionContext as Question | undefined;

  // Active question context state
  const [activeContextQuestion, setActiveContextQuestion] = useState<Question | null>(
    incomingQuestion || packages[0]?.questions?.[0] || null
  );
  const [showContextModal, setShowContextModal] = useState<boolean>(false);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'm-01',
      sender: 'ai',
      text: `Halo! Saya **AI Tutor LolosCAT**, spesialis persiapan CPNS Formasi **Arsiparis Ahli Pertama** dan SKD (TWK, TIU, TKP).\n\nSaya siap membantu membedah pasal UU No. 43/2009, menjelaskan logika hitungan TIU, atau menganalisis opsi nilai 5 pada soal TKP.\n\nKonteks soal aktif terpasang di atas. Anda dapat memilih template prompt atau mengetik pertanyaan spesifik!`,
      timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [inputPrompt, setInputPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // All available questions across packages & mistakes for context picker
  const allAvailableQuestions = useMemo(() => {
    const list: { source: string; question: Question }[] = [];
    packages.forEach((pkg) => {
      pkg.questions?.forEach((q) => {
        list.push({ source: pkg.title, question: q });
      });
    });
    mistakes.forEach((m) => {
      if (m.question) {
        list.push({ source: 'Mistake Bank (Salah Dijawab)', question: m.question });
      }
    });
    return list;
  }, [packages, mistakes]);

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
  };

  const handleSend = async (customText?: string) => {
    const textToSend = customText || inputPrompt;
    if (!textToSend.trim() || isLoading) return;

    const controller = new AbortController();
    abortControllerRef.current = controller;

    const userMsg: Message = {
      id: 'msg-' + Date.now(),
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputPrompt('');
    setIsLoading(true);

    try {
      const response = await askAITutor(
        textToSend,
        activeContextQuestion
          ? {
              questionText: activeContextQuestion.text,
              options: activeContextQuestion.options,
              correctAnswer: activeContextQuestion.correct_answer,
              subtopic: activeContextQuestion.subtopic,
              category: activeContextQuestion.category,
            }
          : undefined,
        { signal: controller.signal }
      );

      const aiMsg: Message = {
        id: 'msg-ai-' + Date.now(),
        sender: 'ai',
        text: response,
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        setMessages((prev) => [
          ...prev,
          {
            id: 'msg-err-' + Date.now(),
            sender: 'ai',
            text: `❌ Error: ${err.message || 'Gagal berkomunikasi dengan AI.'}`,
            timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      }
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  useEffect(() => {
    if (incomingPrefill && incomingPrefill.trim()) {
      handleSend(incomingPrefill);
    }
  }, [incomingPrefill]);

  const handleTemplateClick = (template: string) => {
    let prompt = '';
    if (template === 'explain') {
      prompt = activeContextQuestion
        ? `Tolong jelaskan konsep dasar dan pembuktian logis dari soal berikut:\n"${activeContextQuestion.text}"`
        : `Tolong jelaskan secara mendalam konsep dan materi kearsipan/SKD agar mudah dipahami.`;
    } else if (template === 'tkp') {
      prompt = activeContextQuestion
        ? `Tolong bedah setiap opsi A s.d. E pada soal ini, jelaskan bobot nilai 1 sampai 5, serta alasan logis mengapa opsi nilai 5 paling ideal bagi ASN.`
        : `Tolong jelaskan indikator penilaian TKP dan trik memilih opsi bernilai 5 poin.`;
    } else if (template === 'analogy') {
      prompt = activeContextQuestion
        ? `Tolong buatkan analogi sederhana dalam kehidupan sehari-hari atau jembatan keledai untuk menghafal materi/rumus pada soal ini.`
        : `Tolong buatkan analogi sederhana untuk mempermudah menghafal materi CPNS.`;
    } else if (template === 'regulasi') {
      prompt = `Tolong ringkas pasal-pasal inti UU No. 43 Tahun 2009 dan Norma ANRI terkait formasi Arsiparis Ahli Pertama beserta poin kunci yang sering diujikan di SKB.`;
    }
    handleSend(prompt);
  };

  return (
    <div className="p-4 md:p-container-padding max-w-4xl mx-auto flex flex-col h-[calc(100vh-4rem)]">
      {/* Header Bar */}
      <div className="flex items-center justify-between border-b border-surface-border pb-3 shrink-0">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display-lg text-xl md:text-2xl font-bold text-on-surface">
              AI Tutor Workspace
            </h2>
            <span className="text-[10px] font-label-caps px-2.5 py-0.5 bg-surface-container-high text-on-surface rounded-full border border-surface-border font-bold font-data-mono">
              BYOK · {aiConfig.provider === 'gemini' ? (aiConfig.geminiModel || 'Gemini 3.7 Flash') : (aiConfig.groqModel || 'Qwen 3.6 27B')}
            </span>
          </div>
          <p className="text-xs text-secondary mt-0.5">
            Asisten cerdas pendamping belajar formasi Arsiparis Ahli Pertama &amp; SKD CAT
          </p>
        </div>

        <button
          onClick={() => navigate('/settings')}
          className="flex items-center gap-1 text-xs border border-surface-border bg-surface-container-low px-3 py-1.5 rounded-lg font-bold hover:bg-surface-container transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]">key</span>
          <span>Atur API Key</span>
        </button>
      </div>

      {/* ACTIVE CONTEXT BANNER */}
      <div className="py-2.5 shrink-0 border-b border-surface-border">
        {activeContextQuestion ? (
          <div className="card-util p-3 bg-primary/5 border border-primary/20 rounded-xl flex items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <span className="px-2 py-0.5 bg-primary text-on-primary font-bold text-[10px] rounded-md shrink-0 font-label-caps">
                {activeContextQuestion.category}
              </span>
              <div className="truncate">
                <span className="text-xs font-bold text-on-surface block truncate">
                  {activeContextQuestion.subtopic ? `${activeContextQuestion.subtopic} — ` : ''}
                  {activeContextQuestion.text}
                </span>
                <span className="text-[10px] text-secondary font-data-mono">
                  Kunci: Opsi {activeContextQuestion.correct_answer || '-'} · {activeContextQuestion.options?.length || 0} Pilihan
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowContextModal(true)}
                className="px-2.5 py-1 bg-surface-bright border border-surface-border rounded-lg text-xs font-bold text-primary hover:bg-primary/10 transition-colors cursor-pointer"
              >
                Ganti Soal
              </button>
              <button
                type="button"
                onClick={() => setActiveContextQuestion(null)}
                className="p-1 text-secondary hover:text-status-danger rounded-lg cursor-pointer"
                title="Hapus Konteks"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="p-2.5 bg-surface-container-low border border-surface-border rounded-xl flex items-center justify-between text-xs text-secondary">
            <span>Tidak ada konteks soal aktif (Mode Diskusi Bebas).</span>
            <button
              type="button"
              onClick={() => setShowContextModal(true)}
              className="px-3 py-1 bg-primary text-on-primary font-bold text-xs rounded-lg hover:bg-surface-tint transition-colors cursor-pointer"
            >
              + Pasang Konteks Soal
            </button>
          </div>
        )}
      </div>

      {/* Quick Prompt Templates */}
      <div className="py-2.5 flex flex-wrap gap-2 shrink-0 border-b border-surface-border text-xs">
        <button
          onClick={() => handleTemplateClick('explain')}
          className="px-3 py-1.5 bg-surface-container-lowest border border-surface-border hover:border-primary rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer font-medium"
        >
          <span className="material-symbols-outlined text-[16px] text-primary">menu_book</span>
          <span>Jelaskan Soal</span>
        </button>

        <button
          onClick={() => handleTemplateClick('tkp')}
          className="px-3 py-1.5 bg-surface-container-lowest border border-surface-border hover:border-primary rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer font-medium"
        >
          <span className="material-symbols-outlined text-[16px] text-exam-uncertain">stars</span>
          <span>Analisis Opsi TKP (1-5)</span>
        </button>

        <button
          onClick={() => handleTemplateClick('analogy')}
          className="px-3 py-1.5 bg-surface-container-lowest border border-surface-border hover:border-primary rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer font-medium"
        >
          <span className="material-symbols-outlined text-[16px] text-blue-600">lightbulb</span>
          <span>Buat Analogi Sederhana</span>
        </button>

        <button
          onClick={() => handleTemplateClick('regulasi')}
          className="px-3 py-1.5 bg-surface-container-lowest border border-surface-border hover:border-primary rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer font-medium"
        >
          <span className="material-symbols-outlined text-[16px] text-status-success">gavel</span>
          <span>Bedah Regulasi ANRI</span>
        </button>
      </div>

      {/* Messages List */}
      <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex gap-3 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {m.sender === 'ai' && (
              <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 shadow-sm">
                <span className="material-symbols-outlined text-[18px]">psychology</span>
              </div>
            )}

            <div
              className={`max-w-[85%] rounded-2xl p-4 text-xs md:text-sm leading-relaxed border ${
                m.sender === 'user'
                  ? 'bg-primary text-on-primary border-primary shadow-sm'
                  : 'bg-surface-container-lowest text-on-surface border-surface-border shadow-sm'
              }`}
            >
              {m.sender === 'ai' ? (
                <MarkdownRenderer content={m.text} />
              ) : (
                <div className="whitespace-pre-line font-medium">{m.text}</div>
              )}
              <div
                className={`mt-2 text-[10px] font-data-mono text-right ${
                  m.sender === 'user' ? 'text-white/70' : 'text-secondary'
                }`}
              >
                {m.timestamp}
              </div>
            </div>

            {m.sender === 'user' && (
              <div className="w-8 h-8 rounded-full bg-surface-container-high text-on-surface flex items-center justify-center shrink-0 border border-surface-border font-bold text-xs shadow-sm">
                U
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex gap-3 items-center text-xs text-secondary">
            <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 shadow-sm">
              <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
            </div>
            <div className="bg-surface-container-lowest p-3 rounded-xl border border-surface-border shadow-sm">
              AI Tutor sedang membedah konsep &amp; regulasi...
            </div>
          </div>
        )}
      </div>

      {/* Input Box */}
      <div className="pt-3 border-t border-surface-border shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            placeholder="Tanyakan konsep kearsipan, rumus cepat TIU, atau pasal UU 43/2009..."
            className="flex-1 px-4 py-2.5 border border-surface-border rounded-xl text-xs md:text-sm bg-surface-container-lowest text-on-surface focus:outline-none focus:border-primary shadow-sm"
          />
          {isLoading ? (
            <button
              type="button"
              onClick={handleStop}
              className="px-4 py-2.5 bg-status-danger text-white rounded-xl font-bold text-xs md:text-sm hover:bg-red-800 transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">stop_circle</span>
              <span>Berhenti</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={!inputPrompt.trim()}
              className="px-5 py-2.5 bg-primary text-on-primary rounded-xl font-bold text-xs md:text-sm hover:bg-surface-tint transition-colors flex items-center gap-1.5 disabled:opacity-40 shadow-sm cursor-pointer"
            >
              <span>Kirim</span>
              <span className="material-symbols-outlined text-[16px]">send</span>
            </button>
          )}
        </form>
      </div>

      {/* CONTEXT SELECTOR MODAL */}
      {showContextModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-surface-container-lowest border border-surface-border rounded-2xl max-w-xl w-full p-5 shadow-2xl space-y-4 max-h-[80vh] flex flex-col animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <h3 className="font-headline-md text-base font-bold text-on-surface">
                Pilih Konteks Soal untuk AI Tutor
              </h3>
              <button
                onClick={() => setShowContextModal(false)}
                className="text-secondary hover:text-on-surface p-1 cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1 text-xs">
              {allAvailableQuestions.map((item, idx) => (
                <div
                  key={idx}
                  onClick={() => {
                    setActiveContextQuestion(item.question);
                    setShowContextModal(false);
                  }}
                  className="p-3 border border-surface-border bg-surface-container-low hover:bg-primary/5 hover:border-primary rounded-xl cursor-pointer transition-all space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[10px] px-2 py-0.5 bg-surface-container rounded font-label-caps">
                      {item.question.category} · {item.question.subtopic || 'Umum'}
                    </span>
                    <span className="text-[10px] text-secondary font-data-mono truncate max-w-[200px]">
                      {item.source}
                    </span>
                  </div>
                  <p className="text-on-surface line-clamp-2 font-medium">
                    {item.question.text}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2 border-t border-surface-border">
              <button
                onClick={() => setShowContextModal(false)}
                className="px-4 py-2 border border-surface-border rounded-xl text-xs font-bold hover:bg-surface-container cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
