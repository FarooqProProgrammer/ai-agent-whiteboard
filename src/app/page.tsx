'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { addEdge, type Connection, type OnEdgesChange, type OnNodesChange } from '@xyflow/react';
import { toPng } from 'html-to-image';
import { TopToolbar } from '@/components/TopToolbar';
import { LeftPalette } from '@/components/LeftPalette';
import { WhiteboardCanvas } from '@/components/WhiteboardCanvas';
import { RightInspector } from '@/components/RightInspector';
import { SettingsModal } from '@/components/SettingsModal';
import { BOARD_TEMPLATES } from '@/lib/templates';
import { pushHistory, stepRedo, stepUndo, type HistoryState } from '@/lib/history';
import {
  DEFAULT_SETTINGS, loadActiveBoardId, loadBoards, loadSettings, loadTheme,
  parseImportedBoard, saveActiveBoardId, saveBoards, saveSettings, saveTheme,
} from '@/lib/storage';
import type {
  BoardDocument, ExecutionEvent, ExecutionLogEntry, FreehandStroke, NodeKind,
  ProviderSettings, WhiteboardEdge, WhiteboardNode, WhiteboardNodeData,
} from '@/types/whiteboard';

function createDefaultNodeData(kind: NodeKind): WhiteboardNodeData {
  switch (kind) {
    case 'trigger':
      return { kind: 'trigger', label: 'Trigger Prompt', prompt: 'Enter your starting prompt here...', status: 'idle' };
    case 'agent':
      return { kind: 'agent', label: 'AI Agent', role: 'Specialist', systemPrompt: 'Analyze the upstream input and provide a structured response.', status: 'idle' };
    case 'tool':
      return { kind: 'tool', label: 'Markdown Tool', toolKind: 'markdown_format', config: 'Processed Result', status: 'idle' };
    case 'router':
      return { kind: 'router', label: 'Condition Router', operator: 'contains', value: 'API', status: 'idle' };
    case 'note':
      return { kind: 'note', label: 'Sticky Note', text: 'Double-click to edit sticky note...', color: 'amber' };
    case 'frame':
      return { kind: 'frame', label: 'Section Frame', title: 'Agent Phase', color: 'slate' };
    case 'shape':
      return { kind: 'shape', label: 'Shape', shape: 'rectangle', text: 'Double-click', color: 'sky' };
    case 'text':
      return { kind: 'text', label: 'Text', text: 'Double-click to type...', fontSize: 'lg' };
    case 'output':
      return { kind: 'output', label: 'Final Output', format: 'markdown', status: 'idle' };
  }
}

export default function HomePage() {
  const [boards, setBoards] = useState<BoardDocument[]>(() => [BOARD_TEMPLATES[0].board()]);
  const [activeBoardId, setActiveBoardId] = useState<string>('');
  const [settings, setSettings] = useState<ProviderSettings>(DEFAULT_SETTINGS);
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
  const [hydrated, setHydrated] = useState(false);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<'properties' | 'trace'>('properties');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [logs, setLogs] = useState<ExecutionLogEntry[]>([]);
  const [runError, setRunError] = useState<string | null>(null);
  const [activeTool, setActiveTool] = useState<'select' | 'pan' | 'pen'>('select');
  const [history, setHistory] = useState<HistoryState>({ past: [], future: [] });

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const loadedBoards = loadBoards();
    const savedActiveId = loadActiveBoardId();
    const validActive = loadedBoards.find((b) => b.id === savedActiveId)?.id ?? loadedBoards[0].id;
    setBoards(loadedBoards);
    setActiveBoardId(validActive);
    setSettings(loadSettings());
    setTheme(loadTheme());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.classList.toggle('light', theme === 'light');
    saveTheme(theme);
  }, [theme, hydrated]);

  useEffect(() => { if (hydrated) saveBoards(boards); }, [boards, hydrated]);
  useEffect(() => { if (hydrated && activeBoardId) saveActiveBoardId(activeBoardId); }, [activeBoardId, hydrated]);

  const activeBoard = useMemo(() => boards.find((b) => b.id === activeBoardId) ?? boards[0], [boards, activeBoardId]);
  const selectedNode = useMemo(() => activeBoard.nodes.find((n) => n.id === selectedNodeId) ?? null, [activeBoard.nodes, selectedNodeId]);

  const updateActiveBoard = useCallback(
    (updater: (board: BoardDocument) => BoardDocument, recordHistory = false) => {
      setBoards((prev) =>
        prev.map((b) => {
          if (b.id !== activeBoard.id) return b;
          if (recordHistory) {
            setHistory((h) =>
              pushHistory(h, {
                nodes: b.nodes,
                edges: b.edges,
                strokes: b.strokes ?? [],
              })
            );
          }
          return { ...updater(b), updatedAt: Date.now() };
        })
      );
    },
    [activeBoard.id]
  );

  const handleUndo = useCallback(() => {
    const currentSnap = {
      nodes: activeBoard.nodes,
      edges: activeBoard.edges,
      strokes: activeBoard.strokes ?? [],
    };
    const { history: nextHistory, snapshot } = stepUndo(history, currentSnap);
    if (!snapshot) return;
    setHistory(nextHistory);
    updateActiveBoard((b) => ({
      ...b,
      nodes: snapshot.nodes,
      edges: snapshot.edges,
      strokes: snapshot.strokes,
    }));
  }, [activeBoard.edges, activeBoard.nodes, activeBoard.strokes, history, updateActiveBoard]);

  const handleRedo = useCallback(() => {
    const currentSnap = {
      nodes: activeBoard.nodes,
      edges: activeBoard.edges,
      strokes: activeBoard.strokes ?? [],
    };
    const { history: nextHistory, snapshot } = stepRedo(history, currentSnap);
    if (!snapshot) return;
    setHistory(nextHistory);
    updateActiveBoard((b) => ({
      ...b,
      nodes: snapshot.nodes,
      edges: snapshot.edges,
      strokes: snapshot.strokes,
    }));
  }, [activeBoard.edges, activeBoard.nodes, activeBoard.strokes, history, updateActiveBoard]);

  // Global keyboard shortcuts (Undo/Redo, Duplicate, V/H/P tools)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (isTyping) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && selectedNode) {
        e.preventDefault();
        const copyId = `${selectedNode.type || 'node'}-${Date.now()}`;
        const copy: WhiteboardNode = {
          ...selectedNode,
          id: copyId,
          position: { x: selectedNode.position.x + 36, y: selectedNode.position.y + 36 },
          selected: true,
        };
        updateActiveBoard((b) => ({ ...b, nodes: [...b.nodes, copy] }), true);
        setSelectedNodeId(copyId);
      } else if (!e.ctrlKey && !e.metaKey) {
        if (e.key.toLowerCase() === 'v') setActiveTool('select');
        else if (e.key.toLowerCase() === 'h') setActiveTool('pan');
        else if (e.key.toLowerCase() === 'p') setActiveTool('pen');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRedo, handleUndo, selectedNode, updateActiveBoard]);

  const handleNodesChange: OnNodesChange<WhiteboardNode> = useCallback(
    (changes) => {
      updateActiveBoard((b) => ({ ...b, nodes: changes.applyTo(b.nodes) }));
    },
    [updateActiveBoard]
  );

  const handleEdgesChange: OnEdgesChange<WhiteboardEdge> = useCallback(
    (changes) => {
      updateActiveBoard((b) => ({ ...b, edges: changes.applyTo(b.edges) }));
    },
    [updateActiveBoard]
  );

  const handleConnect = useCallback(
    (connection: Connection) => {
      updateActiveBoard(
        (b) => ({
          ...b,
          edges: addEdge(
            { ...connection, label: connection.sourceHandle || undefined },
            b.edges
          ),
        }),
        true
      );
    },
    [updateActiveBoard]
  );

  const handleAddNodeAt = useCallback(
    (kind: NodeKind, position?: { x: number; y: number }) => {
      const id = `${kind}-${Date.now()}`;
      const newNode: WhiteboardNode = {
        id,
        type: kind,
        position: position ?? {
          x: 240 + (activeBoard.nodes.length % 4) * 60,
          y: 140 + (activeBoard.nodes.length % 4) * 50,
        },
        ...(kind === 'frame' ? { zIndex: -1, style: { width: 380, height: 260 } } : {}),
        data: createDefaultNodeData(kind),
      };
      updateActiveBoard((b) => ({ ...b, nodes: [...b.nodes, newNode] }), true);
      setSelectedNodeId(id);
      setInspectorTab('properties');
      setActiveTool('select');
    },
    [activeBoard.nodes.length, updateActiveBoard]
  );

  const handleUpdateNodeData = useCallback(
    (nodeId: string, patch: Partial<WhiteboardNodeData>) => {
      updateActiveBoard((b) => ({
        ...b,
        nodes: b.nodes.map((n) =>
          n.id === nodeId
            ? { ...n, data: { ...n.data, ...patch } as WhiteboardNodeData }
            : n
        ),
      }));
    },
    [updateActiveBoard]
  );

  const handleDeleteNode = useCallback(
    (nodeId: string) => {
      updateActiveBoard(
        (b) => ({
          ...b,
          nodes: b.nodes.filter((n) => n.id !== nodeId),
          edges: b.edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
        }),
        true
      );
      if (selectedNodeId === nodeId) setSelectedNodeId(null);
    },
    [selectedNodeId, updateActiveBoard]
  );

  const handleAddStroke = useCallback(
    (stroke: FreehandStroke) => {
      updateActiveBoard(
        (b) => ({ ...b, strokes: [...(b.strokes ?? []), stroke] }),
        true
      );
    },
    [updateActiveBoard]
  );

  const handleClearStrokes = useCallback(() => {
    updateActiveBoard((b) => ({ ...b, strokes: [] }), true);
  }, [updateActiveBoard]);

  const handleExportPng = useCallback(async () => {
    const el = document.getElementById('whiteboard-export-root');
    if (!el) return;
    try {
      const dataUrl = await toPng(el, {
        backgroundColor: theme === 'dark' ? '#18181b' : '#f5f6f8',
        pixelRatio: 2,
      });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${activeBoard.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
      a.click();
    } catch (err) {
      setRunError(err instanceof Error ? err.message : 'Failed to export PNG.');
    }
  }, [activeBoard.name, theme]);

  const handleResetStatus = useCallback(() => {
    setRunError(null);
    setLogs([]);
    updateActiveBoard((b) => ({
      ...b,
      nodes: b.nodes.map((n) => ({
        ...n,
        data: {
          ...n.data,
          status: 'idle',
          output: undefined,
          error: undefined,
          durationMs: undefined,
          ...(n.data.kind === 'router' ? { matchedBranch: undefined } : {}),
        } as WhiteboardNodeData,
      })),
      edges: b.edges.map((e) => ({ ...e, animated: false })),
    }));
  }, [updateActiveBoard]);

  const handleStop = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsRunning(false);
  }, []);

  const handleRun = useCallback(async () => {
    if (isRunning) return;
    handleResetStatus();
    setIsRunning(true);
    setInspectorTab('trace');
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          nodes: activeBoard.nodes,
          edges: activeBoard.edges,
          settings,
        }),
      });
      if (!res.ok || !res.body) throw new Error(`Failed to start workflow (${res.status})`);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split('\n\n');
        buffer = parts.pop() || '';

        for (const part of parts) {
          const line = part.trim();
          if (!line.startsWith('data:')) continue;
          const ev = JSON.parse(line.slice(5).trim()) as ExecutionEvent;

          if (ev.type === 'node-status') {
            updateActiveBoard((b) => ({
              ...b,
              nodes: b.nodes.map((n) =>
                n.id === ev.nodeId
                  ? {
                      ...n,
                      data: {
                        ...n.data,
                        status: ev.status,
                        durationMs: ev.durationMs ?? n.data.durationMs,
                        error: ev.error,
                        ...(n.data.kind === 'router' && ev.matchedBranch
                          ? { matchedBranch: ev.matchedBranch }
                          : {}),
                      } as WhiteboardNodeData,
                    }
                  : n
              ),
            }));
            const targetNode = activeBoard.nodes.find((n) => n.id === ev.nodeId);
            setLogs((prev) => {
              const existingIdx = prev.findIndex((l) => l.nodeId === ev.nodeId);
              if (existingIdx >= 0) {
                const updated = [...prev];
                updated[existingIdx] = {
                  ...updated[existingIdx],
                  status: ev.status,
                  durationMs: ev.durationMs,
                  error: ev.error,
                };
                return updated;
              }
              return [
                ...prev,
                {
                  id: `log-${ev.nodeId}`,
                  timestamp: Date.now(),
                  nodeId: ev.nodeId,
                  nodeLabel: targetNode?.data.label ?? ev.nodeId,
                  kind: targetNode?.data.kind ?? 'agent',
                  status: ev.status,
                  output: '',
                  error: ev.error,
                  durationMs: ev.durationMs,
                },
              ];
            });
          } else if (ev.type === 'node-chunk') {
            updateActiveBoard((b) => ({
              ...b,
              nodes: b.nodes.map((n) =>
                n.id === ev.nodeId
                  ? {
                      ...n,
                      data: {
                        ...n.data,
                        output: `${n.data.output ?? ''}${ev.chunk}`,
                      } as WhiteboardNodeData,
                    }
                  : n
              ),
            }));
            setLogs((prev) =>
              prev.map((l) =>
                l.nodeId === ev.nodeId ? { ...l, output: `${l.output}${ev.chunk}` } : l
              )
            );
          } else if (ev.type === 'edge-active') {
            updateActiveBoard((b) => ({
              ...b,
              edges: b.edges.map((e) =>
                e.id === ev.edgeId ? { ...e, animated: ev.active } : e
              ),
            }));
          } else if (ev.type === 'run-error') {
            setRunError(ev.error);
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError')
        setRunError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsRunning(false);
      abortRef.current = null;
    }
  }, [activeBoard.edges, activeBoard.nodes, handleResetStatus, isRunning, settings, updateActiveBoard]);

  const handleGenerateBoard = useCallback(
    async (prompt: string) => {
      setIsGenerating(true);
      setRunError(null);
      try {
        const res = await fetch('/api/generate-board', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, settings }),
        });
        const data = (await res.json()) as { board?: BoardDocument; error?: string };
        if (!res.ok || !data.board) throw new Error(data.error || 'Failed to generate board.');
        setBoards((prev) => [...prev, data.board!]);
        setActiveBoardId(data.board.id);
        setSelectedNodeId(null);
        setLogs([]);
        setHistory({ past: [], future: [] });
      } catch (err) {
        setRunError(err instanceof Error ? err.message : String(err));
      } finally {
        setIsGenerating(false);
      }
    },
    [settings]
  );

  const handleNewBoardFromTemplate = useCallback((templateId: string) => {
    const tpl = BOARD_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    const created = { ...tpl.board(), id: `board-${Date.now()}`, updatedAt: Date.now() };
    setBoards((prev) => [...prev, created]);
    setActiveBoardId(created.id);
    setSelectedNodeId(null);
    setLogs([]);
    setHistory({ past: [], future: [] });
  }, []);

  const handleDeleteBoard = useCallback(() => {
    if (boards.length <= 1) return;
    const remaining = boards.filter((b) => b.id !== activeBoard.id);
    setBoards(remaining);
    setActiveBoardId(remaining[0].id);
    setSelectedNodeId(null);
    setLogs([]);
    setHistory({ past: [], future: [] });
  }, [activeBoard.id, boards]);

  const handleExportJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(activeBoard, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeBoard.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [activeBoard]);

  const handleImportJson = useCallback((jsonText: string) => {
    try {
      const imported = parseImportedBoard(jsonText);
      setBoards((prev) => [...prev, imported]);
      setActiveBoardId(imported.id);
      setSelectedNodeId(null);
      setLogs([]);
      setRunError(null);
      setHistory({ past: [], future: [] });
    } catch (err) {
      setRunError(err instanceof Error ? err.message : 'Invalid JSON file.');
    }
  }, []);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background text-foreground">
      <TopToolbar
        boards={boards}
        activeBoard={activeBoard}
        onSelectBoard={(id) => {
          setActiveBoardId(id);
          setSelectedNodeId(null);
          setLogs([]);
          setHistory({ past: [], future: [] });
        }}
        onRenameBoard={(name) => updateActiveBoard((b) => ({ ...b, name }))}
        onNewBoardFromTemplate={handleNewBoardFromTemplate}
        onDeleteBoard={handleDeleteBoard}
        isRunning={isRunning}
        onRun={handleRun}
        onStop={handleStop}
        onResetStatus={handleResetStatus}
        settings={settings}
        onOpenSettings={() => setSettingsOpen(true)}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onExportPng={handleExportPng}
        canUndo={history.past.length > 0}
        canRedo={history.future.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
      />
      {runError && (
        <div className="flex items-center justify-between bg-destructive/15 px-4 py-1.5 text-xs text-destructive border-b border-destructive/30">
          <span>{runError}</span>
          <button type="button" onClick={() => setRunError(null)} className="underline hover:no-underline">
            Dismiss
          </button>
        </div>
      )}
      <div className="flex flex-1 overflow-hidden">
        <LeftPalette onAddNode={(kind) => handleAddNodeAt(kind)} />
        <WhiteboardCanvas
          nodes={activeBoard.nodes}
          edges={activeBoard.edges}
          strokes={activeBoard.strokes ?? []}
          onNodesChange={handleNodesChange}
          onEdgesChange={handleEdgesChange}
          onConnect={handleConnect}
          onSelectNode={setSelectedNodeId}
          onDropNewNode={handleAddNodeAt}
          onAddStroke={handleAddStroke}
          onClearStrokes={handleClearStrokes}
          activeTool={activeTool}
          onChangeTool={setActiveTool}
          onGenerateBoard={handleGenerateBoard}
          isGenerating={isGenerating}
          theme={theme}
        />
        <RightInspector
          selectedNode={selectedNode}
          onUpdateNodeData={handleUpdateNodeData}
          onDeleteNode={handleDeleteNode}
          logs={logs}
          activeTab={inspectorTab}
          onTabChange={setInspectorTab}
        />
      </div>
      <SettingsModal
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        settings={settings}
        onSave={(next) => {
          setSettings(next);
          saveSettings(next);
        }}
      />
    </div>
  );
}
