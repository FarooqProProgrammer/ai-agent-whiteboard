import { NextRequest, NextResponse } from 'next/server';
import { streamAgentResponse } from '@/lib/llm/provider';
import { getBoundingBox, getNodeSize } from '@/lib/nodeDefaults';
import { membersOfFrame } from '@/lib/frames';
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
      const { width, height } = getNodeSize(n);
      const inside =
        d.kind === 'frame'
          ? `, contains=[${membersOfFrame(n, nodes).join(',')}]`
          : '';
      return `- (${d.kind}${isSel}, id=${n.id}, x=${Math.round(n.position.x)}, y=${Math.round(n.position.y)}, w=${Math.round(width)}, h=${Math.round(height)}${inside}): ${body}`;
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
  const selected = nodes.filter((n) => selectedIds.includes(n.id));
  const selBox = getBoundingBox(selected);

  // --- Frame-scoped edits: exactly one frame selected ---
  const selFrame = selected.length === 1 && selected[0].data.kind === 'frame' ? selected[0] : null;
  if (selFrame) {
    const fsize = getNodeSize(selFrame);
    const memberNodes = membersOfFrame(selFrame, nodes)
      .map((id) => nodes.find((n) => n.id === id))
      .filter((n): n is WhiteboardNode => Boolean(n));
    const cols = Math.max(1, Math.floor((fsize.width - 30) / 230));
    const slot = (i: number) => ({
      x: selFrame.position.x + 30 + (i % cols) * 230,
      y: selFrame.position.y + 50 + Math.floor(i / cols) * 230,
    });
    const neededHeight = (count: number) => Math.ceil(count / cols) * 230 + 80;
    const frameTitle = selFrame.data.kind === 'frame' ? selFrame.data.title : 'Frame';

    if (lower.includes('rename') || lower.includes('title')) {
      const words = memberNodes
        .map((n) => (n.data.kind === 'frame' ? '' : n.data.text || ''))
        .join(' ')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 3)
        .join(' ');
      return {
        reply: `I renamed the frame to "${words || 'Untitled ideas'}" based on what is inside it.`,
        actions: [{ type: 'update_node', id: selFrame.id, title: words || 'Untitled ideas' }],
      };
    }
    if (lower.includes('fill') || lower.includes('add ')) {
      const base = memberNodes.length;
      const topics = [
        `Idea for "${frameTitle}": start with the smallest useful version.`,
        `Question: who benefits most from "${frameTitle}"?`,
        `Next step: pick one owner and a date for "${frameTitle}".`,
      ];
      return {
        reply: 'I added 3 new notes inside the frame and grew it to fit.',
        actions: [
          ...topics.map((text, i) => ({
            type: 'add_note' as const,
            label: `Idea ${i + 1}`,
            text,
            color: colors[(i + 1) % colors.length],
            ...slot(base + i),
          })),
          {
            type: 'update_node',
            id: selFrame.id,
            height: Math.max(fsize.height, neededHeight(base + topics.length)),
          },
        ],
      };
    }
    if (lower.includes('tidy') || lower.includes('arrange') || lower.includes('organize')) {
      if (memberNodes.length === 0) {
        return { reply: 'This frame is empty, so there is nothing to tidy yet.', actions: [] };
      }
      return {
        reply: `I arranged ${memberNodes.length} item${memberNodes.length === 1 ? '' : 's'} in a neat grid inside the frame.`,
        actions: [
          ...memberNodes.map((n, i) => ({ type: 'update_node' as const, id: n.id, ...slot(i) })),
          {
            type: 'update_node',
            id: selFrame.id,
            height: Math.max(fsize.height, neededHeight(memberNodes.length)),
          },
        ],
      };
    }
    if (lower.includes('recolor') || lower.includes('color')) {
      const order: AnnotationColor[] = ['sky', 'emerald', 'rose', 'amber', 'slate'];
      const current = selFrame.data.kind === 'frame' ? selFrame.data.color : undefined;
      const next = order[(order.indexOf(current ?? 'slate') + 1) % order.length];
      return {
        reply: `I changed the frame color to ${next}.`,
        actions: [{ type: 'update_node', id: selFrame.id, color: next }],
      };
    }
  }

  // --- Selection-aware actions (used by the on-canvas AI bar) ---
  if (selected.length > 0 && selBox) {
    const snippet = (n: WhiteboardNode) => {
      const d = n.data;
      const t = d.kind === 'frame' ? d.title : d.text;
      return (t || '').trim().slice(0, 50);
    };
    if (lower.includes('cluster') || lower.includes('group')) {
      return {
        reply: `I grouped the ${selected.length} selected item${selected.length === 1 ? '' : 's'} into a new frame.`,
        actions: [
          {
            type: 'group_into_frame',
            title: 'Grouped ideas',
            nodeIds: selected.map((n) => n.id),
            color: 'sky',
          },
        ],
      };
    }
    if (lower.includes('expand')) {
      const base = selected.map(snippet).filter(Boolean)[0] || 'this idea';
      const ideas = [
        `What if: push "${base}" further for a bolder version.`,
        `Dependency: what must be true for "${base}" to work?`,
        `Test: a one-day experiment to validate "${base}".`,
      ];
      return {
        reply: `I added 3 related ideas to the right of your selection.`,
        actions: ideas.map((text, idx) => ({
          type: 'add_note' as const,
          label: `Expand ${idx + 1}`,
          text,
          color: colors[(idx + 1) % colors.length],
          x: selBox.maxX + 60,
          y: selBox.minY + idx * 220,
        })),
      };
    }
    if (lower.includes('summar')) {
      const parts = selected.map(snippet).filter(Boolean);
      return {
        reply: `I summarized ${selected.length} selected item${selected.length === 1 ? '' : 's'} into one sticky note.`,
        actions: [
          {
            type: 'add_note',
            label: 'AI Summary',
            text: parts.length ? `Summary: ${parts.join(' · ')}` : 'Summary of the selection.',
            color: 'rose',
            x: selBox.maxX + 60,
            y: selBox.minY,
          },
        ],
      };
    }
  }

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
      '- {"type":"update_node","id":string,"title"?:string (frames),"text"?:string,"color"?:"amber"|"sky"|"emerald"|"rose"|"slate","shape"?:string,"x"?:number,"y"?:number,"width"?:number,"height"?:number} (edits ANY existing item by id: rename/recolor/resize/move a frame, rewrite or move a note)',
      'Each frame lists contains=[ids] of the items inside it. To edit a frame use update_node with its id. New items meant for a frame must be placed INSIDE its rectangle (x..x+w, y..y+h); if they do not fit, also update_node the frame\'s width/height.',
      '- {"type":"group_into_frame","title":string,"nodeIds":string[],"color"?:"amber"|"sky"|"emerald"|"rose"|"slate"} (wraps existing items by id in a new frame)',
      'Items marked [SELECTED] are the current selection. When the user says "selected", "these" or "this", act on those items and use their ids; place any new items next to them rather than at the far right.',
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
