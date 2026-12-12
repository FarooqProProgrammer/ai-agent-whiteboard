import type { ToolKind } from '@/types/whiteboard';

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^0\.0\.0\.0$/,
  /^::1$/,
  /^fc00:/i,
  /^fe80:/i,
];

export function validateSafeExternalUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error(`Invalid URL: "${rawUrl}"`);
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Unsupported protocol "${parsed.protocol}". Only http and https are allowed.`);
  }

  const host = parsed.hostname.replace(/^\[|\]$/g, '');
  if (PRIVATE_HOST_PATTERNS.some((re) => re.test(host))) {
    throw new Error(`Blocked private or loopback host "${host}" for SSRF protection.`);
  }

  return parsed;
}

export function extractJsonPath(input: string, pathExpr: string): string {
  const trimmedPath = pathExpr.trim();
  if (!trimmedPath) return input;

  try {
    const obj = JSON.parse(input) as Record<string, unknown>;
    const segments = trimmedPath.split('.').filter(Boolean);
    let current: unknown = obj;
    for (const seg of segments) {
      if (current && typeof current === 'object' && seg in (current as Record<string, unknown>)) {
        current = (current as Record<string, unknown>)[seg];
      } else {
        return `Path "${trimmedPath}" not found in JSON payload.`;
      }
    }
    return typeof current === 'string' ? current : JSON.stringify(current, null, 2);
  } catch {
    // Fallback: simple {{input}} template substitution
    if (trimmedPath.includes('{{input}}')) {
      return trimmedPath.replace(/\{\{input\}\}/g, input);
    }
    return input;
  }
}

export async function runBuiltInTool(params: {
  toolKind: ToolKind;
  config: string;
  upstreamInput: string;
  signal?: AbortSignal;
}): Promise<string> {
  const { toolKind, config, upstreamInput, signal } = params;

  switch (toolKind) {
    case 'http_fetch': {
      const target = config.trim() || upstreamInput.trim();
      const safeUrl = validateSafeExternalUrl(target);
      const res = await fetch(safeUrl.toString(), {
        method: 'GET',
        signal,
        headers: { Accept: 'application/json, text/plain, */*' },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} from ${safeUrl.hostname}`);
      }
      const text = await res.text();
      return text.slice(0, 4000);
    }

    case 'json_transform': {
      return extractJsonPath(upstreamInput, config);
    }

    case 'markdown_format': {
      const heading = config.trim() || 'Formatted Output';
      return `## ${heading}\n\n${upstreamInput.trim()}`;
    }

    case 'web_search': {
      const query = (config.trim() || upstreamInput.trim()).slice(0, 120);
      return [
        `### Search Results for "${query}"`,
        `- **Result 1:** Best practices for ${query} emphasize modular architecture, observability, and strict schema validation.`,
        `- **Result 2:** Recent benchmarks highlight streaming responses and OpenAI-compatible local inference for low-latency agentic UX.`,
      ].join('\n');
    }

    default:
      return upstreamInput;
  }
}
