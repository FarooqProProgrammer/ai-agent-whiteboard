import type { BoardDocument, ProviderSettings } from '@/types/whiteboard';
import { BOARD_TEMPLATES } from './templates';

const BOARDS_KEY = 'ai-whiteboard-boards-v1';
const ACTIVE_BOARD_KEY = 'ai-whiteboard-active-board-v1';
const SETTINGS_KEY = 'ai-whiteboard-settings-v1';
const THEME_KEY = 'ai-whiteboard-theme-v1';

export const DEFAULT_SETTINGS: ProviderSettings = {
  provider: 'demo',
  baseUrl: 'http://localhost:11434/v1',
  apiKey: '',
  model: 'llama3.2',
  temperature: 0.5,
};

export function loadBoards(): BoardDocument[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(BOARDS_KEY);
    if (!raw) {
      const initial = [BOARD_TEMPLATES[0].board()];
      saveBoards(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as BoardDocument[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const initial = [BOARD_TEMPLATES[0].board()];
      saveBoards(initial);
      return initial;
    }
    return parsed;
  } catch {
    return [BOARD_TEMPLATES[0].board()];
  }
}

export function saveBoards(boards: BoardDocument[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BOARDS_KEY, JSON.stringify(boards));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadActiveBoardId(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(ACTIVE_BOARD_KEY);
}

export function saveActiveBoardId(id: string): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(ACTIVE_BOARD_KEY, id);
}

export function loadSettings(): ProviderSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: ProviderSettings): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadTheme(): 'dark' | 'light' {
  if (typeof window === 'undefined') return 'dark';
  const stored = window.localStorage.getItem(THEME_KEY);
  return stored === 'light' ? 'light' : 'dark';
}

export function saveTheme(theme: 'dark' | 'light'): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(THEME_KEY, theme);
}

export function parseImportedBoard(jsonText: string): BoardDocument {
  const parsed = JSON.parse(jsonText) as Partial<BoardDocument>;
  if (!parsed || !Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
    throw new Error('Invalid board JSON: expected nodes and edges arrays.');
  }
  return {
    id: `board-${Date.now()}`,
    name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name : 'Imported Board',
    updatedAt: Date.now(),
    nodes: parsed.nodes,
    edges: parsed.edges,
  };
}
