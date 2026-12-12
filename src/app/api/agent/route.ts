import { NextRequest, NextResponse } from 'next/server';
import { streamAgentResponse } from '@/lib/llm/provider';
import type {
  AnnotationColor,
  BoardAction,
  ProviderSettings,
  WhiteboardNode,
} from '@/types/whiteboard';

interface AgentRequestBody {
  message?: string;
  nodes?: WhiteboardNode[];
  selectedNodeIds?: string[];
  settings?: ProviderSettings;
}

function summarizeBoardContext(
  nodes: WhiteboardNode[],
  selectedIds: string[]
): string {
  if (nodes.length === 0) return 'The whiteboard is currently empty.';
  return nodes
    .map((n) => {
      const isSel = selectedIds.includes(n.id) ? ' [SELECTED]' : '';
      const d = n.data;
      const body = d.kind === 'frame' ? d.title : d.text;
      return `- (${d.kind}${isSel}, id=${n.id}, x=${Math.round(n.position.x)}, y=${Math.round(n.position.y)}): ${body}`;
    })
    .join('\n');
}

function runDemoAgent(
  message: string,
  nodes: WhiteboardNode[],
  selectedIds: string[]
): { reply: string; actions: BoardAction[] } {
  const lower = message.toLowerCase();
  const maxX = nodes.reduce((acc, n) => Math.max(acc, n.position.x), 80);
  const startX = nodes.length === 0 ? 100 : maxX + 300;
  const colors: AnnotationColor[] = ['amber', 'sky', 'emerald', 'rose'];

  if (lower.includes('cluster') || lower.includes('group') || lower.includes('frame')) {
    return {
      reply:
        'I created two organized Miro Frames on the canvas to group your ideas by **Core Themes** and **Next Actions**.',
      actions: [
        {
          type: 'add_frame',
          title: 'Core Themes',
          color: 'sky',
          x: startX,
          y: 80,
          width: 340,
          height: 260,
        },
        {
          type: 'add_note',
          label: 'Theme 1',
          text: 'Visual clarity & instant inline editing on the infinite canvas.',
          color: 'sky',
          x: startX + 30,
          y: 145,
        },
        {
          type: 'add_frame',
          title: 'Next Actions',
          color: 'emerald',
          x: startX + 380,
          y: 80,
          width: 340,
          height: 260,
        },
        {
          type: 'add_note',
          label: 'Action 1',
          text: 'Review sticky notes with team and export board snapshot as PNG.',
          color: 'emerald',
          x: startX + 410,
          y: 145,
        },
      ],
    };
  }

  if (lower.includes('diagram') || lower.includes('architecture') || lower.includes('map')) {
    const id1 = `shape-ai-${Date.now()}-1`;
    const id2 = `shape-ai-${Date.now()}-2`;
    const id3 = `shape-ai-${Date.now()}-3`;
    return {
      reply:
        'I sketched a 3-node connected concept diagram on your whiteboard.',
      actions: [
        {
          type: 'add_shape',
          id: id1,
          shape: 'rounded',
          text: 'User Idea',
          color: 'sky',
          x: startX,
          y: 180,
        },
        {
          type: 'add_shape',
          id: id2,
          shape: 'rectangle',
          text: 'AI Agent Canvas',
          color: 'emerald',
          x: startX + 240,
          y: 180,
        },
        {
          type: 'add_shape',
          id: id3,
          shape: 'diamond',
          text: 'Visual Insight',
          color: 'amber',
          x: startX + 480,
          y: 180,
        },
        { type: 'add_edge', source: id1, target: id2, label: 'explores' },
        { type: 'add_edge', source: id2, target: id3, label: 'produces' },
      ],
    };
  }

  if (lower.includes('summar') || lower.includes('critique') || lower.includes('review')) {
    const targetNodes =
      selectedIds.length > 0
        ? nodes.filter((n) => selectedIds.includes(n.id))
        : nodes;
    const count = targetNodes.length;
    return {
      reply: `I analyzed ${count} item${count === 1 ? '' : 's'} on the board and added a **Synthesis Sticky Note** with key takeaways.`,
      actions: [
        {
          type: 'add_note',
          label: 'AI Summary',
          text: `Synthesized ${count} board item(s): Focus on clear grouping with Frames, fast inline ideation, and visual connectors for shared alignment.`,
          color: 'rose',
          x: startX,
          y: 140,
        },
      ],
    };
  }

  // Default: brainstorm 4 sticky notes around the user's topic
  const topic = message.slice(0, 60);
  const ideas = [
    `Opportunity: Explore "${topic}" from a first-principles user perspective.`,
    'Quick Win: Prototype the core visual interaction with minimal friction.',
    'Risk Check: Validate edge cases, mobile/zoom ergonomics, and clarity.',
    'Next Step: Group top 2 sticky notes into a Frame and assign owners.',
  ];

  return {
    reply: `I added **4 brainstormed sticky notes** for "${topic}" directly onto your whiteboard.`,
    actions: ideas.map((text, idx) => ({
      type: 'add_note',
      label: `Idea ${idx + 1}`,
      text,
      color: colors[idx % colors.length],
      x: startX + (idx % 2) * 260,
      y: 100 + Math.floor(idx / 2) * 180,
    })),
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as AgentRequestBody;
    const message = body.message?.trim();
    if (!message) {
      return NextResponse.json(
        { error: 'Message is required.' },
        { status: 400 }
      );
    }

    const nodes = body.nodes ?? [];
    const selectedIds = body.selectedNodeIds ?? [];
    const settings = body.settings;

    if (!settings || settings.provider === 'demo') {
      return NextResponse.json(runDemoAgent(message, nodes, selectedIds));
    }

    const boardContext = summarizeBoardContext(nodes, selectedIds);
    const maxX = nodes.reduce((acc, n) => Math.max(acc, n.position.x), 80);
    const suggestedX = nodes.length === 0 ? 100 : Math.round(maxX + 300);

    const systemPrompt = [
      'You are an AI Agent collaborating on an infinite Miro-style whiteboard.',
      'Return ONLY valid JSON (no markdown fences) with schema:',
      '{ "reply": string, "actions": Array<BoardAction> }.',
      'Supported BoardAction types:',
      '- {"type":"add_note","label"?:string,"text":string,"color"?:"amber"|"sky"|"emerald"|"rose"|"slate","x":number,"y":number}',
      '- {"type":"add_frame","title":string,"color"?:"amber"|"sky"|"emerald"|"rose"|"slate","x":number,"y":number,"width":number,"height":number}',
      '- {"type":"add_shape","id"?:string,"shape"?:"rectangle"|"rounded"|"diamond"|"circle","text":string,"color"?:"amber"|"sky"|"emerald"|"rose"|"slate","x":number,"y":number}',
      '- {"type":"add_text","text":string,"fontSize"?:"sm"|"md"|"lg","x":number,"y":number}',
      '- {"type":"add_edge","source":string,"target":string,"label"?:string}',
      `Place new items starting around x=${suggestedX}, y=100 so they do not overlap existing items.`,
    ].join('\n');

    const raw = await streamAgentResponse({
      settings,
      role: 'Whiteboard Copilot',
      label: 'AI Agent',
      systemPrompt,
      userPrompt: `Current whiteboard items:\n${boardContext}\n\nUser request: ${message}`,
    });

    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json({
        reply: raw,
        actions: [],
      });
    }

    const parsed = JSON.parse(jsonMatch[0]) as {
      reply?: string;
      actions?: BoardAction[];
    };

    return NextResponse.json({
      reply: parsed.reply || 'Updated the whiteboard.',
      actions: Array.isArray(parsed.actions) ? parsed.actions : [],
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
