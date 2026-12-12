'use client';

import React, { useCallback, useRef, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  type Connection,
  type OnEdgesChange,
  type OnNodesChange,
  type ReactFlowInstance,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  Eraser,
  Hand,
  Loader2,
  MousePointer2,
  Pencil,
  Sparkles,
} from 'lucide-react';
import { whiteboardNodeTypes } from './nodes/WhiteboardNodes';
import { FreehandLayer } from './FreehandLayer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type {
  FreehandStroke,
  NodeKind,
  WhiteboardEdge,
  WhiteboardNode,
} from '@/types/whiteboard';
import { cn } from '@/lib/utils';

interface WhiteboardCanvasProps {
  nodes: WhiteboardNode[];
  edges: WhiteboardEdge[];
  strokes: FreehandStroke[];
  onNodesChange: OnNodesChange<WhiteboardNode>;
  onEdgesChange: OnEdgesChange<WhiteboardEdge>;
  onConnect: (connection: Connection) => void;
  onSelectNode: (nodeId: string | null) => void;
  onDropNewNode: (kind: NodeKind, position: { x: number; y: number }) => void;
  onAddStroke: (stroke: FreehandStroke) => void;
  onClearStrokes: () => void;
  activeTool: 'select' | 'pan' | 'pen';
  onChangeTool: (tool: 'select' | 'pan' | 'pen') => void;
  onGenerateBoard: (prompt: string) => Promise<void>;
  isGenerating: boolean;
  theme: 'dark' | 'light';
}

const PEN_COLORS = ['#050038', '#4262FF', '#E11D48', '#16A34A', '#F59E0B'];

export function WhiteboardCanvas({
  nodes,
  edges,
  strokes,
  onNodesChange,
  onEdgesChange,
  onConnect,
  onSelectNode,
  onDropNewNode,
  onAddStroke,
  onClearStrokes,
  activeTool,
  onChangeTool,
  onGenerateBoard,
  isGenerating,
  theme,
}: WhiteboardCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [rfInstance, setRfInstance] =
    useState<ReactFlowInstance<WhiteboardNode, WhiteboardEdge> | null>(null);
  const [copilotPrompt, setCopilotPrompt] = useState('');
  const [penColor, setPenColor] = useState(PEN_COLORS[1]);

  const handleDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const handleDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const kind = event.dataTransfer.getData(
        'application/reactflow-kind'
      ) as NodeKind;
      if (!kind || !rfInstance) return;
      const position = rfInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      onDropNewNode(kind, position);
    },
    [rfInstance, onDropNewNode]
  );

  const handleGenerateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = copilotPrompt.trim();
    if (!trimmed || isGenerating) return;
    await onGenerateBoard(trimmed);
    setCopilotPrompt('');
  };

  return (
    <div ref={wrapperRef} id="whiteboard-export-root" className="relative flex-1 h-full">
      {/* Floating Miro Tool Dock (Top Center) */}
      <div className="absolute top-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-xl border border-border bg-card/95 p-1 shadow-md backdrop-blur">
        <button
          type="button"
          onClick={() => onChangeTool('select')}
          title="Select (V)"
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-lg transition-colors',
            activeTool === 'select'
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:bg-accent hover:text-foreground'
          )}
        >
          <MousePointer2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onChangeTool('pan')}
          title="Hand / Pan (H)"
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-lg transition-colors',
            activeTool === 'pan'
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:bg-accent hover:text-foreground'
          )}
        >
          <Hand className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onChangeTool('pen')}
          title="Freehand Pen (P)"
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-lg transition-colors',
            activeTool === 'pen'
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:bg-accent hover:text-foreground'
          )}
        >
          <Pencil className="h-4 w-4" />
        </button>

        {activeTool === 'pen' && (
          <div className="flex items-center gap-1.5 border-l border-border pl-2 pr-1">
            {PEN_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setPenColor(c)}
                className={cn(
                  'h-4 w-4 rounded-full border border-border transition-transform hover:scale-110',
                  penColor === c && 'ring-2 ring-primary ring-offset-1'
                )}
                style={{ backgroundColor: c }}
                title="Pen color"
              />
            ))}
          </div>
        )}

        {strokes.length > 0 && (
          <button
            type="button"
            onClick={onClearStrokes}
            title="Clear freehand drawings"
            className="flex h-8 items-center gap-1 rounded-lg border-l border-border pl-2 pr-2 text-xs text-muted-foreground hover:text-destructive"
          >
            <Eraser className="h-3.5 w-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>

      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={whiteboardNodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onInit={setRfInstance}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onSelectionChange={({ nodes: selected }) =>
          onSelectNode(selected[0]?.id ?? null)
        }
        panOnDrag={activeTool === 'pan'}
        selectionOnDrag={activeTool === 'select'}
        fitView
        deleteKeyCode={['Backspace', 'Delete']}
        defaultEdgeOptions={{ style: { strokeWidth: 2 } }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1.2}
          color={theme === 'dark' ? '#334155' : '#cbd2df'}
        />
        <Controls />
        <MiniMap
          pannable
          zoomable
          className="!bg-card !border !border-border !rounded-lg"
        />
        <FreehandLayer
          strokes={strokes}
          activeTool={activeTool}
          penColor={penColor}
          onAddStroke={onAddStroke}
        />
      </ReactFlow>

      {/* AI Board Copilot Bar */}
      <form
        onSubmit={handleGenerateSubmit}
        className="absolute bottom-4 left-1/2 z-30 flex w-[min(560px,calc(100%-2rem))] -translate-x-1/2 items-center gap-2 rounded-xl border border-border bg-card/95 p-1.5 shadow-lg backdrop-blur"
      >
        <Sparkles className="ml-2 h-4 w-4 shrink-0 text-primary" />
        <Input
          value={copilotPrompt}
          onChange={(e) => setCopilotPrompt(e.target.value)}
          placeholder="AI Copilot: Describe a multi-agent workflow to generate..."
          className="h-8 border-0 bg-transparent text-xs shadow-none focus-visible:ring-0"
          disabled={isGenerating}
        />
        <Button
          type="submit"
          size="sm"
          className="h-8 shrink-0 gap-1.5 text-xs"
          disabled={isGenerating || !copilotPrompt.trim()}
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Building...
            </>
          ) : (
            'Generate Board'
          )}
        </Button>
      </form>
    </div>
  );
}
