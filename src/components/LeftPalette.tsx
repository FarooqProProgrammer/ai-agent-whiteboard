'use client';

import React from 'react';
import {
  Bot,
  FileOutput,
  GitBranch,
  Play,
  StickyNote,
  Wrench,
} from 'lucide-react';
import type { NodeKind } from '@/types/whiteboard';

interface LeftPaletteProps {
  onAddNode: (kind: NodeKind) => void;
}

const PALETTE_ITEMS: Array<{
  kind: NodeKind;
  label: string;
  description: string;
  accent: string;
  icon: React.ReactNode;
}> = [
  {
    kind: 'trigger',
    label: 'Trigger',
    description: 'Starting prompt or input payload',
    accent: 'text-emerald-400 bg-emerald-500/10',
    icon: <Play className="h-4 w-4 text-emerald-400" />,
  },
  {
    kind: 'agent',
    label: 'AI Agent',
    description: 'Role-based LLM reasoning step',
    accent: 'text-indigo-400 bg-indigo-500/10',
    icon: <Bot className="h-4 w-4 text-indigo-400" />,
  },
  {
    kind: 'tool',
    label: 'Tool',
    description: 'HTTP fetch, JSON, Markdown, Search',
    accent: 'text-amber-400 bg-amber-500/10',
    icon: <Wrench className="h-4 w-4 text-amber-400" />,
  },
  {
    kind: 'router',
    label: 'Router',
    description: 'Conditional true / false branch',
    accent: 'text-purple-400 bg-purple-500/10',
    icon: <GitBranch className="h-4 w-4 text-purple-400" />,
  },
  {
    kind: 'note',
    label: 'Sticky Note',
    description: 'Whiteboard annotation & ideas',
    accent: 'text-amber-300 bg-amber-500/10',
    icon: <StickyNote className="h-4 w-4 text-amber-300" />,
  },
  {
    kind: 'output',
    label: 'Output',
    description: 'Final synthesized result',
    accent: 'text-cyan-400 bg-cyan-500/10',
    icon: <FileOutput className="h-4 w-4 text-cyan-400" />,
  },
];

export function LeftPalette({ onAddNode }: LeftPaletteProps) {
  const onDragStart = (event: React.DragEvent, kind: NodeKind) => {
    event.dataTransfer.setData('application/reactflow-kind', kind);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-border bg-card/60 p-3">
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Nodes
        </h2>
        <span className="text-[10px] text-muted-foreground">Drag or click</span>
      </div>

      <div className="space-y-2">
        {PALETTE_ITEMS.map((item) => (
          <button
            key={item.kind}
            type="button"
            draggable
            onDragStart={(e) => onDragStart(e, item.kind)}
            onClick={() => onAddNode(item.kind)}
            className="flex w-full items-start gap-2.5 rounded-lg border border-border/70 bg-background/70 p-2.5 text-left transition-colors hover:border-primary/50 hover:bg-accent/60 cursor-grab active:cursor-grabbing"
          >
            <div className={`mt-0.5 rounded-md p-1.5 ${item.accent}`}>
              {item.icon}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-foreground">
                {item.label}
              </div>
              <div className="text-[11px] leading-snug text-muted-foreground">
                {item.description}
              </div>
            </div>
          </button>
        ))}
      </div>

      <div className="mt-auto rounded-lg border border-border/60 bg-muted/30 p-2.5 text-[11px] text-muted-foreground">
        <p className="font-medium text-foreground/90 mb-1">Tips</p>
        <ul className="space-y-1 list-disc pl-3.5">
          <li>Connect handles to wire agents</li>
          <li>Press Delete to remove selected</li>
          <li>Use AI Copilot bar to auto-build</li>
        </ul>
      </div>
    </aside>
  );
}
