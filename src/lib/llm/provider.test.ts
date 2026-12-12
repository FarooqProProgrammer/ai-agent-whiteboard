import { describe, expect, it } from 'vitest';
import { defaultModelForProvider, streamAgentResponse } from './provider';

describe('LLM provider adapter', () => {
  it('returns sensible default models including openai-compatible', () => {
    expect(defaultModelForProvider('openai-compatible')).toBe('llama3.2');
    expect(defaultModelForProvider('openai')).toBe('gpt-4o-mini');
    expect(defaultModelForProvider('gemini')).toBe('gemini-2.5-flash');
  });

  it('streams chunks in demo mode', async () => {
    const chunks: string[] = [];
    const result = await streamAgentResponse({
      settings: {
        provider: 'demo',
        baseUrl: '',
        apiKey: '',
        model: 'demo-agent-v1',
        temperature: 0.5,
      },
      role: 'Researcher',
      label: 'Lead Researcher',
      systemPrompt: 'Analyze topic',
      userPrompt: 'Compare local vs cloud agents',
      onChunk: (c) => chunks.push(c),
    });

    expect(chunks.length).toBeGreaterThan(5);
    expect(result).toContain('Research Findings');
    expect(chunks.join('')).toBe(result);
  });
});
