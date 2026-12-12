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
import { CopyPlus, Trash2 } from 'lucide-react';
import type {
  AnnotationColor,
  FrameNodeData,
  NoteNodeData,
  ShapeNodeData,
  ShapeVariant,
  TextNodeData,
  WhiteboardNode,
} from '@/types/whiteboard';
import { cn } from '@/lib/utils';

/** Fill / stroke / text colors per annotation color (flat, Miro-like pastels). */
const PALETTE: Record<
  AnnotationColor,
  { fill: string; stroke: string; text: string; label: string }
> = {
  amber: { fill: '#FFF599', stroke: '#E6C800', text: '#1A1A1A', label: 'Yellow' },
  sky: { fill: '#BFE6FF', stroke: '#5DB7F0', text: '#0F1E2E', label: 'Blue' },
  emerald: { fill: '#C3F0CF', stroke: '#5CCB84', text: '#0E2417', label: 'Green' },
  rose: { fill: '#FFC9D4', stroke: '#F27A93', text: '#2D1016', label: 'Pink' },
  slate: { fill: '#FFFFFF', stroke: '#1A1A1F', text: '#1A1A1A', label: 'White' },
};

const COLOR_IDS = Object.keys(PALETTE) as AnnotationColor[];

const HANDLE_CLASS =
  '!h-2.5 !w-2.5 !border-2 !border-white !bg-primary wb-handle';

/** Four connection points, like Miro's hover dots. Loose connection mode lets any link to any. */
function ConnectHandles() {
  return (
    <>
      <Handle id="t" type="source" position={Position.Top} className={HANDLE_CLASS} />
      <Handle id="r" type="source" position={Position.Right} className={HANDLE_CLASS} />
      <Handle id="b" type="source" position={Position.Bottom} className={HANDLE_CLASS} />
      <Handle id="l" type="source" position={Position.Left} className={HANDLE_CLASS} />
    </>
  );
}

function ContextToolbar({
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
      offset={14}
      className="flex items-center gap-1 rounded-xl border border-border bg-card p-1.5 shadow-[0_2px_10px_rgba(5,0,56,0.18)]"
    >
      {showColors &&
        COLOR_IDS.map((c) => (
          <button
            key={c}
            type="button"
            title={PALETTE[c].label}
            onClick={() => updateNodeData(id, { color: c })}
            className={cn(
              'h-5 w-5 rounded-full border transition-transform hover:scale-110',
              color === c && 'ring-2 ring-primary ring-offset-1'
            )}
            style={{ backgroundColor: PALETTE[c].fill, borderColor: PALETTE[c].stroke }}
          />
        ))}
      {shape && (
        <div className="ml-1 flex items-center gap-0.5 border-l border-border pl-1.5">
          {(['rectangle', 'rounded', 'diamond', 'circle'] as ShapeVariant[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => updateNodeData(id, { shape: s })}
              className={cn(
                'rounded-md px-1.5 py-1 text-[11px] capitalize hover:bg-accent',
                shape === s && 'bg-primary text-primary-foreground hover:bg-primary'
              )}
            >
              {s === 'rectangle' ? 'Rect' : s === 'rounded' ? 'Round' : s}
            </button>
          ))}
        </div>
      )}
      <div className="ml-1 flex items-center gap-0.5 border-l border-border pl-1.5">
        <button
          type="button"
          onClick={handleDuplicate}
          title="Duplicate (Ctrl+D)"
          className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <CopyPlus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => deleteElements({ nodes: [{ id }] })}
          title="Delete"
          className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </NodeToolbar>
  );
}

function InlineEditor({
  value,
  onChange,
  onDone,
  className,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  onDone: () => void;
  className?: string;
  placeholder?: string;
}) {
  return (
    <textarea
      autoFocus
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      onFocus={(e) => e.currentTarget.select()}
      onBlur={onDone}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onDone();
      }}
      className={cn(
        'nodrag nowheel h-full w-full resize-none bg-transparent text-center outline-none',
        className
      )}
    />
  );
}

export function NoteNode({ id, data, selected }: NodeProps<WhiteboardNode>) {
  const d = data as NoteNodeData;
  const { updateNodeData } = useReactFlow();
  const [editing, setEditing] = useState(false);
  const p = PALETTE[d.color || 'amber'];

  return (
    <>
      <NodeResizer isVisible={selected} minWidth={120} minHeight={120} keepAspectRatio />
      <ContextToolbar id={id} selected={selected} color={d.color || 'amber'} showColors />
      <ConnectHandles />
      <div
        onDoubleClick={() => setEditing(true)}
        className="flex h-full w-full min-h-[120px] min-w-[120px] items-center justify-center p-4 text-center"
        style={{
          backgroundColor: p.fill,
          color: p.text,
          boxShadow: '0 2px 6px rgba(0,0,0,0.16), 0 1px 1px rgba(0,0,0,0.1)',
        }}
      >
        {editing ? (
          <InlineEditor
            value={d.text}
            onChange={(v) => updateNodeData(id, { text: v })}
            onDone={() => setEditing(false)}
            className="pt-[35%] text-[17px] leading-snug"
          />
        ) : (
          <p className="max-h-full w-full overflow-hidden whitespace-pre-wrap break-words text-[17px] leading-snug">
            {d.text}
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

  return (
    <>
      <NodeResizer isVisible={selected} minWidth={160} minHeight={120} />
      <ContextToolbar id={id} selected={selected} />
      {/* Title sits above the frame, as in Miro */}
      <div
        onDoubleClick={() => setEditing(true)}
        className="absolute -top-6 left-0 max-w-full truncate text-[13px] font-medium text-muted-foreground"
      >
        {editing ? (
          <input
            autoFocus
            value={d.title}
            onChange={(e) => updateNodeData(id, { title: e.target.value, label: e.target.value })}
            onFocus={(e) => e.currentTarget.select()}
            onBlur={() => setEditing(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') setEditing(false);
            }}
            className="nodrag w-48 bg-transparent text-[13px] font-medium text-foreground outline-none"
          />
        ) : (
          <span className={cn(selected && 'text-primary')}>{d.title || 'Frame'}</span>
        )}
      </div>
      <div
        className={cn(
          'h-full w-full min-h-[120px] min-w-[160px] border bg-white shadow-[0_1px_3px_rgba(0,0,0,0.12)] dark:bg-card',
          selected ? 'border-primary' : 'border-[#D9DCE3] dark:border-border'
        )}
      />
    </>
  );
}

function ShapeSvg({ shape, fill, stroke }: { shape: ShapeVariant; fill: string; stroke: string }) {
  const common = {
    fill,
    stroke,
    strokeWidth: 2,
    vectorEffect: 'non-scaling-stroke' as const,
  };
  return (
    <svg
      className="absolute inset-0 h-full w-full overflow-visible"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden
    >
      {shape === 'circle' ? (
        <ellipse cx="50" cy="50" rx="49" ry="49" {...common} />
      ) : shape === 'diamond' ? (
        <polygon points="50,1 99,50 50,99 1,50" {...common} />
      ) : (
        <rect
          x="1"
          y="1"
          width="98"
          height="98"
          rx={shape === 'rounded' ? 14 : 0}
          ry={shape === 'rounded' ? 14 : 0}
          {...common}
        />
      )}
    </svg>
  );
}

export function ShapeNode({ id, data, selected }: NodeProps<WhiteboardNode>) {
  const d = data as ShapeNodeData;
  const { updateNodeData } = useReactFlow();
  const [editing, setEditing] = useState(false);
  const p = PALETTE[d.color || 'slate'];
  const shape = d.shape || 'rectangle';

  return (
    <>
      <NodeResizer isVisible={selected} minWidth={60} minHeight={60} />
      <ContextToolbar
        id={id}
        selected={selected}
        color={d.color || 'slate'}
        showColors
        shape={shape}
      />
      <ConnectHandles />
      <div
        onDoubleClick={() => setEditing(true)}
        className="relative flex h-full w-full min-h-[60px] min-w-[60px] items-center justify-center p-3 text-center"
        style={{ color: p.text }}
      >
        <ShapeSvg shape={shape} fill={p.fill} stroke={p.stroke} />
        <div className="relative z-[1] w-full">
          {editing ? (
            <InlineEditor
              value={d.text}
              onChange={(v) => updateNodeData(id, { text: v })}
              onDone={() => setEditing(false)}
              className="text-sm font-medium"
            />
          ) : (
            <p className="whitespace-pre-wrap break-words text-sm font-medium">{d.text}</p>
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
    d.fontSize === 'lg' ? 'text-[28px] font-semibold' : d.fontSize === 'sm' ? 'text-sm' : 'text-lg';

  return (
    <>
      <NodeResizer isVisible={selected} minWidth={60} minHeight={32} />
      <ContextToolbar id={id} selected={selected} />
      <ConnectHandles />
      <div
        onDoubleClick={() => setEditing(true)}
        className={cn(
          'h-full w-full min-h-[32px] min-w-[60px] px-1 text-foreground',
          selected && 'outline outline-1 outline-dashed outline-primary'
        )}
      >
        {editing ? (
          <InlineEditor
            value={d.text}
            onChange={(v) => updateNodeData(id, { text: v })}
            onDone={() => setEditing(false)}
            className={cn('text-left', sizeClass)}
          />
        ) : (
          <p className={cn('whitespace-pre-wrap break-words', sizeClass)}>{d.text}</p>
        )}
      </div>
    </>
  );
}

export const whiteboardNodeTypes = {
  note: NoteNode,
  frame: FrameNode,
  shape: ShapeNode,
  text: TextNode,
};
