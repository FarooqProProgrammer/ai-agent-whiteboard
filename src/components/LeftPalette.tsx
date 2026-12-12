'use client';

import React, { useState } from 'react';
import {
  Circle,
  Diamond,
  Frame,
  Hand,
  MousePointer2,
  Pencil,
  Redo2,
  Shapes,
  Spline,
  Square,
  SquareRoundCorner,
  StickyNote,
  Type,
  Undo2,
} from 'lucide-react';
import type { ShapeVariant, Tool } from '@/types/whiteboard';
import { cn } from '@/lib/utils';

interface LeftPaletteProps {
  activeTool: Tool;
  onChangeTool: (tool: Tool) => void;
  activeShape: ShapeVariant;
  onChangeShape: (shape: ShapeVariant) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

const TOOLS: Array<{
  tool: Tool;
  label: string;
  key: string;
  icon: React.ReactNode;
}> = [
  { tool: 'select', label: 'Select', key: 'V', icon: <MousePointer2 className="h-[18px] w-[18px]" /> },
  { tool: 'pan', label: 'Hand', key: 'H', icon: <Hand className="h-[18px] w-[18px]" /> },
  { tool: 'note', label: 'Sticky note', key: 'N', icon: <StickyNote className="h-[18px] w-[18px]" /> },
  { tool: 'text', label: 'Text', key: 'T', icon: <Type className="h-[18px] w-[18px]" /> },
  { tool: 'shape', label: 'Shapes', key: 'S', icon: <Shapes className="h-[18px] w-[18px]" /> },
  { tool: 'connector', label: 'Connection line', key: 'L', icon: <Spline className="h-[18px] w-[18px]" /> },
  { tool: 'frame', label: 'Frame', key: 'F', icon: <Frame className="h-[18px] w-[18px]" /> },
  { tool: 'pen', label: 'Pen', key: 'P', icon: <Pencil className="h-[18px] w-[18px]" /> },
];

const SHAPES: Array<{ shape: ShapeVariant; label: string; icon: React.ReactNode }> = [
  { shape: 'rectangle', label: 'Rectangle', icon: <Square className="h-5 w-5" /> },
  { shape: 'rounded', label: 'Rounded rectangle', icon: <SquareRoundCorner className="h-5 w-5" /> },
  { shape: 'circle', label: 'Circle', icon: <Circle className="h-5 w-5" /> },
  { shape: 'diamond', label: 'Diamond', icon: <Diamond className="h-5 w-5" /> },
];

export function LeftPalette({
  activeTool,
  onChangeTool,
  activeShape,
  onChangeShape,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}: LeftPaletteProps) {
  const [shapeMenuOpen, setShapeMenuOpen] = useState(false);

  const handleClick = (tool: Tool) => {
    if (tool === 'shape') {
      setShapeMenuOpen((o) => !(o && activeTool === 'shape'));
    } else {
      setShapeMenuOpen(false);
    }
    onChangeTool(tool);
  };

  return (
    <div className="pointer-events-none absolute left-3 top-1/2 z-30 flex -translate-y-1/2 items-start gap-2">
      <aside className="pointer-events-auto flex flex-col items-center gap-0.5 rounded-xl border border-border bg-card p-1.5 shadow-[0_2px_10px_rgba(5,0,56,0.14)]">
        {TOOLS.map((item) => (
          <button
            key={item.tool}
            type="button"
            onClick={() => handleClick(item.tool)}
            title={`${item.label} (${item.key})`}
            aria-label={item.label}
            aria-pressed={activeTool === item.tool}
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-lg text-foreground/80 transition-colors',
              activeTool === item.tool
                ? 'bg-primary text-primary-foreground'
                : 'hover:bg-accent'
            )}
          >
            {item.tool === 'shape'
              ? SHAPES.find((s) => s.shape === activeShape)?.icon ?? item.icon
              : item.icon}
          </button>
        ))}
        <div className="my-1 h-px w-6 bg-border" />
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-foreground/80 hover:bg-accent disabled:opacity-30 disabled:hover:bg-transparent"
        >
          <Undo2 className="h-[18px] w-[18px]" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Shift+Z)"
          aria-label="Redo"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-foreground/80 hover:bg-accent disabled:opacity-30 disabled:hover:bg-transparent"
        >
          <Redo2 className="h-[18px] w-[18px]" />
        </button>
      </aside>

      {shapeMenuOpen && activeTool === 'shape' && (
        <div className="pointer-events-auto grid grid-cols-2 gap-1 rounded-xl border border-border bg-card p-1.5 shadow-[0_2px_10px_rgba(5,0,56,0.14)]">
          {SHAPES.map((s) => (
            <button
              key={s.shape}
              type="button"
              title={s.label}
              aria-label={s.label}
              onClick={() => {
                onChangeShape(s.shape);
                setShapeMenuOpen(false);
              }}
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-lg hover:bg-accent',
                activeShape === s.shape && 'bg-accent text-primary'
              )}
            >
              {s.icon}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
