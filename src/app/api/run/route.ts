import { NextRequest } from 'next/server';
import { executeWorkflow } from '@/lib/engine/executor';
import type {
  ExecutionEvent,
  ProviderSettings,
  WhiteboardEdge,
  WhiteboardNode,
} from '@/types/whiteboard';

export interface RunRequestBody {
  nodes: WhiteboardNode[];
  edges: WhiteboardEdge[];
  settings: ProviderSettings;
}

export async function POST(req: NextRequest) {
  let body: RunRequestBody;
  try {
    body = (await req.json()) as RunRequestBody;
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON request body.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const encoder = new TextEncoder();
  const abortController = new AbortController();

  req.signal.addEventListener('abort', () => {
    abortController.abort();
  });

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: ExecutionEvent) => {
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(event)}\n\n`)
          );
        } catch {
          // Stream closed
        }
      };

      try {
        await executeWorkflow({
          nodes: body.nodes ?? [],
          edges: body.edges ?? [],
          settings: body.settings,
          signal: abortController.signal,
          onEvent: send,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        send({ type: 'run-error', error: message });
      } finally {
        try {
          controller.close();
        } catch {
          // Already closed
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
