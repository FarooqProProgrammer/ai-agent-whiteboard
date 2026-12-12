import { describe, expect, it } from 'vitest';
import { pushHistory, stepRedo, stepUndo, type HistoryState } from './history';

describe('history undo/redo', () => {
  it('supports push, undo, and redo', () => {
    let history: HistoryState = { past: [], future: [] };
    const snap1 = { nodes: [], edges: [], strokes: [] };
    const snap2 = {
      nodes: [
        {
          id: 'n1',
          type: 'note',
          position: { x: 0, y: 0 },
          data: { kind: 'note' as const, label: 'Note', text: 'Hi' },
        },
      ],
      edges: [],
      strokes: [],
    };

    history = pushHistory(history, snap1);
    const undone = stepUndo(history, snap2);
    expect(undone.snapshot).toEqual(snap1);

    const redone = stepRedo(undone.history, snap1);
    expect(redone.snapshot).toEqual(snap2);
  });
});
