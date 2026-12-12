import { describe, expect, it } from 'vitest';
import { getSlides } from './presentation';
import type { WhiteboardNode } from '@/types/whiteboard';

const frame = (id: string, x: number, y: number, title = id): WhiteboardNode => ({
  id,
  type: 'frame',
  position: { x, y },
  style: { width: 400, height: 300 },
  data: { kind: 'frame', label: title, title },
});
const note = (id: string, x: number, y: number): WhiteboardNode => ({
  id,
  type: 'note',
  position: { x, y },
  style: { width: 100, height: 100 },
  data: { kind: 'note', label: id, text: id },
});

describe('getSlides', () => {
  it('orders frames in reading order (rows, then left to right)', () => {
    const nodes = [
      frame('c', 500, 400),
      frame('b', 500, 10), // same row as a, to its right (y within tolerance)
      frame('a', 0, 0),
      frame('d', 0, 400),
    ];
    expect(getSlides(nodes).map((s) => s.id)).toEqual(['a', 'b', 'd', 'c']);
  });

  it('uses the frame title and leaves room above for it', () => {
    const [s] = getSlides([frame('a', 100, 200, 'Intro')]);
    expect(s.title).toBe('Intro');
    expect(s.rect).toEqual({ x: 100, y: 172, width: 400, height: 328 });
  });

  it('falls back to a single whole-board slide when there are no frames', () => {
    const slides = getSlides([note('n1', 0, 0), note('n2', 300, 200)]);
    expect(slides).toHaveLength(1);
    expect(slides[0].id).toBe('overview');
    expect(slides[0].rect).toEqual({ x: -40, y: -40, width: 480, height: 380 });
  });

  it('returns no slides for an empty board', () => {
    expect(getSlides([])).toEqual([]);
  });
});
