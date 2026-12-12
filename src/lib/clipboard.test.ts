import { describe, expect, it } from 'vitest';
import { copySelection, nudgeSelected, pasteClipboard, selectAll } from './clipboard';
import type { WhiteboardEdge, WhiteboardNode } from '@/types/whiteboard';

const node = (id: string, x: number, selected = false): WhiteboardNode => ({
  id,
  type: 'note',
  position: { x, y: 0 },
  selected,
  data: { kind: 'note', label: id, text: id },
});
const edge = (id: string, source: string, target: string): WhiteboardEdge => ({ id, source, target });

describe('clipboard', () => {
  const nodes = [node('a', 0, true), node('b', 100, true), node('c', 200)];
  const edges = [edge('e1', 'a', 'b'), edge('e2', 'b', 'c')];

  it('copies selected nodes and only fully-internal edges', () => {
    const clip = copySelection(nodes, edges)!;
    expect(clip.nodes.map((n) => n.id)).toEqual(['a', 'b']);
    expect(clip.edges.map((e) => e.id)).toEqual(['e1']);
  });

  it('returns null when nothing is selected', () => {
    expect(copySelection([node('a', 0)], [])).toBeNull();
  });

  it('pastes with new ids, offset, and remapped edges', () => {
    const pasted = pasteClipboard(copySelection(nodes, edges)!, 40, 7);
    expect(pasted.nodes.map((n) => n.id)).toEqual(['note-7-0', 'note-7-1']);
    expect(pasted.nodes[0].position.x).toBe(40);
    expect(pasted.nodes.every((n) => n.selected)).toBe(true);
    expect(pasted.edges[0]).toMatchObject({ source: 'note-7-0', target: 'note-7-1' });
  });

  it('nudges only selected nodes', () => {
    const moved = nudgeSelected(nodes, 10, -5);
    expect(moved[0].position).toEqual({ x: 10, y: -5 });
    expect(moved[2].position).toEqual({ x: 200, y: 0 });
  });

  it('selects all', () => {
    expect(selectAll(nodes).every((n) => n.selected)).toBe(true);
  });
});
