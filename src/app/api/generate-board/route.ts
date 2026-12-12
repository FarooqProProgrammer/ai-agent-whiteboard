import { NextRequest, NextResponse } from 'next/server';
import { streamAgentResponse } from '@/lib/llm/provider';
import type {
  BoardDocument,
  ProviderSettings,
  WhiteboardEdge,
  WhiteboardNode,
} from '@/types/whiteboard';

function buildDemoBoardFromPrompt(prompt: string): BoardDocument {
  const lower = prompt.toLowerCase();
  const isCode = lower.includes('code') || lower.includes('review') || lower.includes('security');
  const isBlog = lower.includes('blog') || lower.includes('seo') || lower.includes('content') || lower.includes('write');

  const agent1 = isCode
    ? { label: 'Code Reviewer', role: 'Senior Engineer', sys: 'Review code structure, edge cases, and maintainability.' }
    : isBlog
      ? { label: 'Content Strategist', role: 'SEO Writer', sys: 'Draft an engaging, SEO-structured article outline and body.' }
      : { label: 'Domain Analyst', role: 'Analyst', sys: 'Break down the user request into structured insights and options.' };

  const agent2 = isCode
    ? { label: 'Security Auditor', role: 'Security Engineer', sys: 'Inspect for vulnerabilities, auth gaps, and input validation issues.' }
    : isBlog
      ? { label: 'Editorial Critic', role: 'Editor', sys: 'Polish tone, clarity, and factual accuracy.' }
      : { label: 'Strategy Critic', role: 'Reviewer', sys: 'Challenge assumptions and highlight practical tradeoffs.' };

  const nodes: WhiteboardNode[] = [
    {
      id: 'trigger-1',
      type: 'trigger',
      position: { x: 60, y: 180 },
      data: {
        kind: 'trigger',
        label: 'User Prompt',
        prompt,
        status: 'idle',
      },
    },
    {
      id: 'agent-1',
      type: 'agent',
      position: { x: 380, y: 80 },
      data: {
        kind: 'agent',
        label: agent1.label,
        role: agent1.role,
        systemPrompt: agent1.sys,
        status: 'idle',
      },
    },
    {
      id: 'agent-2',
      type: 'agent',
      position: { x: 380, y: 290 },
      data: {
        kind: 'agent',
        label: agent2.label,
        role: agent2.role,
        systemPrompt: agent2.sys,
        status: 'idle',
      },
    },
    {
      id: 'agent-synth',
      type: 'agent',
      position: { x: 720, y: 180 },
      data: {
        kind: 'agent',
        label: 'Lead Synthesizer',
        role: 'Synthesizer',
        systemPrompt: 'Combine all upstream outputs into a clear, actionable final deliverable.',
        status: 'idle',
      },
    },
    {
      id: 'output-1',
      type: 'output',
      position: { x: 1060, y: 180 },
      data: {
        kind: 'output',
        label: 'Final Output',
        format: 'markdown',
        status: 'idle',
      },
    },
  ];

  const edges: WhiteboardEdge[] = [
    { id: 'e-1', source: 'trigger-1', target: 'agent-1' },
    { id: 'e-2', source: 'trigger-1', target: 'agent-2' },
    { id: 'e-3', source: 'agent-1', target: 'agent-synth' },
    { id: 'e-4', source: 'agent-2', target: 'agent-synth' },
    { id: 'e-5', source: 'agent-synth', target: 'output-1' },
  ];

  return {
    id: `board-${Date.now()}`,
    name: prompt.slice(0, 36).trim() || 'AI Generated Board',
    updatedAt: Date.now(),
    nodes,
    edges,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      prompt?: string;
      settings?: ProviderSettings;
    };

    const prompt = body.prompt?.trim();
    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required.' }, { status: 400 });
    }

    const settings = body.settings;
    if (!settings || settings.provider === 'demo') {
      return NextResponse.json({ board: buildDemoBoardFromPrompt(prompt) });
    }

    const systemPrompt = [
      'You are an AI workflow architect. Return ONLY valid JSON (no markdown fences) for a multi-agent DAG whiteboard.',
      'Schema: { "name": string, "nodes": Array<{ "id": string, "type": "trigger"|"agent"|"tool"|"router"|"output", "position": {"x": number, "y": number}, "data": object }>, "edges": Array<{ "id": string, "source": string, "target": string, "sourceHandle"?: "true"|"false" }> }.',
      'Always include at least one trigger node (data: { kind:"trigger", label, prompt }) and one output node (data: { kind:"output", label, format:"markdown" }).',
      'For agent nodes use data: { kind:"agent", label, role, systemPrompt }. Layout left-to-right starting at x=60, step x+=320.',
    ].join(' ');

    const raw = await streamAgentResponse({
      settings,
      role: 'Architect',
      label: 'Board Generator',
      systemPrompt,
      userPrompt: `Design a multi-agent workflow board for: ${prompt}`,
    });

    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json({ board: buildDemoBoardFromPrompt(prompt) });
    }

    const parsed = JSON.parse(jsonMatch[0]) as Partial<BoardDocument>;
    if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
      return NextResponse.json({ board: buildDemoBoardFromPrompt(prompt) });
    }

    const board: BoardDocument = {
      id: `board-${Date.now()}`,
      name: parsed.name || prompt.slice(0, 36),
      updatedAt: Date.now(),
      nodes: parsed.nodes,
      edges: parsed.edges,
    };

    return NextResponse.json({ board });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
