import type { WhiteboardNode } from '@/types/whiteboard';
import { getNodeSize } from './nodeDefaults';

/**
 * Items "inside" a frame = non-frame nodes whose center lies within the frame's rectangle.
 * Containment is positional (not React Flow parentId), so saved boards, templates and
 * AI-placed items work without migration.
 */
export function membersOfFrame(frame: WhiteboardNode, nodes: WhiteboardNode[]): string[] {
  const { width, height } = getNodeSize(frame);
  const { x, y } = frame.position;
  return nodes
    .filter((n) => {
      if (n.id === frame.id || n.data.kind === 'frame') return false;
      const size = getNodeSize(n);
      const cx = n.position.x + size.width / 2;
      const cy = n.position.y + size.height / 2;
      return cx >= x && cx <= x + width && cy >= y && cy <= y + height;
    })
    .map((n) => n.id);
}

/** Ids of selected nodes plus everything inside any selected frame. */
export function selectionWithFrameContents(nodes: WhiteboardNode[]): Set<string> {
  const ids = new Set<string>();
  for (const n of nodes) {
    if (!n.selected) continue;
    ids.add(n.id);
    if (n.data.kind === 'frame') membersOfFrame(n, nodes).forEach((m) => ids.add(m));
  }
  return ids;
}

/** Move selected nodes by (dx, dy); a selected frame carries its contents along. */
export function nudgeWithFrames(nodes: WhiteboardNode[], dx: number, dy: number): WhiteboardNode[] {
  const ids = selectionWithFrameContents(nodes);
  return nodes.map((n) =>
    ids.has(n.id) ? { ...n, position: { x: n.position.x + dx, y: n.position.y + dy } } : n
  );
}
