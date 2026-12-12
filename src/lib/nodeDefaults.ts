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
