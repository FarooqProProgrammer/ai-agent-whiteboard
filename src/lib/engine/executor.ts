import type {
  AgentNodeData,
  ExecutionEvent,
  OutputNodeData,
  ProviderSettings,
  RouterNodeData,
  ToolNodeData,
  TriggerNodeData,
  WhiteboardEdge,
  WhiteboardNode,
} from '@/types/whiteboard';
import { streamAgentResponse } from '@/lib/llm/provider';
import { runBuiltInTool } from './tools';

export interface ExecuteWorkflowParams {
  nodes: WhiteboardNode[];
  edges: WhiteboardEdge[];
  settings: ProviderSettings;
  signal?: AbortSignal;
  onEvent: (event: ExecutionEvent) => void;
}

export function evaluateRouterCondition(
  node: RouterNodeData,
  input: string
): 'true' | 'false' {
  const val = node.value ?? '';
  switch (node.operator) {
    case 'contains':
      return input.toLowerCase().includes(val.toLowerCase()) ? 'true' : 'false';
    case 'regex': {
      try {
        const re = new RegExp(val, 'i');
        return re.test(input) ? 'true' : 'false';
      } catch {
        return 'false';
      }
    }
    case 'min_length': {
      const min = Number.parseInt(val, 10);
      return Number.isFinite(min) && input.length >= min ? 'true' : 'false';
    }
    case 'not_empty':
      return input.trim().length > 0 ? 'true' : 'false';
    default:
      return 'false';
  }
}

const NON_EXEC_KINDS = new Set(['note', 'frame', 'shape', 'text']);

export function buildTopologicalOrder(
  nodes: WhiteboardNode[],
  edges: WhiteboardEdge[]
): WhiteboardNode[] {
  const execNodes = nodes.filter((n) => !NON_EXEC_KINDS.has(n.data.kind));
  const nodeMap = new Map(execNodes.map((n) => [n.id, n]));
  const inDegree = new Map<string, number>();
  const adj = new Map<string, string[]>();

  for (const n of execNodes) {
    inDegree.set(n.id, 0);
    adj.set(n.id, []);
  }

  for (const e of edges) {
    if (!nodeMap.has(e.source) || !nodeMap.has(e.target)) continue;
    adj.get(e.source)!.push(e.target);
    inDegree.set(e.target, (inDegree.get(e.target) ?? 0) + 1);
  }

  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }

  const ordered: WhiteboardNode[] = [];
  while (queue.length > 0) {
    const id = queue.shift()!;
    ordered.push(nodeMap.get(id)!);
    for (const next of adj.get(id) ?? []) {
      const nextDeg = (inDegree.get(next) ?? 1) - 1;
      inDegree.set(next, nextDeg);
      if (nextDeg === 0) queue.push(next);
    }
  }

  if (ordered.length !== execNodes.length) {
    throw new Error(
      'Workflow contains a cycle. Only DAG (directed acyclic) flows are supported.'
    );
  }

  return ordered;
}

export async function executeWorkflow({
  nodes,
  edges,
  settings,
  signal,
  onEvent,
}: ExecuteWorkflowParams): Promise<Record<string, string>> {
  const runStart = Date.now();
  const ordered = buildTopologicalOrder(nodes, edges);

  const hasTrigger = ordered.some((n) => n.data.kind === 'trigger');
  if (!hasTrigger && ordered.length > 0) {
    throw new Error('Workflow requires at least one Trigger node to start.');
  }

  onEvent({ type: 'run-start', totalNodes: ordered.length });

  const outputs: Record<string, string> = {};
  const activeEdges = new Set<string>();
  const skippedNodes = new Set<string>();

  // Pre-build incoming edges map
  const incomingByNode = new Map<string, WhiteboardEdge[]>();
  const outgoingByNode = new Map<string, WhiteboardEdge[]>();
  for (const n of ordered) {
    incomingByNode.set(n.id, []);
    outgoingByNode.set(n.id, []);
  }
  for (const e of edges) {
    if (incomingByNode.has(e.target) && outgoingByNode.has(e.source)) {
      incomingByNode.get(e.target)!.push(e);
      outgoingByNode.get(e.source)!.push(e);
    }
  }

  for (const node of ordered) {
    if (signal?.aborted) {
      throw new Error('Workflow run cancelled by user.');
    }

    const incoming = incomingByNode.get(node.id) ?? [];
    // If a non-trigger node has incoming edges, at least one must be active; otherwise skip it
    if (node.data.kind !== 'trigger' && incoming.length > 0) {
      const activeIncoming = incoming.filter((e) => activeEdges.has(e.id));
      if (activeIncoming.length === 0) {
        skippedNodes.add(node.id);
        onEvent({ type: 'node-status', nodeId: node.id, status: 'skipped' });
        continue;
      }
    }

    // Gather upstream context from active incoming edges
    const upstreamTexts = incoming
      .filter((e) => activeEdges.has(e.id) && outputs[e.source] !== undefined)
      .map((e) => {
        const srcNode = ordered.find((n) => n.id === e.source);
        const label = srcNode?.data.label ?? e.source;
        return incoming.length > 1
          ? `### From ${label}\n${outputs[e.source]}`
          : outputs[e.source];
      });

    const combinedInput = upstreamTexts.join('\n\n');

    const nodeStart = Date.now();
    onEvent({ type: 'node-status', nodeId: node.id, status: 'running' });

    try {
      let nodeOutput = '';
      let matchedBranch: 'true' | 'false' | undefined;

      switch (node.data.kind) {
        case 'trigger': {
          const data = node.data as TriggerNodeData;
          nodeOutput = data.prompt?.trim() || 'Empty trigger prompt.';
          onEvent({ type: 'node-chunk', nodeId: node.id, chunk: nodeOutput });
          break;
        }

        case 'agent': {
          const data = node.data as AgentNodeData;
          nodeOutput = await streamAgentResponse({
            settings,
            role: data.role,
            label: data.label,
            systemPrompt: data.systemPrompt,
            userPrompt: combinedInput || 'No upstream input provided.',
            modelOverride: data.model,
            temperatureOverride: data.temperature,
            signal,
            onChunk: (chunk) => {
              onEvent({ type: 'node-chunk', nodeId: node.id, chunk });
            },
          });
          break;
        }

        case 'tool': {
          const data = node.data as ToolNodeData;
          nodeOutput = await runBuiltInTool({
            toolKind: data.toolKind,
            config: data.config,
            upstreamInput: combinedInput,
            signal,
          });
          onEvent({ type: 'node-chunk', nodeId: node.id, chunk: nodeOutput });
          break;
        }

        case 'router': {
          const data = node.data as RouterNodeData;
          matchedBranch = evaluateRouterCondition(data, combinedInput);
          nodeOutput = combinedInput;
          onEvent({
            type: 'node-chunk',
            nodeId: node.id,
            chunk: `Condition (${data.operator} "${data.value}") → ${matchedBranch.toUpperCase()}`,
          });
          break;
        }

        case 'output': {
          const data = node.data as OutputNodeData;
          nodeOutput =
            data.format === 'plain'
              ? combinedInput.replace(/^#{1,6}\s+/gm, '')
              : combinedInput;
          onEvent({ type: 'node-chunk', nodeId: node.id, chunk: nodeOutput });
          break;
        }
      }

      outputs[node.id] = nodeOutput;
      const durationMs = Date.now() - nodeStart;
      onEvent({
        type: 'node-status',
        nodeId: node.id,
        status: 'completed',
        durationMs,
        matchedBranch,
      });

      // Activate matching outgoing edges
      const outgoing = outgoingByNode.get(node.id) ?? [];
      for (const edge of outgoing) {
        if (node.data.kind === 'router') {
          const handle = edge.sourceHandle || 'true';
          if (handle === matchedBranch) {
            activeEdges.add(edge.id);
            onEvent({ type: 'edge-active', edgeId: edge.id, active: true });
          }
        } else {
          activeEdges.add(edge.id);
          onEvent({ type: 'edge-active', edgeId: edge.id, active: true });
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      onEvent({
        type: 'node-status',
        nodeId: node.id,
        status: 'error',
        durationMs: Date.now() - nodeStart,
        error: message,
      });
      throw err;
    }
  }

  onEvent({ type: 'run-complete', durationMs: Date.now() - runStart });
  return outputs;
}
