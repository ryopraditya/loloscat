import { describe, it, expect } from 'vitest';
import { GEMINI_MODELS, GROQ_MODELS, getAIConfig, saveAIConfig } from '../lib/ai';

describe('AI Integration (ai.ts)', () => {
  it('contains comprehensive Gemini and Groq models', () => {
    expect(GEMINI_MODELS.length).toBeGreaterThan(5);
    expect(GROQ_MODELS.length).toBeGreaterThan(3);
    expect(GEMINI_MODELS.some((m) => m.id === 'gemini-3.7-flash')).toBe(true);
    expect(GROQ_MODELS.some((m) => m.id === 'qwen/qwen3.6-27b')).toBe(true);
  });

  it('reads default configuration cleanly without errors', () => {
    const config = getAIConfig();
    expect(config.provider).toBeDefined();
    expect(config.model).toBeDefined();
  });
});
