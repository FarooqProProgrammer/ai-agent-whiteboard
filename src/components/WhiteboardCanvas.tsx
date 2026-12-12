'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  MarkerType,
  MiniMap,
  ReactFlow,
  type Connection,
  type OnEdgesChange,
  type OnNodesChange,
  type ReactFlowInstance,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Eraser } from 'lucide-react';
import { whiteboardNodeTypes } from './nodes/WhiteboardNodes';
import { FreehandLayer } from './FreehandLayer';
import { ZoomControls } from './ZoomControls';
import { whiteboardEdgeTypes } from './LabeledEdge';
import { SelectionAIBar } from './SelectionAIBar';
import { PresentationController } from './PresentationController';
import { getSlides } from '@/lib/presentation';
import type {
  FreehandStroke,
  NodeKind,
  Tool,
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
  onSelectionChange: (nodeIds: string[]) => void;
  onAskAgent: (message: string) => Promise<void>;
  isThinking: boolean;
  /** Called when a placement tool is used on empty canvas (click). Position is in flow coords. */
  onPlaceNode: (kind: NodeKind, position: { x: number; y: number }) => void;
  onAddStroke: (stroke: FreehandStroke) => void;
  onClearStrokes: () => void;
  activeTool: Tool;
  onChangeTool: (tool: Tool) => void;
  theme: 'dark' | 'light';
  presenting: boolean;
  onExitPresentation: () => void;
}

const PEN_COLORS = ['#1A1A1F', '#4262FF', '#E11D48', '#16A34A', '#F59E0B'];

const PLACEMENT_KIND: Partial<Record<Tool, NodeKind>> = {
  note: 'note',
  text: 'text',
  shape: 'shape',
  frame: 'frame',
};

const TOOL_HINT: Partial<Record<Tool, string>> = {
  note: 'Click anywhere to add a sticky note',
  text: 'Click anywhere to add text',
  shape: 'Click anywhere to add a shape',
  frame: 'Click anywhere to add a frame',
  connector: 'Click one item, then another to connect them',
  pen: 'Click and drag to draw',
  pan: 'Drag to move around the board',
};

export function WhiteboardCanvas({
  nodes,
  edges,
  strokes,
  onNodesChange,
  onEdgesChange,
  onConnect,
  onSelectionChange,
  onAskAgent,
  isThinking,
  onPlaceNode,
  onAddStroke,
  onClearStrokes,
  activeTool,
  onChangeTool,
  theme,
  presenting,
  onExitPresentation,
}: WhiteboardCanvasProps) {
  const [rfInstance, setRfInstance] =
    useState<ReactFlowInstance<WhiteboardNode, WhiteboardEdge> | null>(null);
  const [penColor, setPenColor] = useState(PEN_COLORS[1]);
  const [pendingRaw, setPendingSource] = useState<string | null>(null);
  // Leaving the connector tool cancels a half-made connection.
  const pendingSource = activeTool === 'connector' ? pendingRaw : null;
  const wrapperRef = useRef<HTMLDivElement>(null);
  const lastSelectionRef = useRef('');
  const selectedCount = nodes.filter((n) => n.selected).length;
  const frameSelected =
    selectedCount === 1 && nodes.some((n) => n.selected && n.data.kind === 'frame');
  const slides = useMemo(() => (presenting ? getSlides(nodes) : []), [presenting, nodes]);

  const handlePaneClick = useCallback(
    (event: React.MouseEvent) => {
      const kind = PLACEMENT_KIND[activeTool];
      if (kind && rfInstance) {
        const position = rfInstance.screenToFlowPosition({
          x: event.clientX,
          y: event.clientY,
        });
        onPlaceNode(kind, position);
      } else if (activeTool === 'connector') {
        setPendingSource(null);
      }
    },
    [activeTool, onPlaceNode, rfInstance]
  );

  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: WhiteboardNode) => {
      if (activeTool !== 'connector') return;
      if (!pendingSource) {
        setPendingSource(node.id);
      } else if (pendingSource !== node.id) {
        onConnect({
          source: pendingSource,
          target: node.id,
          sourceHandle: null,
          targetHandle: null,
        });
        setPendingSource(null);
        onChangeTool('select');
      }
    },
    [activeTool, onChangeTool, onConnect, pendingSource]
  );

  const placing = Boolean(PLACEMENT_KIND[activeTool]) || activeTool === 'connector';
  const hint =
    activeTool === 'connector' && pendingSource
      ? 'Now click the item to connect to'
      : TOOL_HINT[activeTool];

  return (
    <div
      ref={wrapperRef}
      id="whiteboard-export-root"
      className={cn(
        'relative h-full flex-1',
        placing && 'wb-tool-place',
        presenting && 'wb-presenting',
        activeTool === 'pan' && 'wb-tool-pan'
      )}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={whiteboardNodeTypes}
        edgeTypes={whiteboardEdgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onInit={setRfInstance}
        onPaneClick={handlePaneClick}
        onNodeClick={handleNodeClick}
        onSelectionChange={({ nodes: selected }) => {
          const ids = selected.map((n) => n.id);
          const key = ids.join('|');
          if (key === lastSelectionRef.current) return; // avoid re-render loops
          lastSelectionRef.current = key;
          onSelectionChange(ids);
        }}
        connectionMode={ConnectionMode.Loose}
        panOnDrag={presenting ? false : activeTool === 'pan' ? true : [1, 2]}
        selectionOnDrag={!presenting && activeTool === 'select'}
        nodesDraggable={!presenting && (activeTool === 'select' || activeTool === 'pan')}
        nodesConnectable={!presenting}
        elementsSelectable={!presenting}
        zoomOnScroll={!presenting}
        zoomOnPinch={!presenting}
        zoomOnDoubleClick={false}
        minZoom={0.1}
        maxZoom={4}
        fitView
        fitViewOptions={{ padding: 0.25 }}
        deleteKeyCode={presenting ? null : ['Backspace', 'Delete']}
        defaultEdgeOptions={{
          type: 'smoothstep',
          style: { strokeWidth: 2 },
          markerEnd: { type: MarkerType.ArrowClosed, width: 18, height: 18, color: '#4b5563' },
        }}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={24}
          size={1.4}
          color={theme === 'dark' ? '#3a3f4b' : '#d3d7e0'}
        />
        {presenting ? (
          <PresentationController slides={slides} onExit={onExitPresentation} />
        ) : (
          <>
            <ZoomControls />
            <MiniMap
              pannable
              zoomable
              position="bottom-right"
              className="!rounded-xl !border !border-border !bg-card !shadow-[0_2px_10px_rgba(5,0,56,0.14)]"
            />
          </>
        )}
        <FreehandLayer
          strokes={strokes}
          activeTool={activeTool}
          penColor={penColor}
          onAddStroke={onAddStroke}
        />
      </ReactFlow>

      {/* Pen options, shown beneath the top bar only while the pen is active */}
      {!presenting && activeTool === 'pen' && (
        <div className="absolute left-1/2 top-16 z-30 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 shadow-[0_2px_10px_rgba(5,0,56,0.14)]">
          {PEN_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setPenColor(c)}
              title="Pen color"
              aria-label={`Pen color ${c}`}
              className={cn(
                'h-5 w-5 rounded-full border border-border transition-transform hover:scale-110',
                penColor === c && 'ring-2 ring-primary ring-offset-2 ring-offset-card'
              )}
              style={{ backgroundColor: c }}
            />
          ))}
          {strokes.length > 0 && (
            <button
              type="button"
              onClick={onClearStrokes}
              title="Clear all drawings"
              className="ml-1 flex items-center gap-1 border-l border-border pl-3 text-xs text-muted-foreground hover:text-destructive"
            >
              <Eraser className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
        </div>
      )}

      {!presenting && selectedCount > 0 && activeTool === 'select' && (
        <SelectionAIBar
          count={selectedCount}
          frameMode={frameSelected}
          isThinking={isThinking}
          onAsk={(prompt) => void onAskAgent(prompt)}
        />
      )}

      {!presenting && hint && (
        <div className="pointer-events-none absolute bottom-5 left-1/2 z-30 -translate-x-1/2 rounded-full bg-[#1A1A1F] px-4 py-1.5 text-xs font-medium text-white shadow-lg">
          {hint}
        </div>
      )}
    </div>
  );
}
