# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Package manager is pnpm (`pnpm@10.28.0`).

- `pnpm dev` — Next.js dev server (http://localhost:3000)
- `pnpm build` / `pnpm start` — production build / serve
- `pnpm lint` — ESLint (flat config, `eslint.config.mjs`)
- Tests use Vitest (`vitest.config.ts`, node env, globals, `@` → `src`) but there is no `test` script. Run with `pnpm vitest run` or a single file: `pnpm vitest run src/lib/history.test.ts`.

`AGENTS.md` warns that this Next.js (16.x) / React 19 setup has breaking changes versus common knowledge — consult `node_modules/next/dist/docs/` before writing Next-specific code.

## Architecture

A Miro-style infinite whiteboard (React Flow / `@xyflow/react`) with an AI agent side panel that manipulates the board. Fully client-side state; the only server code is one API route that proxies LLM calls.

- **Board model** (`src/types/whiteboard.ts`): nodes are a discriminated union on `data.kind` (`note | frame | shape | text`); a `BoardDocument` holds `nodes`, `edges`, and freehand `strokes`. `BoardAction` is the typed command vocabulary the agent emits (`add_note`, `add_frame`, `add_shape`, `add_text`, `add_edge`). Adding a new node kind or action means touching the types, `components/nodes/WhiteboardNodes.tsx`, the agent route's prompt/demo logic, and the action applier in `page.tsx`.
- **`src/app/page.tsx`** is the orchestrator: owns all boards, the active board, undo/redo `history` (pure helpers in `src/lib/history.ts`), settings, and calls `/api/agent`, then applies the returned `actions` to the active board. `WhiteboardCanvas.tsx` renders React Flow plus `FreehandLayer.tsx` (pen); `LeftPalette`, `TopToolbar`, `RightAgentPanel`, `SettingsModal` are the surrounding UI.
- **Agent flow**: `RightAgentPanel` → `page.tsx` `fetch('/api/agent')` with `{message, nodes, selectedNodeIds, settings}` → `src/app/api/agent/route.ts` summarizes the board as text context, then either runs `runDemoAgent` (keyword-driven canned actions when provider is `demo`, no key needed) or calls `streamAgentResponse` and parses a JSON `{reply, actions}` result.
- **LLM providers** (`src/lib/llm/provider.ts`): single abstraction over `demo | openai-compatible | openai | gemini | anthropic`. API key/base URL come from user settings, falling back to env vars (`OPENAI_API_KEY`, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_COMPATIBLE_BASE_URL`, `OPENAI_COMPATIBLE_API_KEY`).
- **Persistence** (`src/lib/storage.ts`): boards, active board id, provider settings and theme live in `localStorage` (versioned `ai-whiteboard-*-v1` keys); starter boards come from `src/lib/templates.ts`. There is no database.
- **UI kit**: shadcn-style components in `src/components/ui/` built on `@base-ui/react` (config in `components.json`), Tailwind v4, `html-to-image` for PNG export.
