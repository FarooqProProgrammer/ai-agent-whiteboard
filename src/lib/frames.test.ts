import { describe, expect, it } from 'vitest';
import { membersOfFrame, nudgeWithFrames, selectionWithFrameContents } from './frames';
import type { WhiteboardNode } from '@/types/whiteboard';

const frame = (selected = false): WhiteboardNode => ({
  id: 'f',
  type: 'frame',
  position: { x: 0, y: 0 },
  style: { width: 400, height: 300 },
  selected,
  data: { kind: 'frame', label: 'F', title: 'F' },
});
const note = (id: string, x: number, y: number): WhiteboardNode => ({
  id,
  type: 'note',
  position: { x, y },
  style: { width: 100, height: 100 },
  data: { kind: 'note', label: id, text: id },
});

describe('frames', () => {
  const nodes = [frame(), note('inside', 50, 50), note('outside', 600, 50), note('edge', 380, 10)];

  it('finds members by center point', () => {
    // "edge" center is x=430 > 400 so it is outside; "inside" center is (100,100)
    expect(membersOfFrame(nodes[0], nodes)).toEqual(['inside']);
  });

  it('ignores other frames', () => {
    const other: WhiteboardNode = { ...frame(), id: 'g', position: { x: 10, y: 10 } };
    expect(membersOfFrame(nodes[0], [...nodes, other])).not.toContain('g');
  });

  it('selected frame brings its contents', () => {
    const sel = [frame(true), ...nodes.slice(1)];
    expect([...selectionWithFrameContents(sel)].sort()).toEqual(['f', 'inside']);
  });

  it('nudges frame and contents together, not outsiders', () => {
    const moved = nudgeWithFrames([frame(true), ...nodes.slice(1)], 10, 5);
    const byId = Object.fromEntries(moved.map((n) => [n.id, n.position]));
    expect(byId.f).toEqual({ x: 10, y: 5 });
    expect(byId.inside).toEqual({ x: 60, y: 55 });
    expect(byId.outside).toEqual({ x: 600, y: 50 });
  });
});
