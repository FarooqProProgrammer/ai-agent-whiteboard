'use client';

import React, { useEffect } from 'react';
import { Panel, useReactFlow, useViewport } from '@xyflow/react';
import { Maximize, Minus, Plus } from 'lucide-react';

const btn =
  'flex h-8 w-8 items-center justify-center rounded-lg text-foreground/80 hover:bg-accent disabled:opacity-30';

export function ZoomControls() {
  const { zoomIn, zoomOut, zoomTo, fitView } = useReactFlow();
  const { zoom } = useViewport();

  // Shift+1 = fit board to screen (ignored while typing)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.shiftKey && e.code === 'Digit1' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        fitView({ duration: 250, padding: 0.2 });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fitView]);

  return (
    <Panel position="bottom-left" className="!m-3">
      <div className="flex items-center gap-0.5 rounded-xl border border-border bg-card p-1 shadow-[0_2px_10px_rgba(5,0,56,0.14)]">
        <button type="button" className={btn} title="Zoom out" aria-label="Zoom out" onClick={() => zoomOut({ duration: 150 })}>
          <Minus className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Reset to 100%"
          onClick={() => zoomTo(1, { duration: 150 })}
          className="h-8 min-w-[52px] rounded-lg px-1 text-xs font-medium tabular-nums text-foreground/80 hover:bg-accent"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button type="button" className={btn} title="Zoom in" aria-label="Zoom in" onClick={() => zoomIn({ duration: 150 })}>
          <Plus className="h-4 w-4" />
        </button>
        <div className="mx-0.5 h-5 w-px bg-border" />
        <button
          type="button"
          className={btn}
          title="Fit board to screen (Shift+1)"
          aria-label="Fit board to screen"
          onClick={() => fitView({ duration: 250, padding: 0.2 })}
        >
          <Maximize className="h-4 w-4" />
        </button>
      </div>
    </Panel>
  );
}
