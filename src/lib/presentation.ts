import type { WhiteboardNode } from '@/types/whiteboard';
import { getBoundingBox, getNodeSize } from './nodeDefaults';

export interface Slide {
  id: string;
  title: string;
  rect: { x: number; y: number; width: number; height: number };
}

/** Frames whose tops are within this many px are treated as the same row. */
const ROW_TOLERANCE = 120;
/** Room above a frame for its title label. */
const TITLE_ALLOWANCE = 28;

/**
 * Slides = frames in reading order (rows top-to-bottom, left-to-right within a row).
 * A board with no frames becomes one "whole board" slide; an empty board has none.
 */
export function getSlides(nodes: WhiteboardNode[]): Slide[] {
  const frames = nodes.filter((n) => n.data.kind === 'frame');

  if (frames.length === 0) {
    const box = getBoundingBox(nodes);
    if (!box) return [];
    const pad = 40;
    return [
      {
        id: 'overview',
        title: 'Whole board',
        rect: {
          x: box.minX - pad,
          y: box.minY - pad,
          width: box.maxX - box.minX + pad * 2,
          height: box.maxY - box.minY + pad * 2,
        },
      },
    ];
  }

  const byTop = [...frames].sort((a, b) => a.position.y - b.position.y);
  const rows: WhiteboardNode[][] = [];
  for (const f of byTop) {
    const row = rows[rows.length - 1];
    if (row && Math.abs(f.position.y - row[0].position.y) <= ROW_TOLERANCE) row.push(f);
    else rows.push([f]);
  }

  return rows
    .flatMap((row) => row.sort((a, b) => a.position.x - b.position.x))
    .map((f, i) => {
      const { width, height } = getNodeSize(f);
      const d = f.data;
      return {
        id: f.id,
        title: d.kind === 'frame' && d.title ? d.title : `Slide ${i + 1}`,
        rect: {
          x: f.position.x,
          y: f.position.y - TITLE_ALLOWANCE,
          width,
          height: height + TITLE_ALLOWANCE,
        },
      };
    });
}
