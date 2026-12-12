import type { NodeKind, WhiteboardNode } from '@/types/whiteboard';

/** Default on-canvas size per node kind (Miro-like: square sticky notes, 200px). */
export const DEFAULT_SIZE: Record<NodeKind, { width: number; height: number }> = {
  note: { width: 200, height: 200 },
  frame: { width: 480, height: 320 },
  shape: { width: 160, height: 110 },
  text: { width: 220, height: 44 },
};

/** Give nodes that have no explicit size (templates, AI actions, old boards) a default one. */
export function withDefaultSize(node: WhiteboardNode): WhiteboardNode {
  const kind = node.data.kind;
  const size = DEFAULT_SIZE[kind];
  const style = node.style ?? {};
  if (node.width || node.measured?.width || (style.width && style.height)) return node;
  return {
    ...node,
    style: { width: size.width, height: size.height, ...style },
  };
}

export function withDefaultSizes(nodes: WhiteboardNode[]): WhiteboardNode[] {
  return nodes.map(withDefaultSize);
}

/** Best-known on-canvas size of a node (measured > explicit style > kind default). */
export function getNodeSize(node: WhiteboardNode): { width: number; height: number } {
  const fallback = DEFAULT_SIZE[node.data.kind];
  const w = node.measured?.width ?? node.width ?? Number(node.style?.width);
  const h = node.measured?.height ?? node.height ?? Number(node.style?.height);
  return {
    width: Number.isFinite(w) && w > 0 ? w : fallback.width,
    height: Number.isFinite(h) && h > 0 ? h : fallback.height,
  };
}

/** Bounding box (flow coords) of a set of nodes, or null when empty. */
export function getBoundingBox(nodes: WhiteboardNode[]) {
  if (nodes.length === 0) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const n of nodes) {
    const { width, height } = getNodeSize(n);
    minX = Math.min(minX, n.position.x);
    minY = Math.min(minY, n.position.y);
    maxX = Math.max(maxX, n.position.x + width);
    maxY = Math.max(maxY, n.position.y + height);
  }
  return { minX, minY, maxX, maxY };
}
