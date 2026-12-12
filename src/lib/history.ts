import type {
  FreehandStroke,
  WhiteboardEdge,
  WhiteboardNode,
} from '@/types/whiteboard';

export interface BoardSnapshot {
  nodes: WhiteboardNode[];
  edges: WhiteboardEdge[];
  strokes: FreehandStroke[];
}

export interface HistoryState {
  past: BoardSnapshot[];
  future: BoardSnapshot[];
}

const MAX_HISTORY = 40;

export function pushHistory(
  history: HistoryState,
  snapshot: BoardSnapshot
): HistoryState {
  const nextPast = [...history.past, snapshot].slice(-MAX_HISTORY);
  return {
    past: nextPast,
    future: [],
  };
}

export function stepUndo(
  history: HistoryState,
  current: BoardSnapshot
): { history: HistoryState; snapshot: BoardSnapshot | null } {
  if (history.past.length === 0) {
    return { history, snapshot: null };
  }
  const previous = history.past[history.past.length - 1];
  return {
    history: {
      past: history.past.slice(0, -1),
      future: [current, ...history.future].slice(0, MAX_HISTORY),
    },
    snapshot: previous,
  };
}

export function stepRedo(
  history: HistoryState,
  current: BoardSnapshot
): { history: HistoryState; snapshot: BoardSnapshot | null } {
  if (history.future.length === 0) {
    return { history, snapshot: null };
  }
  const next = history.future[0];
  return {
    history: {
      past: [...history.past, current].slice(-MAX_HISTORY),
      future: history.future.slice(1),
    },
    snapshot: next,
  };
}
