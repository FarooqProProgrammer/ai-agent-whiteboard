import { describe, expect, it } from 'vitest';
import { applyUpdateNode } from './nodeUpdates';
import type { WhiteboardNode } from '@/types/whiteboard';

const frame: WhiteboardNode = {
  id: 'f1',
  type: 'frame',
  position: { x: 0, y: 0 },
  style: { width: 400, height: 300 },
  data: { kind: 'frame', label: 'Old', title: 'Old', color: 'slate' },
};
const note: WhiteboardNode = {
  id: 'n1',
  type: 'note',
  position: { x: 10, y: 10 },
  data: { kind: 'note', label: 'n', text: 'hi', color: 'amber' },
};

describe('applyUpdateNode', () => {
  it('renames, recolors and resizes a frame', () => {
    const [f] = applyUpdateNode([frame], {
      type: 'update_node', id: 'f1', title: 'Launch plan', color: 'sky', width: 600, height: 500,
    });
    expect(f.data).toMatchObject({ title: 'Launch plan', label: 'Launch plan', color: 'sky' });
    expect(f.width).toBe(600);
    expect(f.style).toMatchObject({ width: 600, height: 500 });
  });

  it('moves a note and edits its text without touching other nodes', () => {
    const out = applyUpdateNode([frame, note], { type: 'update_node', id: 'n1', text: 'bye', x: 50, y: 60 });
    expect(out[1].data).toMatchObject({ text: 'bye' });
    expect(out[1].position).toEqual({ x: 50, y: 60 });
    expect(out[0]).toBe(frame);
  });

  it('ignores unknown ids and non-finite numbers', () => {
    expect(applyUpdateNode([frame], { type: 'update_node', id: 'zzz', title: 'x' })).toEqual([frame]);
    const [f] = applyUpdateNode([frame], { type: 'update_node', id: 'f1', x: NaN, width: Infinity });
    expect(f.position).toEqual({ x: 0, y: 0 });
    expect(f.width).toBeUndefined();
  });

  it('ignores an empty frame title', () => {
    const [f] = applyUpdateNode([frame], { type: 'update_node', id: 'f1', title: '  ' });
    expect(f.data).toMatchObject({ title: 'Old' });
  });
});
