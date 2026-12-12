import { describe, expect, it } from 'vitest';
import {
  buildTopologicalOrder,
  evaluateRouterCondition,
  executeWorkflow,
} from './executor';
import type {
  ExecutionEvent,
  ProviderSettings,
  RouterNodeData,
  WhiteboardEdge,
  WhiteboardNode,
} from '@/types/whiteboard';

const DEMO_SETTINGS: ProviderSettings = {
  provider: 'demo',
  baseUrl: '',
  apiKey: '',
  model: 'demo-agent-v1',
  temperature: 0.5,
};

describe('buildTopologicalOrder', () => {
  it('excludes note nodes and orders DAG nodes topologically', () => {
    const nodes: WhiteboardNode[] = [
      {
        id: 'note-1',
        type: 'note',
        position: { x: 0, y: 0 },
        data: { kind: 'note', label: 'Note', text: 'Ignore me' },
      },
      {
        id: 'out-1',
        type: 'output',
        position: { x: 200, y: 0 },
        data: { kind: 'output', label: 'Out', format: 'markdown' },
      },
      {
        id: 'trig-1',
        type: 'trigger',
        position: { x: 0, y: 0 },
        data: { kind: 'trigger', label: 'Start', prompt: 'Hello' },
      },
    ];
    const edges: WhiteboardEdge[] = [
      { id: 'e1', source: 'trig-1', target: 'out-1' },
    ];

    const ordered = buildTopologicalOrder(nodes, edges);
    expect(ordered.map((n) => n.id)).toEqual(['trig-1', 'out-1']);
  });

  it('throws on cyclic graphs', () => {
    const nodes: WhiteboardNode[] = [
      {
        id: 'a',
        type: 'agent',
        position: { x: 0, y: 0 },
        data: { kind: 'agent', label: 'A', role: 'A', systemPrompt: '' },
      },
      {
        id: 'b',
        type: 'agent',
        position: { x: 100, y: 0 },
        data: { kind: 'agent', label: 'B', role: 'B', systemPrompt: '' },
      },
    ];
    const edges: WhiteboardEdge[] = [
      { id: 'e1', source: 'a', target: 'b' },
      { id: 'e2', source: 'b', target: 'a' },
    ];

    expect(() => buildTopologicalOrder(nodes, edges)).toThrow(/cycle/i);
  });
});

describe('evaluateRouterCondition', () => {
  it('matches contains case-insensitively', () => {
    const router: RouterNodeData = {
      kind: 'router',
      label: 'Check',
      operator: 'contains',
      value: 'security',
    };
    expect(evaluateRouterCondition(router, 'Needs SECURITY audit')).toBe('true');
    expect(evaluateRouterCondition(router, 'UI polish only')).toBe('false');
  });

  it('matches regex and min_length', () => {
    expect(
      evaluateRouterCondition(
        { kind: 'router', label: 'R', operator: 'regex', value: '^API:\\s+\\d+' },
        'API: 200 OK'
      )
    ).toBe('true');
    expect(
      evaluateRouterCondition(
        { kind: 'router', label: 'L', operator: 'min_length', value: '5' },
        'hi'
      )
    ).toBe('false');
  });
});

describe('executeWorkflow', () => {
  it('executes router true branch and marks false branch as skipped', async () => {
    const nodes: WhiteboardNode[] = [
      {
        id: 't1',
        type: 'trigger',
        position: { x: 0, y: 0 },
        data: { kind: 'trigger', label: 'Trigger', prompt: 'Audit API auth' },
      },
      {
        id: 'r1',
        type: 'router',
        position: { x: 100, y: 0 },
        data: {
          kind: 'router',
          label: 'Has API?',
          operator: 'contains',
          value: 'API',
        },
      },
      {
        id: 'true-out',
        type: 'output',
        position: { x: 200, y: 0 },
        data: { kind: 'output', label: 'True Out', format: 'markdown' },
      },
      {
        id: 'false-out',
        type: 'output',
        position: { x: 200, y: 100 },
        data: { kind: 'output', label: 'False Out', format: 'markdown' },
      },
    ];
    const edges: WhiteboardEdge[] = [
      { id: 'e1', source: 't1', target: 'r1' },
      { id: 'e2', source: 'r1', sourceHandle: 'true', target: 'true-out' },
      { id: 'e3', source: 'r1', sourceHandle: 'false', target: 'false-out' },
    ];

    const events: ExecutionEvent[] = [];
    const outputs = await executeWorkflow({
      nodes,
      edges,
      settings: DEMO_SETTINGS,
      onEvent: (ev) => events.push(ev),
    });

    expect(outputs['true-out']).toBe('Audit API auth');
    expect(outputs['false-out']).toBeUndefined();
    expect(
      events.some(
        (e) =>
          e.type === 'node-status' &&
          e.nodeId === 'false-out' &&
          e.status === 'skipped'
      )
    ).toBe(true);
  });
});
