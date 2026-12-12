'use client';

import React, { useState } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import {
  Bot,
  Check,
  CheckCircle2,
  Copy,
  FileOutput,
  GitBranch,
  Loader2,
  Play,
  SkipForward,
  StickyNote,
  Wrench,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type {
  AgentNodeData,
  ExecutionStatus,
  NoteNodeData,
  OutputNodeData,
  RouterNodeData,
  ToolNodeData,
  TriggerNodeData,
  WhiteboardNode,
} from '@/types/whiteboard';
import { cn } from '@/lib/utils';

function StatusBadge({
  status,
  durationMs,
}: {
  status?: ExecutionStatus;
  durationMs?: number;
}) {
  if (!status || status === 'idle') return null;

  const variants: Record<
    Exclude<ExecutionStatus, 'idle'>,
    { label: string; className: string; icon: React.ReactNode }
  > = {
    queued: {
      label: 'Queued',
      className: 'bg-muted text-muted-foreground border-border',
      icon: null,
    },
    running: {
      label: 'Running',
      className:
        'bg-sky-500/15 text-sky-400 border-sky-500/40 animate-pulse',
      icon: <Loader2 className="h-3 w-3 animate-spin" />,
    },
    completed: {
      label: durationMs ? `${(durationMs / 1000).toFixed(1)}s` : 'Done',
      className: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40',
      icon: <CheckCircle2 className="h-3 w-3" />,
    },
    skipped: {
      label: 'Skipped',
      className: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30',
      icon: <SkipForward className="h-3 w-3" />,
    },
    error: {
      label: 'Error',
      className: 'bg-destructive/15 text-destructive border-destructive/40',
      icon: <XCircle className="h-3 w-3" />,
    },
  };

  const cfg = variants[status];
  return (
    <Badge
      variant="outline"
      className={cn('gap-1 px-1.5 py-0 text-[10px] font-medium', cfg.className)}
    >
      {cfg.icon}
      {cfg.label}
    </Badge>
  );
}

function nodeRingClass(status?: ExecutionStatus, selected?: boolean) {
  if (status === 'running') {
    return 'ring-2 ring-sky-500/70 border-sky-500/70 shadow-lg shadow-sky-500/10';
  }
  if (status === 'error') {
    return 'ring-2 ring-destructive/70 border-destructive/70';
  }
  if (selected) {
    return 'ring-2 ring-primary/60 border-primary/60';
  }
  return 'border-border';
}

export function TriggerNode({
  data,
  selected,
}: NodeProps<WhiteboardNode>) {
  const d = data as TriggerNodeData;
  return (
    <div
      className={cn(
        'w-64 rounded-xl border bg-card text-card-foreground shadow-sm transition-all',
        nodeRingClass(d.status, selected)
      )}
    >
      <div className="flex items-center justify-between border-b border-border/70 bg-emerald-500/10 px-3 py-2 rounded-t-xl">
        <div className="flex items-center gap-2 min-w-0">
          <Play className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
          <span className="truncate text-xs font-semibold">{d.label}</span>
        </div>
        <StatusBadge status={d.status} durationMs={d.durationMs} />
      </div>
      <div className="p-3 text-xs text-muted-foreground">
        <p className="line-clamp-3 whitespace-pre-wrap leading-relaxed">
          {d.prompt || 'Click to configure starting prompt...'}
        </p>
      </div>
      <Handle
        type="source"
        position={Position.Right}
        className="!h-3 !w-3 !border-2 !border-background !bg-emerald-500"
      />
    </div>
  );
}

export function AgentNode({ data, selected }: NodeProps<WhiteboardNode>) {
  const d = data as AgentNodeData;
  return (
    <div
      className={cn(
        'w-72 rounded-xl border bg-card text-card-foreground shadow-sm transition-all',
        d.status === 'skipped' && 'opacity-50',
        nodeRingClass(d.status, selected)
      )}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-3 !w-3 !border-2 !border-background !bg-indigo-500"
      />
      <div className="flex items-center justify-between border-b border-border/70 bg-indigo-500/10 px-3 py-2 rounded-t-xl">
        <div className="flex items-center gap-2 min-w-0">
          <Bot className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
          <span className="truncate text-xs font-semibold">{d.label}</span>
        </div>
        <StatusBadge status={d.status} durationMs={d.durationMs} />
      </div>
      <div className="space-y-2 p-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <Badge variant="secondary" className="text-[10px] font-normal">
            {d.role || 'Agent'}
          </Badge>
          {d.model && (
            <span className="truncate font-mono text-[10px] text-muted-foreground">
              {d.model}
            </span>
          )}
        </div>
        <p className="line-clamp-2 text-muted-foreground leading-relaxed">
          {d.systemPrompt || 'No system prompt set.'}
        </p>
        {d.output && (
          <div className="rounded-md border border-border/70 bg-muted/40 p-2 font-mono text-[11px] text-foreground/90 max-h-24 overflow-hidden">
            <p className="line-clamp-4 whitespace-pre-wrap">{d.output}</p>
          </div>
        )}
        {d.error && (
          <div className="rounded-md border border-destructive/40 bg-destructive/10 p-2 text-[11px] text-destructive">
            {d.error}
          </div>
        )}
      </div>
      <Handle
        type="source"
        position={Position.Right}
        className="!h-3 !w-3 !border-2 !border-background !bg-indigo-500"
      />
    </div>
  );
}

export function ToolNode({ data, selected }: NodeProps<WhiteboardNode>) {
  const d = data as ToolNodeData;
  return (
    <div
      className={cn(
        'w-64 rounded-xl border bg-card text-card-foreground shadow-sm transition-all',
        d.status === 'skipped' && 'opacity-50',
        nodeRingClass(d.status, selected)
      )}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-3 !w-3 !border-2 !border-background !bg-amber-500"
      />
      <div className="flex items-center justify-between border-b border-border/70 bg-amber-500/10 px-3 py-2 rounded-t-xl">
        <div className="flex items-center gap-2 min-w-0">
          <Wrench className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span className="truncate text-xs font-semibold">{d.label}</span>
        </div>
        <StatusBadge status={d.status} durationMs={d.durationMs} />
      </div>
      <div className="space-y-1.5 p-3 text-xs">
        <Badge variant="outline" className="font-mono text-[10px]">
          {d.toolKind}
        </Badge>
        <p className="truncate font-mono text-[11px] text-muted-foreground">
          {d.config || 'Uses upstream input'}
        </p>
        {d.output && (
          <div className="rounded-md border border-border/70 bg-muted/40 p-2 font-mono text-[11px] max-h-20 overflow-hidden">
            <p className="line-clamp-3 whitespace-pre-wrap">{d.output}</p>
          </div>
        )}
      </div>
      <Handle
        type="source"
        position={Position.Right}
        className="!h-3 !w-3 !border-2 !border-background !bg-amber-500"
      />
    </div>
  );
}

export function RouterNode({ data, selected }: NodeProps<WhiteboardNode>) {
  const d = data as RouterNodeData;
  return (
    <div
      className={cn(
        'w-64 rounded-xl border bg-card text-card-foreground shadow-sm transition-all',
        d.status === 'skipped' && 'opacity-50',
        nodeRingClass(d.status, selected)
      )}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-3 !w-3 !border-2 !border-background !bg-purple-500"
      />
      <div className="flex items-center justify-between border-b border-border/70 bg-purple-500/10 px-3 py-2 rounded-t-xl">
        <div className="flex items-center gap-2 min-w-0">
          <GitBranch className="h-3.5 w-3.5 shrink-0 text-purple-400" />
          <span className="truncate text-xs font-semibold">{d.label}</span>
        </div>
        <StatusBadge status={d.status} durationMs={d.durationMs} />
      </div>
      <div className="space-y-2 p-3 text-xs">
        <div className="rounded-md bg-muted/50 px-2 py-1.5 font-mono text-[11px]">
          {d.operator} &quot;{d.value}&quot;
        </div>
        <div className="flex items-center justify-between text-[10px] font-medium">
          <span
            className={cn(
              'rounded px-1.5 py-0.5',
              d.matchedBranch === 'true'
                ? 'bg-emerald-500/20 text-emerald-400'
                : 'text-muted-foreground'
            )}
          >
            True ↗
          </span>
          <span
            className={cn(
              'rounded px-1.5 py-0.5',
              d.matchedBranch === 'false'
                ? 'bg-rose-500/20 text-rose-400'
                : 'text-muted-foreground'
            )}
          >
            False ↘
          </span>
        </div>
      </div>
      <Handle
        id="true"
        type="source"
        position={Position.Right}
        style={{ top: '38%' }}
        className="!h-3 !w-3 !border-2 !border-background !bg-emerald-500"
      />
      <Handle
        id="false"
        type="source"
        position={Position.Right}
        style={{ top: '74%' }}
        className="!h-3 !w-3 !border-2 !border-background !bg-rose-500"
      />
    </div>
  );
}

export function NoteNode({ data, selected }: NodeProps<WhiteboardNode>) {
  const d = data as NoteNodeData;
  const colorMap = {
    amber: 'border-[#F5D949] bg-[#FFF3A1] text-[#1A1811] dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-100',
    sky: 'border-[#8CD3FF] bg-[#C5EBFF] text-[#0F1E2E] dark:border-sky-500/40 dark:bg-sky-500/15 dark:text-sky-100',
    emerald: 'border-[#8EE0AA] bg-[#C7F2D4] text-[#0E2417] dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-100',
    rose: 'border-[#FFA3B1] bg-[#FFD0D6] text-[#2D1016] dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-100',
  };
  return (
    <div
      className={cn(
        'w-64 rounded-lg border p-3.5 shadow-[0_6px_18px_rgba(5,0,56,0.09)] transition-all',
        colorMap[d.color || 'amber'],
        selected && 'ring-2 ring-primary/70'
      )}
    >
      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold">
        <StickyNote className="h-3.5 w-3.5 opacity-75" />
        <span className="truncate">{d.label}</span>
      </div>
      <p className="whitespace-pre-wrap text-xs leading-relaxed opacity-90">
        {d.text || 'Sticky note...'}
      </p>
    </div>
  );
}

export function OutputNode({ data, selected }: NodeProps<WhiteboardNode>) {
  const d = data as OutputNodeData;
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!d.output) return;
    navigator.clipboard.writeText(d.output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div
      className={cn(
        'w-80 rounded-xl border bg-card text-card-foreground shadow-sm transition-all',
        d.status === 'skipped' && 'opacity-50',
        nodeRingClass(d.status, selected)
      )}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-3 !w-3 !border-2 !border-background !bg-cyan-500"
      />
      <div className="flex items-center justify-between border-b border-border/70 bg-cyan-500/10 px-3 py-2 rounded-t-xl">
        <div className="flex items-center gap-2 min-w-0">
          <FileOutput className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
          <span className="truncate text-xs font-semibold">{d.label}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {d.output && (
            <button
              type="button"
              onClick={handleCopy}
              className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              title="Copy output"
            >
              {copied ? (
                <Check className="h-3 w-3 text-emerald-400" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
            </button>
          )}
          <StatusBadge status={d.status} durationMs={d.durationMs} />
        </div>
      </div>
      <div className="p-3 text-xs">
        {d.output ? (
          <div className="max-h-40 overflow-y-auto whitespace-pre-wrap rounded-md border border-border/60 bg-muted/30 p-2 font-mono text-[11px] leading-relaxed">
            {d.output}
          </div>
        ) : (
          <p className="text-muted-foreground italic">
            Run workflow to see final output...
          </p>
        )}
      </div>
    </div>
  );
}

export const whiteboardNodeTypes = {
  trigger: TriggerNode,
  agent: AgentNode,
  tool: ToolNode,
  router: RouterNode,
  note: NoteNode,
  output: OutputNode,
};
