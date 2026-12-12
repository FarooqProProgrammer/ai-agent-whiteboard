'use client';

import React, { useState } from 'react';
import { Expand, LayoutGrid, Loader2, Palette, PenLine, Plus, Sparkles, SquareDashed, TextQuote } from 'lucide-react';

interface SelectionAIBarProps {
  count: number;
  isThinking: boolean;
  onAsk: (prompt: string) => void;
  /** True when exactly one frame is selected: show frame-editing actions. */
  frameMode?: boolean;
}

const FRAME_ACTIONS = [
  { label: 'Rename', title: 'Rename the frame to fit its contents', prompt: 'Rename the selected frame to fit its contents', icon: <PenLine className="h-4 w-4" /> },
  { label: 'Fill', title: 'Add new ideas inside the frame', prompt: 'Fill the selected frame with 3 new ideas', icon: <Plus className="h-4 w-4" /> },
  { label: 'Tidy', title: 'Arrange the items inside the frame in a grid', prompt: 'Tidy up the items inside the selected frame', icon: <LayoutGrid className="h-4 w-4" /> },
  { label: 'Recolor', title: 'Change the frame color', prompt: 'Recolor the selected frame', icon: <Palette className="h-4 w-4" /> },
];

const ACTIONS = [
  {
    label: 'Cluster',
    title: 'Group the selected items into a titled frame',
    prompt: 'Cluster the selected items into a frame with a clear title',
    icon: <SquareDashed className="h-4 w-4" />,
  },
  {
    label: 'Summarize',
    title: 'Summarize the selected items into one sticky note',
    prompt: 'Summarize the selected items into one sticky note',
    icon: <TextQuote className="h-4 w-4" />,
  },
  {
    label: 'Expand',
    title: 'Add related ideas next to the selection',
    prompt: 'Expand on the selected items with 3 related new ideas',
    icon: <Expand className="h-4 w-4" />,
  },
];

/** Floating AI actions that appear when one or more items are selected. */
export function SelectionAIBar({ count, isThinking, onAsk, frameMode = false }: SelectionAIBarProps) {
  const actions = frameMode ? FRAME_ACTIONS : ACTIONS;
  const [custom, setCustom] = useState('');

  return (
    <div className="absolute bottom-5 left-1/2 z-30 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-1 rounded-xl border border-border bg-card p-1.5 shadow-[0_2px_10px_rgba(5,0,56,0.18)]">
      <div className="flex items-center gap-1.5 px-2 text-xs font-semibold text-primary">
        {isThinking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        <span className="hidden sm:inline">{frameMode ? 'Frame' : `${count} selected`}</span>
      </div>
      {actions.map((a) => (
        <button
          key={a.label}
          type="button"
          title={a.title}
          disabled={isThinking}
          onClick={() => onAsk(a.prompt)}
          className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-foreground/80 transition-colors hover:bg-accent hover:text-foreground disabled:opacity-40"
        >
          {a.icon}
          <span className="hidden md:inline">{a.label}</span>
        </button>
      ))}
      <form
        className="ml-1 flex items-center border-l border-border pl-2"
        onSubmit={(e) => {
          e.preventDefault();
          const text = custom.trim();
          if (!text || isThinking) return;
          onAsk(`${text} (${frameMode ? 'edit the selected frame and its contents' : 'apply to the selected items'})`);
          setCustom('');
        }}
      >
        <input
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          placeholder={frameMode ? 'Tell AI how to edit this frame…' : 'Ask AI about selection…'}
          disabled={isThinking}
          className="h-9 w-40 bg-transparent px-1 text-xs outline-none placeholder:text-muted-foreground sm:w-52"
        />
      </form>
    </div>
  );
}
