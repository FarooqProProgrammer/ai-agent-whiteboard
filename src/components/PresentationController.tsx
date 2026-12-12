'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Panel, useReactFlow } from '@xyflow/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { Slide } from '@/lib/presentation';

interface PresentationControllerProps {
  slides: Slide[];
  onExit: () => void;
}

/** Steps the viewport through slides. Must render inside <ReactFlow>. */
export function PresentationController({ slides, onExit }: PresentationControllerProps) {
  const { fitBounds } = useReactFlow();
  const [index, setIndex] = useState(0);
  const last = slides.length - 1;
  const safeIndex = Math.min(index, Math.max(last, 0));
  const slide = slides[safeIndex];

  const go = useCallback(
    (next: number) => setIndex(Math.max(0, Math.min(next, last))),
    [last]
  );

  const rx = slide?.rect.x;
  const ry = slide?.rect.y;
  const rw = slide?.rect.width;
  const rh = slide?.rect.height;
  useEffect(() => {
    if (rx === undefined) return;
    fitBounds({ x: rx, y: ry, width: rw, height: rh }, { padding: 0.08, duration: 500 });
  }, [fitBounds, rx, ry, rw, rh]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowRight':
        case 'ArrowDown':
        case 'PageDown':
        case ' ':
        case 'Enter':
          go(safeIndex + 1);
          break;
        case 'ArrowLeft':
        case 'ArrowUp':
        case 'PageUp':
        case 'Backspace':
          go(safeIndex - 1);
          break;
        case 'Home':
          go(0);
          break;
        case 'End':
          go(last);
          break;
        case 'Escape':
          onExit();
          break;
        default:
          return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, last, onExit, safeIndex]);

  const btn =
    'flex h-9 w-9 items-center justify-center rounded-lg text-white/90 transition-colors hover:bg-white/15 disabled:opacity-30 disabled:hover:bg-transparent';

  return (
    <Panel position="bottom-center" className="!mb-5">
      <div className="flex items-center gap-1 rounded-full bg-[#1A1A1F]/90 px-2 py-1.5 text-white shadow-xl backdrop-blur">
        {slides.length === 0 ? (
          <span className="px-3 text-sm">Nothing to present yet</span>
        ) : (
          <>
            <button type="button" className={btn} disabled={safeIndex === 0} onClick={() => go(safeIndex - 1)} title="Previous (←)" aria-label="Previous slide">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <div className="min-w-[120px] max-w-[260px] px-2 text-center text-sm">
              <span className="font-semibold tabular-nums">
                {safeIndex + 1} / {slides.length}
              </span>
              <span className="ml-2 truncate text-white/70">{slide.title}</span>
            </div>
            <button type="button" className={btn} disabled={safeIndex === last} onClick={() => go(safeIndex + 1)} title="Next (→ or Space)" aria-label="Next slide">
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
        <div className="mx-1 h-5 w-px bg-white/25" />
        <button type="button" className={btn} onClick={onExit} title="Exit (Esc)" aria-label="Exit presentation">
          <X className="h-5 w-5" />
        </button>
      </div>
    </Panel>
  );
}
