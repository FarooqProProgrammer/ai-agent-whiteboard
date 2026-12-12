import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from './route';
import type { BoardAction, WhiteboardNode } from '@/types/whiteboard';

const frame: WhiteboardNode = {
  id: 'f1',
  type: 'frame',
  position: { x: 0, y: 0 },
  style: { width: 480, height: 320 },
  selected: true,
  data: { kind: 'frame', label: 'Plan', title: 'Plan' },
};
const note = (id: string, x: number, y: number, text: string): WhiteboardNode => ({
  id,
  type: 'note',
  position: { x, y },
  style: { width: 200, height: 200 },
  data: { kind: 'note', label: id, text },
});

async function ask(message: string, nodes: WhiteboardNode[], selected: string[]) {
  const req = new NextRequest('http://localhost/api/agent', {
    method: 'POST',
    body: JSON.stringify({ message, nodes, selectedNodeIds: selected, settings: { provider: 'demo' } }),
  });
  const res = await POST(req);
  return (await res.json()) as { reply: string; actions: BoardAction[] };
}

describe('demo agent: frame edits', () => {
  const nodes = [frame, note('a', 40, 60, 'Launch beta'), note('b', 260, 60, 'Write docs')];

  it('renames the selected frame from its contents', async () => {
    const { actions } = await ask('Rename the selected frame to fit its contents', nodes, ['f1']);
    expect(actions).toEqual([{ type: 'update_node', id: 'f1', title: 'Launch beta Write' }]);
  });

  it('fills the frame inside its bounds and grows it', async () => {
    const { actions } = await ask('Fill the selected frame with 3 new ideas', nodes, ['f1']);
    const adds = actions.filter((a) => a.type === 'add_note');
    expect(adds).toHaveLength(3);
    for (const a of adds) {
      if (a.type !== 'add_note') continue;
      expect(a.x).toBeGreaterThanOrEqual(0);
      expect(a.x!).toBeLessThan(480);
    }
    expect(actions.at(-1)).toMatchObject({ type: 'update_node', id: 'f1' });
  });

  it('tidies only the items inside the frame', async () => {
    const outside = note('far', 2000, 2000, 'elsewhere');
    const { actions } = await ask('Tidy up the items inside the selected frame', [...nodes, outside], ['f1']);
    const moved = actions.filter((a) => a.type === 'update_node').map((a) => (a as { id: string }).id);
    expect(moved).toContain('a');
    expect(moved).toContain('b');
    expect(moved).not.toContain('far');
  });

  it('says so when tidying an empty frame', async () => {
    const { reply, actions } = await ask('Tidy up the items inside the selected frame', [frame], ['f1']);
    expect(actions).toEqual([]);
    expect(reply).toMatch(/empty/i);
  });
});
