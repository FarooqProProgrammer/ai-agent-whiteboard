import type { BoardAction, WhiteboardNode, WhiteboardNodeData } from '@/types/whiteboard';

type UpdateNodeAction = Extract<BoardAction, { type: 'update_node' }>;

const num = (v: unknown): number | undefined =>
  typeof v === 'number' && Number.isFinite(v) ? v : undefined;

/**
 * Apply an AI `update_node` action to the matching node. Unknown ids are ignored,
 * and only fields that make sense for the node's kind are applied.
 */
export function applyUpdateNode(
  nodes: WhiteboardNode[],
  act: UpdateNodeAction
): WhiteboardNode[] {
  return nodes.map((n) => {
    if (n.id !== act.id) return n;
    const d = n.data;
    let data: WhiteboardNodeData = d;

    if (d.kind === 'frame') {
      const title = typeof act.title === 'string' && act.title.trim() ? act.title.trim() : d.title;
      data = { ...d, title, label: title, color: act.color ?? d.color };
    } else if (d.kind === 'note') {
      data = { ...d, text: act.text ?? d.text, color: act.color ?? d.color };
    } else if (d.kind === 'shape') {
      data = { ...d, text: act.text ?? d.text, color: act.color ?? d.color, shape: act.shape ?? d.shape };
    } else if (d.kind === 'text') {
      data = { ...d, text: act.text ?? d.text };
    }

    const x = num(act.x) ?? n.position.x;
    const y = num(act.y) ?? n.position.y;
    const w = num(act.width);
    const h = num(act.height);
    const resized =
      w !== undefined || h !== undefined
        ? {
            // width/height win over style in React Flow once a node has been resized
            ...(w !== undefined ? { width: Math.max(60, w) } : {}),
            ...(h !== undefined ? { height: Math.max(60, h) } : {}),
            style: {
              ...n.style,
              ...(w !== undefined ? { width: Math.max(60, w) } : {}),
              ...(h !== undefined ? { height: Math.max(60, h) } : {}),
            },
          }
        : {};

    return { ...n, data, position: { x, y }, ...resized };
  });
}
