import { describe, expect, it } from 'vitest';
import {
  extractJsonPath,
  runBuiltInTool,
  validateSafeExternalUrl,
} from './tools';

describe('validateSafeExternalUrl', () => {
  it('allows public https URLs', () => {
    const url = validateSafeExternalUrl('https://api.github.com/zen');
    expect(url.hostname).toBe('api.github.com');
  });

  it('blocks localhost and private IPs', () => {
    expect(() => validateSafeExternalUrl('http://localhost:3000/api')).toThrow(/SSRF/i);
    expect(() => validateSafeExternalUrl('http://127.0.0.1:8080')).toThrow(/SSRF/i);
    expect(() => validateSafeExternalUrl('http://192.168.1.1')).toThrow(/SSRF/i);
    expect(() => validateSafeExternalUrl('file:///etc/passwd')).toThrow(/protocol/i);
  });
});

describe('extractJsonPath', () => {
  it('extracts nested JSON fields', () => {
    const json = JSON.stringify({ user: { name: 'Ada', role: 'Admin' } });
    expect(extractJsonPath(json, 'user.name')).toBe('Ada');
  });

  it('supports {{input}} template fallback for plain text', () => {
    expect(extractJsonPath('hello', 'Summary: {{input}}!')).toBe('Summary: hello!');
  });
});

describe('runBuiltInTool', () => {
  it('formats markdown sections', async () => {
    const res = await runBuiltInTool({
      toolKind: 'markdown_format',
      config: 'Report',
      upstreamInput: 'All checks passed.',
    });
    expect(res).toBe('## Report\n\nAll checks passed.');
  });
});
