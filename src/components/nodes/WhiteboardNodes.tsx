'use client';

import React, { useState } from 'react';
import {
  Handle,
  NodeResizer,
  NodeToolbar,
  Position,
  useReactFlow,
  type NodeProps,
} from '@xyflow/react';
import {
  Bot,
  Check,
  CheckCircle2,
  Copy,
  CopyPlus,
  FileOutput,
  Frame,
  GitBranch,
  Loader2,
  Play,
  SkipForward,
  StickyNote,
  Trash2,
  Wrench,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type {
  AgentNodeData,
  AnnotationColor,
  ExecutionStatus,
  FrameNodeData,
  NoteNodeData,
  OutputNodeData,
  RouterNodeData,
  ShapeNodeData,
  ShapeVariant,
  TextNodeData,
  ToolNodeData,
  TriggerNodeData,
  WhiteboardNode,
} from '@/types/whiteboard';
import { cn } from '@/lib/utils';

const COLOR_SWATCHES: Array<{ id: AnnotationColor; bg: string; label: string }> = [
  { id: 'amber', bg: 'bg-[#FFF3A1] border-[#E5C93D]', label: 'Yellow' },
  { id: 'sky', bg: 'bg-[#C5EBFF] border-[#6BC2F5]', label: 'Blue' },
  { id: 'emerald', bg: 'bg-[#C7F2D4] border-[#66D18B]', label: 'Green' },
  { id: 'rose', bg: 'bg-[#FFD0D6] border-[#F58495]', label: 'Pink' },
  { id: 'slate', bg: 'bg-[#E8ECF4] border-[#B9C2D4]', label: 'Gray' },
];

function FloatingNodeActions({
  id,
  selected,
  color,
  showColors = false,
  shape,
}: {
  id: string;
  selected?: boolean;
  color?: AnnotationColor;
  showColors?: boolean;
  shape?: ShapeVariant;
}) {
  const { getNode, addNodes, deleteElements, updateNodeData } = useReactFlow();

  const handleDuplicate = () => {
    const node = getNode(id);
    if (!node) return;
    addNodes({
      ...node,
      id: `${node.type || 'node'}-${Date.now()}`,
      position: { x: node.position.x + 36, y: node.position.y + 36 },
      selected: false,
    });
  };

  return (
    <NodeToolbar
      isVisible={selected}
      position={Position.Top}
      className="flex items-center gap-1 rounded-lg border border-border bg-card/95 p-1 shadow-lg backdrop-blur"
    >
      {showColors &&
        COLOR_SWATCHES.map((sw) => (
          <button
            key={sw.id}
            type="button"
            title={sw.label}
            onClick={() => updateNodeData(id, { color: sw.id })}
            className={cn(
              'h-4 w-4 rounded-full border transition-transform hover:scale-110',
              sw.bg,
              color === sw.id && 'ring-2 ring-primary ring-offset-1'
            )}
          />
        ))}
      {shape && (
        <div className="flex items-center gap-0.5 border-l border-border pl-1 ml-0.5">
          {(['rectangle', 'rounded', 'diamond', 'circle'] as ShapeVariant[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => updateNodeData(id, { shape: s })}
              className={cn(
                'rounded px-1.5 py-0.5 text-[10px] capitalize hover:bg-accent',
                shape === s && 'bg-primary text-primary-foreground'
              )}
            >
              {s === 'rectangle' ? 'Rect' : s === 'rounded' ? 'Pill' : s}
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={handleDuplicate}
        title="Duplicate (Ctrl+D)"
        className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
      >
        <CopyPlus className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => deleteElements({ nodes: [{ id }] })}
        title="Delete"
        className="rounded p-1 text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </NodeToolbar>
  );
}

function StatusBadge({ status, durationMs }: { status?: ExecutionStatus; durationMs?: number }) {
  if (!status || status === 'idle') return null;

  const variants: Record<
    Exclude<ExecutionStatus, 'idle'>,
    { label: string; className: string; icon: React.ReactNode }
  > = {
    queued: { label: 'Queued', className: 'bg-muted text-muted-foreground border-border', icon: null },
    running: { label: 'Running', className: 'bg-sky-500/15 text-sky-400 border-sky-500/40 animate-pulse', icon: <Loader2 className="h-3 w-3 animate-spin" /> },
    completed: { label: durationMs ? `${(durationMs / 1000).toFixed(1)}s` : 'Done', className: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40', icon: <CheckCircle2 className="h-3 w-3" /> },
    skipped: { label: 'Skipped', className: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30', icon: <SkipForward className="h-3 w-3" /> },
    error: { label: 'Error', className: 'bg-destructive/15 text-destructive border-destructive/40', icon: <XCircle className="h-3 w-3" /> },
  };

  const cfg = variants[status];
  return (
    <Badge variant="outline" className={cn('gap-1 px-1.5 py-0 text-[10px] font-medium', cfg.className)}>
      {cfg.icon}
      {cfg.label}
    </Badge>
  );
}

function nodeRingClass(status?: ExecutionStatus, selected?: boolean) {
  if (status === 'running') return 'ring-2 ring-sky-500/70 border-sky-500/70 shadow-lg shadow-sky-500/10';
  if (status === 'error') return 'ring-2 ring-destructive/70 border-destructive/70';
  if (selected) return 'ring-2 ring-primary/60 border-primary/60';
  return 'border-border';
}

export function TriggerNode({ id, data, selected }: NodeProps<WhiteboardNode>) {
  const d = data as TriggerNodeData;
  return (
    <>
      <FloatingNodeActions id={id} selected={selected} />
      <div className={cn('w-64 rounded-xl border bg-card text-card-foreground shadow-sm transition-all', nodeRingClass(d.status, selected))}>
        <div className="flex items-center justify-between border-b border-border/70 bg-emerald-500/10 px-3 py-2 rounded-t-xl">
          <div className="flex items-center gap-2 min-w-0">
            <Play className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
            <span className="truncate text-xs font-semibold">{d.label}</span>
          </div>
          <StatusBadge status={d.status} durationMs={d.durationMs} />
        </div>
        <div className="p-3 text-xs text-muted-foreground">
          <p className="line-clamp-3 whitespace-pre-wrap leading-relaxed">{d.prompt || 'Click to configure starting prompt...'}</p>
        </div>
        <Handle type="source" position={Position.Right} className="!h-3 !w-3 !border-2 !border-background !bg-emerald-500" />
      </div>
    </>
  );
}

export function AgentNode({ id, data, selected }: NodeProps<WhiteboardNode>) {
  const d = data as AgentNodeData;
  return (
    <>
      <FloatingNodeActions id={id} selected={selected} />
      <div className={cn('w-72 rounded-xl border bg-card text-card-foreground shadow-sm transition-all', d.status === 'skipped' && 'opacity-50', nodeRingClass(d.status, selected))}>
        <Handle type="target" position={Position.Left} className="!h-3 !w-3 !border-2 !border-background !bg-indigo-500" />
        <div className="flex items-center justify-between border-b border-border/70 bg-indigo-500/10 px-3 py-2 rounded-t-xl">
          <div className="flex items-center gap-2 min-w-0">
            <Bot className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
            <span className="truncate text-xs font-semibold">{d.label}</span>
          </div>
          <StatusBadge status={d.status} durationMs={d.durationMs} />
        </div>
        <div className="space-y-2 p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <Badge variant="secondary" className="text-[10px] font-normal">{d.role || 'Agent'}</Badge>
            {d.model && <span className="truncate font-mono text-[10px] text-muted-foreground">{d.model}</span>}
          </div>
          <p className="line-clamp-2 text-muted-foreground leading-relaxed">{d.systemPrompt || 'No system prompt set.'}</p>
          {d.output && (
            <div className="rounded-md border border-border/70 bg-muted/40 p-2 font-mono text-[11px] text-foreground/90 max-h-24 overflow-hidden">
              <p className="line-clamp-4 whitespace-pre-wrap">{d.output}</p>
            </div>
          )}
          {d.error && <div className="rounded-md border border-destructive/40 bg-destructive/10 p-2 text-[11px] text-destructive">{d.error}</div>}
        </div>
        <Handle type="source" position={Position.Right} className="!h-3 !w-3 !border-2 !border-background !bg-indigo-500" />
      </div>
    </>
  );
}

export function ToolNode({ id, data, selected }: NodeProps<WhiteboardNode>) {
  const d = data as ToolNodeData;
  return (
    <>
      <FloatingNodeActions id={id} selected={selected} />
      <div className={cn('w-64 rounded-xl border bg-card text-card-foreground shadow-sm transition-all', d.status === 'skipped' && 'opacity-50', nodeRingClass(d.status, selected))}>
        <Handle type="target" position={Position.Left} className="!h-3 !w-3 !border-2 !border-background !bg-amber-500" />
        <div className="flex items-center justify-between border-b border-border/70 bg-amber-500/10 px-3 py-2 rounded-t-xl">
          <div className="flex items-center gap-2 min-w-0">
            <Wrench className="h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span className="truncate text-xs font-semibold">{d.label}</span>
          </div>
          <StatusBadge status={d.status} durationMs={d.durationMs} />
        </div>
        <div className="space-y-1.5 p-3 text-xs">
          <Badge variant="outline" className="font-mono text-[10px]">{d.toolKind}</Badge>
          <p className="truncate font-mono text-[11px] text-muted-foreground">{d.config || 'Uses upstream input'}</p>
          {d.output && (
            <div className="rounded-md border border-border/70 bg-muted/40 p-2 font-mono text-[11px] max-h-20 overflow-hidden">
              <p className="line-clamp-3 whitespace-pre-wrap">{d.output}</p>
            </div>
          )}
        </div>
        <Handle type="source" position={Position.Right} className="!h-3 !w-3 !border-2 !border-background !bg-amber-500" />
      </div>
    </>
  );
}

export function RouterNode({ id, data, selected }: NodeProps<WhiteboardNode>) {
  const d = data as RouterNodeData;
  return (
    <>
      <FloatingNodeActions id={id} selected={selected} />
      <div className={cn('w-64 rounded-xl border bg-card text-card-foreground shadow-sm transition-all', d.status === 'skipped' && 'opacity-50', nodeRingClass(d.status, selected))}>
        <Handle type="target" position={Position.Left} className="!h-3 !w-3 !border-2 !border-background !bg-purple-500" />
        <div className="flex items-center justify-between border-b border-border/70 bg-purple-500/10 px-3 py-2 rounded-t-xl">
          <div className="flex items-center gap-2 min-w-0">
            <GitBranch className="h-3.5 w-3.5 shrink-0 text-purple-400" />
            <span className="truncate text-xs font-semibold">{d.label}</span>
          </div>
          <StatusBadge status={d.status} durationMs={d.durationMs} />
        </div>
        <div className="space-y-2 p-3 text-xs">
          <div className="rounded-md bg-muted/50 px-2 py-1.5 font-mono text-[11px]">{d.operator} &quot;{d.value}&quot;</div>
          <div className="flex items-center justify-between text-[10px] font-medium">
            <span className={cn('rounded px-1.5 py-0.5', d.matchedBranch === 'true' ? 'bg-emerald-500/20 text-emerald-400' : 'text-muted-foreground')}>True ↗</span>
            <span className={cn('rounded px-1.5 py-0.5', d.matchedBranch === 'false' ? 'bg-rose-500/20 text-rose-400' : 'text-muted-foreground')}>False ↘</span>
          </div>
        </div>
        <Handle id="true" type="source" position={Position.Right} style={{ top: '38%' }} className="!h-3 !w-3 !border-2 !border-background !bg-emerald-500" />
        <Handle id="false" type="source" position={Position.Right} style={{ top: '74%' }} className="!h-3 !w-3 !border-2 !border-background !bg-rose-500" />
      </div>
    </>
  );
}

const NOTE_COLOR_MAP: Record<AnnotationColor, string> = {
  amber: 'border-[#F5D949] bg-[#FFF3A1] text-[#1A1811] dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-100',
  sky: 'border-[#8CD3FF] bg-[#C5EBFF] text-[#0F1E2E] dark:border-sky-500/40 dark:bg-sky-500/15 dark:text-sky-100',
  emerald: 'border-[#8EE0AA] bg-[#C7F2D4] text-[#0E2417] dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-100',
  rose: 'border-[#FFA3B1] bg-[#FFD0D6] text-[#2D1016] dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-100',
  slate: 'border-[#CBD5E1] bg-[#E8ECF4] text-[#1E293B] dark:border-slate-500/40 dark:bg-slate-500/20 dark:text-slate-100',
};

export function NoteNode({ id, data, selected }: NodeProps<WhiteboardNode>) {
  const d = data as NoteNodeData;
  const { updateNodeData } = useReactFlow();
  const [editing, setEditing] = useState(false);

  return (
    <>
      <NodeResizer isVisible={selected} minWidth={180} minHeight={120} />
      <FloatingNodeActions id={id} selected={selected} color={d.color || 'amber'} showColors />
      <div
        onDoubleClick={() => setEditing(true)}
        className={cn(
          'h-full w-full min-w-52 min-h-32 rounded-lg border p-3.5 shadow-[0_6px_18px_rgba(5,0,56,0.09)] transition-all flex flex-col',
          NOTE_COLOR_MAP[d.color || 'amber'],
          selected && 'ring-2 ring-primary/70'
        )}
      >
        <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold shrink-0">
          <StickyNote className="h-3.5 w-3.5 opacity-75" />
          <span className="truncate">{d.label}</span>
        </div>
        {editing ? (
          <textarea
            autoFocus
            value={d.text}
            onChange={(e) => updateNodeData(id, { text: e.target.value })}
            onBlur={() => setEditing(false)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setEditing(false);
            }}
            className="nodrag flex-1 w-full resize-none bg-transparent text-xs leading-relaxed outline-none"
          />
        ) : (
          <p className="whitespace-pre-wrap text-xs leading-relaxed opacity-90 flex-1">
            {d.text || 'Double-click to edit sticky note...'}
          </p>
        )}
      </div>
    </>
  );
}

export function FrameNode({ id, data, selected }: NodeProps<WhiteboardNode>) {
  const d = data as FrameNodeData;
  const { updateNodeData } = useReactFlow();
  const [editing, setEditing] = useState(false);

  const frameBorder: Record<AnnotationColor, string> = {
    amber: 'border-amber-400/70 bg-amber-50/40 dark:bg-amber-950/10',
    sky: 'border-sky-400/70 bg-sky-50/40 dark:bg-sky-950/10',
    emerald: 'border-emerald-400/70 bg-emerald-50/40 dark:bg-emerald-950/10',
    rose: 'border-rose-400/70 bg-rose-50/40 dark:bg-rose-950/10',
    slate: 'border-slate-400/70 bg-slate-100/40 dark:bg-slate-900/20',
  };

  return (
    <>
      <NodeResizer isVisible={selected} minWidth={280} minHeight={200} />
      <FloatingNodeActions id={id} selected={selected} color={d.color || 'slate'} showColors />
      <div
        className={cn(
          'h-full w-full min-w-[320px] min-h-[220px] rounded-2xl border-2 border-dashed p-3 transition-all',
          frameBorder[d.color || 'slate'],
          selected && 'ring-2 ring-primary/60'
        )}
      >
        <div
          onDoubleClick={() => setEditing(true)}
          className="inline-flex items-center gap-1.5 rounded-md bg-card/90 px-2 py-1 text-xs font-semibold shadow-xs border border-border/70"
        >
          <Frame className="h-3.5 w-3.5 text-primary" />
          {editing ? (
            <input
              autoFocus
              value={d.title}
              onChange={(e) => updateNodeData(id, { title: e.target.value, label: e.target.value })}
              onBlur={() => setEditing(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === 'Escape') setEditing(false);
              }}
              className="nodrag w-40 bg-transparent text-xs font-semibold outline-none"
            />
          ) : (
            <span>{d.title || 'Untitled Frame'}</span>
          )}
        </div>
      </div>
    </>
  );
}

export function ShapeNode({ id, data, selected }: NodeProps<WhiteboardNode>) {
  const d = data as ShapeNodeData;
  const { updateNodeData } = useReactFlow();
  const [editing, setEditing] = useState(false);

  const shapeRadius =
    d.shape === 'circle'
      ? 'rounded-full'
      : d.shape === 'rounded'
        ? 'rounded-3xl'
        : d.shape === 'diamond'
          ? 'rounded-xl rotate-45'
          : 'rounded-md';

  return (
    <>
      <NodeResizer isVisible={selected} minWidth={120} minHeight={80} />
      <FloatingNodeActions
        id={id}
        selected={selected}
        color={d.color || 'sky'}
        showColors
        shape={d.shape || 'rectangle'}
      />
      <div
        onDoubleClick={() => setEditing(true)}
        className={cn(
          'h-full w-full min-w-36 min-h-24 border-2 flex items-center justify-center p-3 text-center shadow-sm transition-all',
          NOTE_COLOR_MAP[d.color || 'sky'],
          shapeRadius,
          selected && 'ring-2 ring-primary/70'
        )}
      >
        <div className={cn('w-full', d.shape === 'diamond' && '-rotate-45')}>
          {editing ? (
            <textarea
              autoFocus
              value={d.text}
              onChange={(e) => updateNodeData(id, { text: e.target.value })}
              onBlur={() => setEditing(false)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setEditing(false);
              }}
              className="nodrag w-full resize-none bg-transparent text-center text-xs font-medium outline-none"
            />
          ) : (
            <p className="whitespace-pre-wrap text-xs font-medium">
              {d.text || 'Double-click'}
            </p>
          )}
        </div>
      </div>
    </>
  );
}

export function TextNode({ id, data, selected }: NodeProps<WhiteboardNode>) {
  const d = data as TextNodeData;
  const { updateNodeData } = useReactFlow();
  const [editing, setEditing] = useState(false);

  const sizeClass =
    d.fontSize === 'lg' ? 'text-xl font-bold' : d.fontSize === 'sm' ? 'text-xs' : 'text-sm font-medium';

  return (
    <>
      <NodeResizer isVisible={selected} minWidth={120} minHeight={40} />
      <FloatingNodeActions id={id} selected={selected} />
      <div
        onDoubleClick={() => setEditing(true)}
        className={cn(
          'h-full w-full min-w-36 min-h-10 rounded-md px-2 py-1 text-foreground transition-all',
          selected && 'ring-1 ring-primary/60 bg-card/40'
        )}
      >
        {editing ? (
          <textarea
            autoFocus
            value={d.text}
            onChange={(e) => updateNodeData(id, { text: e.target.value })}
            onBlur={() => setEditing(false)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setEditing(false);
            }}
            className={cn('nodrag h-full w-full resize-none bg-transparent outline-none', sizeClass)}
          />
        ) : (
          <p className={cn('whitespace-pre-wrap', sizeClass)}>
            {d.text || 'Double-click to type...'}
          </p>
        )}
      </div>
    </>
  );
}

export function OutputNode({ id, data, selected }: NodeProps<WhiteboardNode>) {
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
    <>
      <FloatingNodeActions id={id} selected={selected} />
      <div className={cn('w-80 rounded-xl border bg-card text-card-foreground shadow-sm transition-all', d.status === 'skipped' && 'opacity-50', nodeRingClass(d.status, selected))}>
        <Handle type="target" position={Position.Left} className="!h-3 !w-3 !border-2 !border-background !bg-cyan-500" />
        <div className="flex items-center justify-between border-b border-border/70 bg-cyan-500/10 px-3 py-2 rounded-t-xl">
          <div className="flex items-center gap-2 min-w-0">
            <FileOutput className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
            <span className="truncate text-xs font-semibold">{d.label}</span>
          </div>
          <div className="flex items-center gap-1.5">
            {d.output && (
              <button type="button" onClick={handleCopy} className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground" title="Copy output">
                {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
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
            <p className="text-muted-foreground italic">Run workflow to see final output...</p>
          )}
        </div>
      </div>
    </>
  );
}

export const whiteboardNodeTypes = {
  trigger: TriggerNode,
  agent: AgentNode,
  tool: ToolNode,
  router: RouterNode,
  note: NoteNode,
  frame: FrameNode,
  shape: ShapeNode,
  text: TextNode,
  output: OutputNode,
};
