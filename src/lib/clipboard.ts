import type { WhiteboardEdge, WhiteboardNode } from '@/types/whiteboard';
import { selectionWithFrameContents } from './frames';

export interface ClipboardData {
  nodes: WhiteboardNode[];
  edges: WhiteboardEdge[];
}

/** Copy selected nodes (a frame brings its contents) plus edges whose both ends are copied. */
export function copySelection(
  nodes: WhiteboardNode[],
  edges: WhiteboardEdge[]
): ClipboardData | null {
  const ids = selectionWithFrameContents(nodes);
  const selected = nodes.filter((n) => ids.has(n.id));
  if (selected.length === 0) return null;
  return {
    nodes: selected,
    edges: edges.filter((e) => ids.has(e.source) && ids.has(e.target)),
  };
}

/** Clone clipboard contents with fresh ids, shifted by `offset`, and selected. */
export function pasteClipboard(
  clip: ClipboardData,
  offset: number,
  stamp: number
): ClipboardData {
  const idMap = new Map<string, string>();
  const nodes = clip.nodes.map((n, i) => {
    const id = `${n.type || 'node'}-${stamp}-${i}`;
    idMap.set(n.id, id);
    return {
      ...n,
      id,
      selected: true,
      position: { x: n.position.x + offset, y: n.position.y + offset },
    };
  });
  const edges = clip.edges.map((e, i) => ({
    ...e,
    id: `edge-${stamp}-${i}`,
    source: idMap.get(e.source) ?? e.source,
    target: idMap.get(e.target) ?? e.target,
    selected: false,
  }));
  return { nodes, edges };
}

/** Move every selected node by (dx, dy). */
export function nudgeSelected(
  nodes: WhiteboardNode[],
  dx: number,
  dy: number
): WhiteboardNode[] {
  return nodes.map((n) =>
    n.selected ? { ...n, position: { x: n.position.x + dx, y: n.position.y + dy } } : n
  );
}

export function selectAll(nodes: WhiteboardNode[]): WhiteboardNode[] {
  return nodes.map((n) => ({ ...n, selected: true }));
}
