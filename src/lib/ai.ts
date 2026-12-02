import { AIConfig } from '../types';

const AI_CONFIG_KEY = 'loloscat_ai_config';

export interface ModelOption {
  id: string;
  name: string;
  badge?: string;
  speed?: string;
  contextWindow?: string;
}

export const GEMINI_MODELS: ModelOption[] = [
  { id: 'gemini-3.7-flash', name: 'Gemini 3.7 Flash', badge: 'Latest & Recommended', contextWindow: '250K' },
  { id: 'gemini-3.6-flash', name: 'Gemini 3.6 Flash', contextWindow: '250K' },
  { id: 'gemini-3.5-flash', name: 'Gemini 3.5 Flash', contextWindow: '250K' },
  { id: 'gemini-3.5-flash-lite', name: 'Gemini 3.5 Flash Lite', badge: 'Fast Lite', contextWindow: '250K' },
  { id: 'gemini-3.1-flash-lite', name: 'Gemini 3.1 Flash Lite', contextWindow: '250K' },
  { id: 'gemini-3-flash', name: 'Gemini 3 Flash', contextWindow: '250K' },
  { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash', contextWindow: '250K' },
  { id: 'gemini-2.5-flash-lite', name: 'Gemini 2.5 Flash Lite', contextWindow: '250K' },
  { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro', badge: 'High Reasoning', contextWindow: '250K' },
  { id: 'gemini-2.0-flash', name: 'Gemini 2 Flash (2.0)', contextWindow: '250K' },
  { id: 'gemini-2.0-flash-lite', name: 'Gemini 2 Flash Lite', contextWindow: '250K' },
  { id: 'gemma-4-26b', name: 'Gemma 4 26B', badge: 'Open Model', contextWindow: '16K' },
  { id: 'gemma-4-31b', name: 'Gemma 4 31B', badge: 'Open Model', contextWindow: '16K' },
];

export const GROQ_MODELS: ModelOption[] = [
  { id: 'qwen/qwen3.6-27b', name: 'Qwen 3.6 27B', badge: 'High Speed 500 T/s', speed: '500 T/s', contextWindow: '131K' },
  { id: 'minimaxai/minimax-m2.7', name: 'MiniMax M2.7', badge: 'Enterprise 260 T/s', speed: '260 T/s', contextWindow: '196K' },
  { id: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B Versatile', badge: 'Meta AI', contextWindow: '128K' },
  { id: 'llama-3.1-8b-instant', name: 'Llama 3.1 8B Instant', badge: 'Ultra Fast', contextWindow: '128K' },
  { id: 'canopylabs/orpheus-v1-english', name: 'Canopy Labs Orpheus V1 English', contextWindow: '4K' },
  { id: 'canopylabs/orpheus-arabic-saudi', name: 'Canopy Labs Orpheus Arabic Saudi', contextWindow: '4K' },
  { id: 'meta-llama/llama-prompt-guard-2-86m', name: 'Prompt Guard 2 86M', contextWindow: '512' },
];

function getGlobalAIConfigDefaults(): {
  defaultProvider: 'gemini' | 'groq';
  defaultGeminiModel: string;
  defaultGroqModel: string;
  systemPromptOverride: string;
} {
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem('loloscat_app_settings');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.ai_global_config) {
          return {
            defaultProvider: parsed.ai_global_config.defaultProvider || 'gemini',
            defaultGeminiModel: parsed.ai_global_config.defaultGeminiModel || 'gemini-3.7-flash',
            defaultGroqModel: parsed.ai_global_config.defaultGroqModel || 'qwen/qwen3.6-27b',
            systemPromptOverride: parsed.ai_global_config.systemPromptOverride || '',
          };
        }
      }
    } catch {}
  }
  return {
    defaultProvider: 'gemini',
    defaultGeminiModel: 'gemini-3.7-flash',
    defaultGroqModel: 'qwen/qwen3.6-27b',
    systemPromptOverride: '',
  };
}

export function getAIConfig(): AIConfig {
  const globalDefaults = getGlobalAIConfigDefaults();
  if (typeof localStorage !== 'undefined') {
    const stored = localStorage.getItem(AI_CONFIG_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        return {
          provider: parsed.provider || globalDefaults.defaultProvider,
          geminiApiKey: parsed.geminiApiKey || (typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env.VITE_GEMINI_API_KEY : '') || '',
          groqApiKey: parsed.groqApiKey || (typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env.VITE_GROQ_API_KEY : '') || '',
          geminiModel: parsed.geminiModel || parsed.model || globalDefaults.defaultGeminiModel,
          groqModel: parsed.groqModel || globalDefaults.defaultGroqModel,
          model: parsed.model || (parsed.provider === 'groq' ? (parsed.groqModel || globalDefaults.defaultGroqModel) : (parsed.geminiModel || globalDefaults.defaultGeminiModel)),
        };
      } catch {
        // ignore
      }
    }
  }
  return {
    provider: globalDefaults.defaultProvider,
    geminiApiKey: typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env.VITE_GEMINI_API_KEY || '' : '',
    groqApiKey: typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env.VITE_GROQ_API_KEY || '' : '',
    geminiModel: globalDefaults.defaultGeminiModel,
    groqModel: globalDefaults.defaultGroqModel,
    model: globalDefaults.defaultProvider === 'groq' ? globalDefaults.defaultGroqModel : globalDefaults.defaultGeminiModel,
  };
}

export function saveAIConfig(config: Partial<AIConfig>) {
  const current = getAIConfig();
  const updated: AIConfig = {
    ...current,
    ...config,
    geminiApiKey: config.geminiApiKey !== undefined ? config.geminiApiKey.trim() : current.geminiApiKey,
    groqApiKey: config.groqApiKey !== undefined ? config.groqApiKey.trim() : current.groqApiKey,
    geminiModel: config.geminiModel || current.geminiModel || 'gemini-3.7-flash',
    groqModel: config.groqModel || current.groqModel || 'qwen/qwen3.6-27b',
    model: config.provider === 'groq'
      ? (config.groqModel || current.groqModel || 'qwen/qwen3.6-27b')
      : (config.geminiModel || current.geminiModel || 'gemini-3.7-flash'),
  };
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(updated));
  }
  return updated;
}

export function clearAIConfig(): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(AI_CONFIG_KEY);
  }
}

export interface AIOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
}

export async function askAITutor(
  prompt: string,
  context?: {
    questionText?: string;
    options?: { key: string; text: string; score?: number }[];
    correctAnswer?: string;
    subtopic?: string;
    category?: string;
  },
  options?: AIOptions
): Promise<string> {
  const config = getAIConfig();
  const timeoutMs = options?.timeoutMs || 30000;

  const globalOverride = getGlobalAIConfigDefaults().systemPromptOverride;
  let systemPrompt = `Anda adalah Tutor AI Ahli Persiapan Ujian CPNS Indonesia, spesialisasi dalam SKD (TWK, TIU, TKP) dan SKB Multi-Formasi (termasuk Statistisi Ahli Pertama BPS, UU No. 16 Tahun 1997 tentang Statistik, serta formasi teknis lainnya).
Gaya penyampaian Anda ramah, analitis, sistematis, to-the-point, dan berorientasi pada pemahaman konsep serta regulasi resmi.
Selalu format jawaban menggunakan Markdown yang rapi dengan poin-poin dan rumus LaTeX ($...$) bila diperlukan.${globalOverride ? `\n\nInstruksi Tambahan Administrator:\n${globalOverride}` : ''}`;

  if (context) {
    systemPrompt += `\n\nKonteks Soal Saat Ini:
- Kategori: ${context.category || '-'}
- Subtopik: ${context.subtopic || '-'}
- Soal: ${context.questionText || '-'}
- Opsi Jawaban: ${context.options?.map((o) => `${o.key}. ${o.text}${o.score !== undefined ? ` (Skor: ${o.score})` : ''}`).join(' | ') || '-'}
- Kunci Jawaban: ${context.correctAnswer || '-'}`;
  }

  // 1. Google Gemini API (BYOK)
  if (config.provider === 'gemini') {
    const apiKey = config.geminiApiKey || import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      return `**API Key Gemini Belum Dikonfigurasi**\n\nSilakan masukkan Google Gemini API Key Anda (Free Tier) di menu **Settings** atau klik tombol pengaturan di pojok kanan atas.`;
    }

    const selectedModel = config.geminiModel || config.model || 'gemini-3.7-flash';
    
    // Candidate fallbacks in case a preview version is not available in user region/tier
    const candidateModels = Array.from(
      new Set([
        selectedModel,
        'gemini-3.7-flash',
        'gemini-3.6-flash',
        'gemini-3.5-flash',
        'gemini-2.5-flash',
        'gemini-2.0-flash',
        'gemini-2.0-flash-exp',
      ])
    );

    for (const modelName of candidateModels) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      // Combine user signal with timeout signal
      if (options?.signal) {
        options.signal.addEventListener('abort', () => controller.abort(), { once: true });
      }

      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [
                {
                  role: 'user',
                  parts: [{ text: `${systemPrompt}\n\nPertanyaan/Instruksi Pengguna:\n${prompt}` }],
                },
              ],
              generationConfig: {
                temperature: 0.4,
                maxOutputTokens: 1500,
              },
            }),
          }
        );

        clearTimeout(timeoutId);

        if (response.status === 429) {
          console.warn(`Gemini rate limit 429 on ${modelName}, backing off before next candidate...`);
          await new Promise((r) => setTimeout(r, 1200));
          continue;
        }

        const data = await response.json();
        if (data.candidates && data.candidates[0]?.content?.parts?.[0]?.text) {
          return data.candidates[0].content.parts[0].text;
        }

        // If 404 model not found, silently try next candidate
        if (data.error && data.error.code === 404) {
          console.warn(`Model ${modelName} not found, trying next model in list...`);
          continue;
        }

        if (data.error) {
          return `**Error Gemini API (${modelName}):** ${data.error.message || 'Gagal menghasilkan tanggapan.'}`;
        }
      } catch (err: any) {
        clearTimeout(timeoutId);
        if (err.name === 'AbortError') {
          return `**Permintaan Dibatalkan / Timeout:** Pemrosesan AI memakan waktu lebih dari ${timeoutMs / 1000} detik atau dihentikan pengguna.`;
        }
        console.warn(`Fetch error with model ${modelName}:`, err);
      }
    }

    return `**Gagal menghubungi Gemini API:** Seluruh model yang dicoba tidak merespons. Pastikan API key Anda valid dan kuota mencukupi.`;
  }

  // 2. Groq Cloud API (BYOK)
  if (config.provider === 'groq') {
    const apiKey = config.groqApiKey || import.meta.env.VITE_GROQ_API_KEY;
    if (!apiKey) {
      return `**API Key Groq Belum Dikonfigurasi**\n\nSilakan masukkan Groq Cloud API Key Anda di menu **Settings**.`;
    }

    const selectedModel = config.groqModel || config.model || 'qwen/qwen3.6-27b';
    
    // Candidate fallbacks for Groq
    const candidateModels = Array.from(
      new Set([
        selectedModel,
        'qwen/qwen3.6-27b',
        'llama-3.3-70b-versatile',
        'llama-3.1-8b-instant',
        'minimaxai/minimax-m2.7',
      ])
    );

    for (const modelName of candidateModels) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      if (options?.signal) {
        options.signal.addEventListener('abort', () => controller.abort(), { once: true });
      }

      try {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          signal: controller.signal,
          body: JSON.stringify({
            model: modelName,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: prompt },
            ],
            temperature: 0.3,
            max_tokens: 1500,
          }),
        });

        clearTimeout(timeoutId);

        if (response.status === 429) {
          console.warn(`Groq rate limit 429 on ${modelName}, backing off...`);
          await new Promise((r) => setTimeout(r, 1200));
          continue;
        }

        const data = await response.json();
        if (data.choices && data.choices[0]?.message?.content) {
          return data.choices[0].message.content;
        }

        if (data.error && data.error.code === 'model_not_found') {
          console.warn(`Groq model ${modelName} not found, trying fallback...`);
          continue;
        }

        if (data.error) {
          return `**Error Groq API (${modelName}):** ${data.error.message || 'Gagal menghasilkan tanggapan.'}`;
        }
      } catch (err: any) {
        clearTimeout(timeoutId);
        if (err.name === 'AbortError') {
          return `**Permintaan Dibatalkan / Timeout:** Pemrosesan AI memakan waktu lebih dari ${timeoutMs / 1000} detik atau dihentikan pengguna.`;
        }
        console.warn(`Fetch error with Groq model ${modelName}:`, err);
      }
    }

    return `**Gagal menghubungi Groq API:** Seluruh model Groq yang dicoba tidak merespons. Pastikan API key Anda valid.`;
  }

  return 'Silakan pilih provider AI dan atur API key pada menu Pengaturan.';
}

