import type { LLMProvider, ProviderSettings } from '@/types/whiteboard';

export interface GenerateAgentParams {
  settings: ProviderSettings;
  role: string;
  label: string;
  systemPrompt: string;
  userPrompt: string;
  modelOverride?: string;
  temperatureOverride?: number;
  signal?: AbortSignal;
  onChunk?: (chunk: string) => void;
}

function resolveProviderConfig(settings: ProviderSettings, modelOverride?: string) {
  const provider: LLMProvider = settings.provider || 'demo';
  const model = (modelOverride && modelOverride.trim()) || settings.model;

  let baseUrl = settings.baseUrl?.trim() || '';
  let apiKey = settings.apiKey?.trim() || '';

  if (provider === 'openai-compatible') {
    baseUrl = baseUrl || process.env.OPENAI_COMPATIBLE_BASE_URL || 'http://localhost:11434/v1';
    apiKey = apiKey || process.env.OPENAI_COMPATIBLE_API_KEY || '';
  } else if (provider === 'openai') {
    baseUrl = 'https://api.openai.com/v1';
    apiKey = apiKey || process.env.OPENAI_API_KEY || '';
  } else if (provider === 'gemini') {
    apiKey = apiKey || process.env.GEMINI_API_KEY || '';
  } else if (provider === 'anthropic') {
    apiKey = apiKey || process.env.ANTHROPIC_API_KEY || '';
  }

  return {
    provider,
    baseUrl: baseUrl.replace(/\/+$/, ''),
    apiKey,
    model: model || defaultModelForProvider(provider),
    temperature: settings.temperature ?? 0.5,
  };
}

export function defaultModelForProvider(provider: LLMProvider): string {
  switch (provider) {
    case 'openai-compatible':
      return process.env.OPENAI_COMPATIBLE_MODEL || 'llama3.2';
    case 'openai':
      return 'gpt-4o-mini';
    case 'gemini':
      return 'gemini-2.5-flash';
    case 'anthropic':
      return 'claude-3-5-sonnet-latest';
    case 'demo':
    default:
      return 'demo-agent-v1';
  }
}

async function streamDemoResponse(
  params: GenerateAgentParams
): Promise<string> {
  const roleLower = `${params.role} ${params.label}`.toLowerCase();
  const snippet = params.userPrompt.trim().slice(0, 180).replace(/\s+/g, ' ');

  let responseText: string;

  if (roleLower.includes('research')) {
    responseText = [
      `### Research Findings (${params.label})`,
      `**Context analyzed:** "${snippet}${params.userPrompt.length > 180 ? '...' : ''}"`,
      '',
      '- **Key Pattern 1:** Modular DAG orchestration enables deterministic step-by-step inspection and isolated retries.',
      '- **Key Pattern 2:** Local-first / OpenAI-compatible endpoints reduce vendor lock-in and support private data workflows.',
      '- **Evidence:** Explicit typed handoffs between agents cut prompt-drift errors by keeping each role focused.',
    ].join('\n');
  } else if (roleLower.includes('critic') || roleLower.includes('skeptic') || roleLower.includes('security')) {
    responseText = [
      `### Risk & Critique (${params.label})`,
      `**Target reviewed:** "${snippet}${params.userPrompt.length > 180 ? '...' : ''}"`,
      '',
      '- **Risk 1 (Latency & Token Cost):** Multi-agent fan-out multiplies round-trips; keep prompts concise and stream early.',
      '- **Risk 2 (Input Validation):** External HTTP tools and API keys must enforce URL allowlists / SSRF guards and avoid disk persistence.',
      '- **Recommendation:** Add explicit fallback branches via Router nodes for low-confidence or missing-data paths.',
    ].join('\n');
  } else if (roleLower.includes('synth') || roleLower.includes('lead') || roleLower.includes('pm')) {
    responseText = [
      `### Synthesized Brief (${params.label})`,
      '',
      '1. **Recommendation:** Adopt a hybrid DAG architecture with conditional routing and OpenAI-compatible model endpoints.',
      '2. **Core Strengths:** Clear separation of concerns across Researcher, Critic, and Synthesizer nodes with live observability.',
      '3. **Next Actions:**',
      '   - Configure your preferred OpenAI-compatible Base URL (Ollama, LM Studio, OpenRouter, or vLLM) in Settings.',
      '   - Run end-to-end verification and export the board JSON for team sharing.',
    ].join('\n');
  } else {
    responseText = [
      `### ${params.label} (${params.role || 'Agent'})`,
      `Processed upstream input (${params.userPrompt.length} chars) using **Demo Mode**.`,
      '',
      `- **Directive:** ${params.systemPrompt.slice(0, 120) || 'General assistance'}`,
      `- **Summary:** Completed analysis of "${snippet}${params.userPrompt.length > 180 ? '...' : ''}" with structured handoff ready for downstream nodes.`,
    ].join('\n');
  }

  const tokens = responseText.split(/(\s+)/);
  for (const token of tokens) {
    if (params.signal?.aborted) {
      throw new Error('Execution aborted');
    }
    params.onChunk?.(token);
    await new Promise((resolve) => setTimeout(resolve, 18));
  }

  return responseText;
}

async function streamOpenAICompatible(
  config: ReturnType<typeof resolveProviderConfig>,
  params: GenerateAgentParams
): Promise<string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (config.apiKey) {
    headers['Authorization'] = `Bearer ${config.apiKey}`;
  }

  const res = await fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers,
    signal: params.signal,
    body: JSON.stringify({
      model: config.model,
      temperature: params.temperatureOverride ?? config.temperature,
      stream: true,
      messages: [
        ...(params.systemPrompt
          ? [{ role: 'system', content: params.systemPrompt }]
          : []),
        { role: 'user', content: params.userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new Error(
      `OpenAI-compatible API error (${res.status}): ${errBody.slice(0, 300) || res.statusText}`
    );
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('text/event-stream') || !res.body) {
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = json.choices?.[0]?.message?.content || '';
    if (text) params.onChunk?.(text);
    return text;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const payload = trimmed.slice(5).trim();
      if (payload === '[DONE]') continue;
      try {
        const parsed = JSON.parse(payload) as {
          choices?: Array<{ delta?: { content?: string } }>;
        };
        const delta = parsed.choices?.[0]?.delta?.content;
        if (delta) {
          fullText += delta;
          params.onChunk?.(delta);
        }
      } catch {
        // Ignore partial SSE lines
      }
    }
  }

  return fullText;
}

async function streamGemini(
  config: ReturnType<typeof resolveProviderConfig>,
  params: GenerateAgentParams
): Promise<string> {
  if (!config.apiKey) {
    throw new Error('Gemini API key is required. Configure it in Settings or GEMINI_API_KEY.');
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    config.model
  )}:streamGenerateContent?alt=sse&key=${encodeURIComponent(config.apiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: params.signal,
    body: JSON.stringify({
      ...(params.systemPrompt
        ? { systemInstruction: { parts: [{ text: params.systemPrompt }] } }
        : {}),
      contents: [{ role: 'user', parts: [{ text: params.userPrompt }] }],
      generationConfig: {
        temperature: params.temperatureOverride ?? config.temperature,
      },
    }),
  });

  if (!res.ok || !res.body) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`Gemini API error (${res.status}): ${errBody.slice(0, 300)}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      try {
        const parsed = JSON.parse(trimmed.slice(5).trim()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = parsed.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          fullText += text;
          params.onChunk?.(text);
        }
      } catch {
        // Ignore partial chunks
      }
    }
  }

  return fullText;
}

async function streamAnthropic(
  config: ReturnType<typeof resolveProviderConfig>,
  params: GenerateAgentParams
): Promise<string> {
  if (!config.apiKey) {
    throw new Error('Anthropic API key is required. Configure it in Settings or ANTHROPIC_API_KEY.');
  }

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': config.apiKey,
      'anthropic-version': '2023-06-01',
    },
    signal: params.signal,
    body: JSON.stringify({
      model: config.model,
      max_tokens: 1024,
      temperature: params.temperatureOverride ?? config.temperature,
      stream: true,
      ...(params.systemPrompt ? { system: params.systemPrompt } : {}),
      messages: [{ role: 'user', content: params.userPrompt }],
    }),
  });

  if (!res.ok || !res.body) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`Anthropic API error (${res.status}): ${errBody.slice(0, 300)}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      try {
        const parsed = JSON.parse(trimmed.slice(5).trim()) as {
          type?: string;
          delta?: { text?: string };
        };
        if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
          fullText += parsed.delta.text;
          params.onChunk?.(parsed.delta.text);
        }
      } catch {
        // Ignore partial chunks
      }
    }
  }

  return fullText;
}

export async function streamAgentResponse(
  params: GenerateAgentParams
): Promise<string> {
  const config = resolveProviderConfig(params.settings, params.modelOverride);

  switch (config.provider) {
    case 'demo':
      return streamDemoResponse(params);
    case 'openai-compatible':
    case 'openai':
      return streamOpenAICompatible(config, params);
    case 'gemini':
      return streamGemini(config, params);
    case 'anthropic':
      return streamAnthropic(config, params);
    default:
      return streamDemoResponse(params);
  }
}
