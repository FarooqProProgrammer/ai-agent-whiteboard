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
import { Loader2, Sparkles } from 'lucide-react';
import { whiteboardNodeTypes } from './nodes/WhiteboardNodes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { NodeKind, WhiteboardEdge, WhiteboardNode } from '@/types/whiteboard';

interface WhiteboardCanvasProps {
  nodes: WhiteboardNode[];
  edges: WhiteboardEdge[];
  onNodesChange: OnNodesChange<WhiteboardNode>;
  onEdgesChange: OnEdgesChange<WhiteboardEdge>;
  onConnect: (connection: Connection) => void;
  onSelectNode: (nodeId: string | null) => void;
  onDropNewNode: (kind: NodeKind, position: { x: number; y: number }) => void;
  onGenerateBoard: (prompt: string) => Promise<void>;
  isGenerating: boolean;
  theme: 'dark' | 'light';
}

export function WhiteboardCanvas({
  nodes,
  edges,
  onNodesChange,
  onEdgesChange,
  onConnect,
  onSelectNode,
  onDropNewNode,
  onGenerateBoard,
  isGenerating,
  theme,
}: WhiteboardCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [rfInstance, setRfInstance] =
    useState<ReactFlowInstance<WhiteboardNode, WhiteboardEdge> | null>(null);
  const [copilotPrompt, setCopilotPrompt] = useState('');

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
    <div ref={wrapperRef} className="relative flex-1 h-full">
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
        onSelectionChange={({ nodes: selected }) => {
          onSelectNode(selected[0]?.id ?? null);
        }}
        fitView
        deleteKeyCode={['Backspace', 'Delete']}
        defaultEdgeOptions={{
          style: { strokeWidth: 2 },
        }}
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
      </ReactFlow>

      {/* AI Board Copilot Bar */}
      <form
        onSubmit={handleGenerateSubmit}
        className="absolute bottom-4 left-1/2 z-10 flex w-[min(560px,calc(100%-2rem))] -translate-x-1/2 items-center gap-2 rounded-xl border border-border bg-card/95 p-1.5 shadow-lg backdrop-blur"
      >
        <Sparkles className="ml-2 h-4 w-4 shrink-0 text-indigo-400" />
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
