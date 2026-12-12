'use client';

import React from 'react';
import {
  Bot,
  FileOutput,
  Frame,
  GitBranch,
  Play,
  Square,
  StickyNote,
  Type,
  Wrench,
} from 'lucide-react';
import type { NodeKind } from '@/types/whiteboard';

interface LeftPaletteProps {
  onAddNode: (kind: NodeKind) => void;
}

const WORKFLOW_ITEMS: Array<{
  kind: NodeKind;
  label: string;
  description: string;
  accent: string;
  icon: React.ReactNode;
}> = [
  {
    kind: 'trigger',
    label: 'Trigger',
    description: 'Starting prompt or input',
    accent: 'text-emerald-500 bg-emerald-500/10',
    icon: <Play className="h-4 w-4 text-emerald-500" />,
  },
  {
    kind: 'agent',
    label: 'AI Agent',
    description: 'Role-based LLM step',
    accent: 'text-indigo-500 bg-indigo-500/10',
    icon: <Bot className="h-4 w-4 text-indigo-500" />,
  },
  {
    kind: 'tool',
    label: 'Tool',
    description: 'HTTP, JSON, Markdown, Search',
    accent: 'text-amber-500 bg-amber-500/10',
    icon: <Wrench className="h-4 w-4 text-amber-500" />,
  },
  {
    kind: 'router',
    label: 'Router',
    description: 'Conditional true / false',
    accent: 'text-purple-500 bg-purple-500/10',
    icon: <GitBranch className="h-4 w-4 text-purple-500" />,
  },
  {
    kind: 'output',
    label: 'Output',
    description: 'Final synthesized result',
    accent: 'text-cyan-500 bg-cyan-500/10',
    icon: <FileOutput className="h-4 w-4 text-cyan-500" />,
  },
];

const MIRO_ITEMS: Array<{
  kind: NodeKind;
  label: string;
  description: string;
  accent: string;
  icon: React.ReactNode;
}> = [
  {
    kind: 'note',
    label: 'Sticky Note',
    description: 'Double-click to edit',
    accent: 'text-amber-500 bg-amber-500/15',
    icon: <StickyNote className="h-4 w-4 text-amber-500" />,
  },
  {
    kind: 'frame',
    label: 'Frame',
    description: 'Section container',
    accent: 'text-primary bg-primary/10',
    icon: <Frame className="h-4 w-4 text-primary" />,
  },
  {
    kind: 'shape',
    label: 'Shape',
    description: 'Rect, pill, diamond, circle',
    accent: 'text-sky-500 bg-sky-500/10',
    icon: <Square className="h-4 w-4 text-sky-500" />,
  },
  {
    kind: 'text',
    label: 'Text',
    description: 'Canvas heading or label',
    accent: 'text-foreground bg-muted',
    icon: <Type className="h-4 w-4 text-foreground" />,
  },
];

function PaletteButton({
  item,
  onAddNode,
  onDragStart,
}: {
  item: (typeof WORKFLOW_ITEMS)[number];
  onAddNode: (kind: NodeKind) => void;
  onDragStart: (e: React.DragEvent, kind: NodeKind) => void;
}) {
  return (
    <button
      type="button"
      draggable
      onDragStart={(e) => onDragStart(e, item.kind)}
      onClick={() => onAddNode(item.kind)}
      className="flex w-full items-start gap-2.5 rounded-lg border border-border/70 bg-background/70 p-2 text-left transition-colors hover:border-primary/50 hover:bg-accent/60 cursor-grab active:cursor-grabbing"
    >
      <div className={`mt-0.5 rounded-md p-1.5 ${item.accent}`}>{item.icon}</div>
      <div className="min-w-0">
        <div className="text-xs font-medium text-foreground">{item.label}</div>
        <div className="text-[11px] leading-snug text-muted-foreground">
          {item.description}
        </div>
      </div>
    </button>
  );
}

export function LeftPalette({ onAddNode }: LeftPaletteProps) {
  const onDragStart = (event: React.DragEvent, kind: NodeKind) => {
    event.dataTransfer.setData('application/reactflow-kind', kind);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-border bg-card/80 p-3 overflow-y-auto">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          AI Workflow
        </h2>
        <span className="text-[10px] text-muted-foreground">Drag / click</span>
      </div>
      <div className="space-y-1.5 mb-4">
        {WORKFLOW_ITEMS.map((item) => (
          <PaletteButton
            key={item.kind}
            item={item}
            onAddNode={onAddNode}
            onDragStart={onDragStart}
          />
        ))}
      </div>

      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Miro Canvas
        </h2>
      </div>
      <div className="space-y-1.5">
        {MIRO_ITEMS.map((item) => (
          <PaletteButton
            key={item.kind}
            item={item}
            onAddNode={onAddNode}
            onDragStart={onDragStart}
          />
        ))}
      </div>

      <div className="mt-auto pt-3">
        <div className="rounded-lg border border-border/60 bg-muted/40 p-2.5 text-[11px] text-muted-foreground">
          <p className="font-medium text-foreground/90 mb-1">Shortcuts</p>
          <ul className="space-y-0.5 list-disc pl-3.5">
            <li>Double-click notes/shapes to edit</li>
            <li>Ctrl+Z / Ctrl+Shift+Z Undo/Redo</li>
            <li>V Select · H Pan · P Pen</li>
          </ul>
        </div>
      </div>
    </aside>
  );
}
