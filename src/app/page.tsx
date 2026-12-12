'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { addEdge, type Connection, type OnEdgesChange, type OnNodesChange } from '@xyflow/react';
import { toPng } from 'html-to-image';
import { TopToolbar } from '@/components/TopToolbar';
import { LeftPalette } from '@/components/LeftPalette';
import { WhiteboardCanvas } from '@/components/WhiteboardCanvas';
import { RightAgentPanel } from '@/components/RightAgentPanel';
import { SettingsModal } from '@/components/SettingsModal';
import { BOARD_TEMPLATES } from '@/lib/templates';
import { DEFAULT_SIZE, withDefaultSize, withDefaultSizes } from '@/lib/nodeDefaults';
import { pushHistory, stepRedo, stepUndo, type HistoryState } from '@/lib/history';
import {
  DEFAULT_SETTINGS, loadActiveBoardId, loadBoards, loadSettings, loadTheme,
  parseImportedBoard, saveActiveBoardId, saveBoards, saveSettings, saveTheme,
} from '@/lib/storage';
import type {
  AIChatMessage, BoardAction, BoardDocument, FreehandStroke, NodeKind,
  ProviderSettings, ShapeVariant, Tool, WhiteboardEdge, WhiteboardNode, WhiteboardNodeData,
} from '@/types/whiteboard';

function createDefaultNodeData(kind: NodeKind): WhiteboardNodeData {
  switch (kind) {
    case 'note':
      return { kind: 'note', label: 'Sticky Note', text: '', color: 'amber' };
    case 'frame':
      return { kind: 'frame', label: 'Frame', title: 'Frame', color: 'slate' };
    case 'shape':
      return { kind: 'shape', label: 'Shape', shape: 'rectangle', text: '', color: 'slate' };
    case 'text':
      return { kind: 'text', label: 'Text', text: 'Text', fontSize: 'md' };
  }
}

function applyBoardActions(
  board: BoardDocument,
  actions: BoardAction[]
): { nodes: WhiteboardNode[]; edges: WhiteboardEdge[] } {
  const newNodes = [...board.nodes];
  const newEdges = [...board.edges];
  const stamp = Date.now();

  actions.forEach((act, idx) => {
    if (act.type === 'add_note') {
      newNodes.push({
        id: `note-ai-${stamp}-${idx}`,
        type: 'note',
        position: { x: act.x ?? 120 + idx * 40, y: act.y ?? 120 + idx * 40 },
        data: {
          kind: 'note',
          label: act.label || 'AI Note',
          text: act.text,
          color: act.color || 'amber',
        },
      });
    } else if (act.type === 'add_frame') {
      newNodes.push({
        id: `frame-ai-${stamp}-${idx}`,
        type: 'frame',
        zIndex: -1,
        position: { x: act.x, y: act.y },
        style: { width: act.width ?? 360, height: act.height ?? 260 },
        data: {
          kind: 'frame',
          label: act.title,
          title: act.title,
          color: act.color || 'slate',
        },
      });
    } else if (act.type === 'add_shape') {
      newNodes.push({
        id: act.id || `shape-ai-${stamp}-${idx}`,
        type: 'shape',
        position: { x: act.x, y: act.y },
        data: {
          kind: 'shape',
          label: act.text.slice(0, 24),
          shape: act.shape || 'rectangle',
          text: act.text,
          color: act.color || 'sky',
        },
      });
    } else if (act.type === 'add_text') {
      newNodes.push({
        id: `text-ai-${stamp}-${idx}`,
        type: 'text',
        position: { x: act.x, y: act.y },
        data: {
          kind: 'text',
          label: 'Text',
          text: act.text,
          fontSize: act.fontSize || 'lg',
        },
      });
    } else if (act.type === 'add_edge') {
      newEdges.push({
        id: `edge-ai-${stamp}-${idx}`,
        source: act.source,
        target: act.target,
        label: act.label,
      });
    }
  });

  return { nodes: newNodes.map(withDefaultSize), edges: newEdges };
}

export default function HomePage() {
  const [boards, setBoards] = useState<BoardDocument[]>(() => [BOARD_TEMPLATES[0].board()]);
  const [activeBoardId, setActiveBoardId] = useState<string>('');
  const [settings, setSettings] = useState<ProviderSettings>(DEFAULT_SETTINGS);
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
  const [hydrated, setHydrated] = useState(false);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [panelTab, setPanelTab] = useState<'agent' | 'properties'>('agent');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [messages, setMessages] = useState<AIChatMessage[]>([]);
  const [boardError, setBoardError] = useState<string | null>(null);
  const [activeTool, setActiveTool] = useState<Tool>('select');
  const [activeShape, setActiveShape] = useState<ShapeVariant>('rectangle');
  const [agentOpen, setAgentOpen] = useState(true);
  const [history, setHistory] = useState<HistoryState>({ past: [], future: [] });

  useEffect(() => {
    const loadedBoards = loadBoards();
    const savedActiveId = loadActiveBoardId();
    const validActive = loadedBoards.find((b) => b.id === savedActiveId)?.id ?? loadedBoards[0].id;
    setBoards(loadedBoards.map((b) => ({ ...b, nodes: withDefaultSizes(b.nodes) })));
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
        const k = e.key.toLowerCase();
        if (k === 'v' || k === 'escape') setActiveTool('select');
        else if (k === 'h') setActiveTool('pan');
        else if (k === 'p') setActiveTool('pen');
        else if (k === 'n') setActiveTool('note');
        else if (k === 't') setActiveTool('text');
        else if (k === 's') setActiveTool('shape');
        else if (k === 'f') setActiveTool('frame');
        else if (k === 'l') setActiveTool('connector');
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
        (b) => ({ ...b, edges: addEdge(connection, b.edges) }),
        true
      );
    },
    [updateActiveBoard]
  );

  const handleAddNodeAt = useCallback(
    (kind: NodeKind, position?: { x: number; y: number }) => {
      const id = `${kind}-${Date.now()}`;
      const size = DEFAULT_SIZE[kind];
      const data = createDefaultNodeData(kind);
      if (data.kind === 'shape') data.shape = activeShape;
      const newNode: WhiteboardNode = {
        id,
        type: kind,
        // Center the new item on the click point, like Miro.
        position: position
          ? { x: position.x - size.width / 2, y: position.y - size.height / 2 }
          : { x: 240 + (activeBoard.nodes.length % 4) * 60, y: 140 + (activeBoard.nodes.length % 4) * 50 },
        ...(kind === 'frame' ? { zIndex: -1 } : {}),
        style: { width: size.width, height: size.height },
        data,
      };
      updateActiveBoard((b) => ({ ...b, nodes: [...b.nodes, newNode] }), true);
      setSelectedNodeId(id);
      setActiveTool('select');
    },
    [activeBoard.nodes.length, activeShape, updateActiveBoard]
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
      setBoardError(err instanceof Error ? err.message : 'Failed to export PNG.');
    }
  }, [activeBoard.name, theme]);

  const handleAskAgent = useCallback(
    async (message: string) => {
      setIsThinking(true);
      setBoardError(null);
      setPanelTab('agent');
      const userMsg: AIChatMessage = {
        id: `msg-u-${Date.now()}`,
        role: 'user',
        content: message,
      };
      setMessages((prev) => [...prev, userMsg]);

      try {
        const res = await fetch('/api/agent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message,
            nodes: activeBoard.nodes,
            selectedNodeIds: selectedNodeId ? [selectedNodeId] : [],
            settings,
          }),
        });
        const data = (await res.json()) as {
          reply?: string;
          actions?: BoardAction[];
          error?: string;
        };
        if (!res.ok) throw new Error(data.error || 'AI Agent failed.');

        const actions = data.actions ?? [];
        if (actions.length > 0) {
          updateActiveBoard((b) => {
            const next = applyBoardActions(b, actions);
            return { ...b, nodes: next.nodes, edges: next.edges };
          }, true);
        }

        const aiMsg: AIChatMessage = {
          id: `msg-a-${Date.now()}`,
          role: 'assistant',
          content: data.reply || 'Done.',
          actionsCount: actions.length,
        };
        setMessages((prev) => [...prev, aiMsg]);
      } catch (err) {
        setBoardError(err instanceof Error ? err.message : String(err));
      } finally {
        setIsThinking(false);
      }
    },
    [activeBoard.nodes, selectedNodeId, settings, updateActiveBoard]
  );

  const handleNewBoardFromTemplate = useCallback((templateId: string) => {
    const tpl = BOARD_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    const created = { ...tpl.board(), id: `board-${Date.now()}`, updatedAt: Date.now() };
    setBoards((prev) => [...prev, created]);
    setActiveBoardId(created.id);
    setSelectedNodeId(null);
    setMessages([]);
    setHistory({ past: [], future: [] });
  }, []);

  const handleDeleteBoard = useCallback(() => {
    if (boards.length <= 1) return;
    const remaining = boards.filter((b) => b.id !== activeBoard.id);
    setBoards(remaining);
    setActiveBoardId(remaining[0].id);
    setSelectedNodeId(null);
    setMessages([]);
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
      setMessages([]);
      setBoardError(null);
      setHistory({ past: [], future: [] });
    } catch (err) {
      setBoardError(err instanceof Error ? err.message : 'Invalid JSON file.');
    }
  }, []);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
      <main className="relative flex min-w-0 flex-1 flex-col">
        <WhiteboardCanvas
          nodes={activeBoard.nodes}
          edges={activeBoard.edges}
          strokes={activeBoard.strokes ?? []}
          onNodesChange={handleNodesChange}
          onEdgesChange={handleEdgesChange}
          onConnect={handleConnect}
          onSelectNode={setSelectedNodeId}
          onPlaceNode={handleAddNodeAt}
          onAddStroke={handleAddStroke}
          onClearStrokes={handleClearStrokes}
          activeTool={activeTool}
          onChangeTool={setActiveTool}
          theme={theme}
        />
        <TopToolbar
          boards={boards}
          activeBoard={activeBoard}
          onSelectBoard={(id) => {
            setActiveBoardId(id);
            setSelectedNodeId(null);
            setMessages([]);
            setHistory({ past: [], future: [] });
          }}
          onRenameBoard={(name) => updateActiveBoard((b) => ({ ...b, name }))}
          onNewBoardFromTemplate={handleNewBoardFromTemplate}
          onDeleteBoard={handleDeleteBoard}
          settings={settings}
          onOpenSettings={() => setSettingsOpen(true)}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
          onExportPng={handleExportPng}
          agentOpen={agentOpen}
          onToggleAgent={() => setAgentOpen((o) => !o)}
        />
        <LeftPalette
          activeTool={activeTool}
          onChangeTool={setActiveTool}
          activeShape={activeShape}
          onChangeShape={setActiveShape}
          canUndo={history.past.length > 0}
          canRedo={history.future.length > 0}
          onUndo={handleUndo}
          onRedo={handleRedo}
        />
        {boardError && (
          <div className="absolute left-1/2 top-20 z-40 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-destructive/30 bg-card px-4 py-2 text-xs text-destructive shadow-lg">
            <span>{boardError}</span>
            <button type="button" onClick={() => setBoardError(null)} className="underline hover:no-underline">
              Dismiss
            </button>
          </div>
        )}
      </main>
      {agentOpen && (
        <RightAgentPanel
          selectedNode={selectedNode}
          onUpdateNodeData={handleUpdateNodeData}
          onDeleteNode={handleDeleteNode}
          messages={messages}
          isThinking={isThinking}
          onAskAgent={handleAskAgent}
          activeTab={panelTab}
          onTabChange={setPanelTab}
        />
      )}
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
