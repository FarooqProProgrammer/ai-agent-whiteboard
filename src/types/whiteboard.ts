import type { Edge, Node } from '@xyflow/react';

export type NodeKind = 'trigger' | 'agent' | 'tool' | 'router' | 'note' | 'output';

export type ExecutionStatus =
  | 'idle'
  | 'queued'
  | 'running'
  | 'completed'
  | 'error'
  | 'skipped';

export type LLMProvider =
  | 'demo'
  | 'openai-compatible'
  | 'openai'
  | 'gemini'
  | 'anthropic';

export type ToolKind =
  | 'http_fetch'
  | 'json_transform'
  | 'markdown_format'
  | 'web_search';

export type RouterOperator = 'contains' | 'regex' | 'min_length' | 'not_empty';

export interface ProviderSettings {
  provider: LLMProvider;
  baseUrl: string;
  apiKey: string;
  model: string;
  temperature: number;
}

export interface BaseNodeData extends Record<string, unknown> {
  kind: NodeKind;
  label: string;
  status?: ExecutionStatus;
  output?: string;
  error?: string;
  durationMs?: number;
}

export interface TriggerNodeData extends BaseNodeData {
  kind: 'trigger';
  prompt: string;
}

export interface AgentNodeData extends BaseNodeData {
  kind: 'agent';
  role: string;
  systemPrompt: string;
  model?: string;
  temperature?: number;
}

export interface ToolNodeData extends BaseNodeData {
  kind: 'tool';
  toolKind: ToolKind;
  config: string; // URL for http_fetch, dot-path/template for json_transform, heading for markdown_format, query template for web_search
}

export interface RouterNodeData extends BaseNodeData {
  kind: 'router';
  operator: RouterOperator;
  value: string;
  matchedBranch?: 'true' | 'false';
}

export interface NoteNodeData extends BaseNodeData {
  kind: 'note';
  text: string;
  color?: 'amber' | 'sky' | 'emerald' | 'rose';
}

export interface OutputNodeData extends BaseNodeData {
  kind: 'output';
  format: 'markdown' | 'plain';
}

export type WhiteboardNodeData =
  | TriggerNodeData
  | AgentNodeData
  | ToolNodeData
  | RouterNodeData
  | NoteNodeData
  | OutputNodeData;

export type WhiteboardNode = Node<WhiteboardNodeData>;
export type WhiteboardEdge = Edge<{ active?: boolean; label?: string }>;

export interface BoardDocument {
  id: string;
  name: string;
  updatedAt: number;
  nodes: WhiteboardNode[];
  edges: WhiteboardEdge[];
}

export interface ExecutionLogEntry {
  id: string;
  timestamp: number;
  nodeId: string;
  nodeLabel: string;
  kind: NodeKind;
  status: ExecutionStatus;
  output: string;
  error?: string;
  durationMs?: number;
}

export type ExecutionEvent =
  | { type: 'run-start'; totalNodes: number }
  | {
      type: 'node-status';
      nodeId: string;
      status: ExecutionStatus;
      durationMs?: number;
      error?: string;
      matchedBranch?: 'true' | 'false';
    }
  | { type: 'node-chunk'; nodeId: string; chunk: string }
  | { type: 'edge-active'; edgeId: string; active: boolean }
  | { type: 'run-complete'; durationMs: number }
  | { type: 'run-error'; error: string };
