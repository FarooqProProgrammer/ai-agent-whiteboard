import type { BoardDocument } from '@/types/whiteboard';

export interface BoardTemplate {
  id: string;
  name: string;
  description: string;
  board: () => BoardDocument;
}

export const BOARD_TEMPLATES: BoardTemplate[] = [
  {
    id: 'brainstorm-board',
    name: 'Product Brainstorm & Ideas',
    description:
      'Miro-style brainstorming canvas with Frames, Sticky Notes, and connected concepts.',
    board: () => ({
      id: 'board-brainstorm',
      name: 'Product Brainstorm',
      updatedAt: 0,
      nodes: [
        {
          id: 'title-1',
          type: 'text',
          position: { x: 40, y: 20 },
          data: {
            kind: 'text',
            label: 'Board Title',
            text: 'AI Agentic Whiteboard — Idea Space',
            fontSize: 'lg',
          },
        },
        {
          id: 'frame-1',
          type: 'frame',
          position: { x: 40, y: 80 },
          zIndex: -1,
          style: { width: 560, height: 320 },
          data: {
            kind: 'frame',
            label: 'User Goals',
            title: 'User Goals & Ideas',
            color: 'sky',
          },
        },
        {
          id: 'note-1',
          type: 'note',
          position: { x: 70, y: 145 },
          data: {
            kind: 'note',
            label: 'Sticky Note',
            text: 'Double-click any sticky note to edit directly on the canvas.',
            color: 'amber',
          },
        },
        {
          id: 'note-2',
          type: 'note',
          position: { x: 330, y: 145 },
          data: {
            kind: 'note',
            label: 'Sticky Note',
            text: 'Ask the AI Agent to brainstorm, cluster notes into frames, or draw diagrams!',
            color: 'emerald',
          },
        },
        {
          id: 'shape-1',
          type: 'shape',
          position: { x: 680, y: 150 },
          data: {
            kind: 'shape',
            label: 'Core Concept',
            shape: 'rounded',
            text: 'AI Agent Copilot',
            color: 'sky',
          },
        },
        {
          id: 'shape-2',
          type: 'shape',
          position: { x: 930, y: 150 },
          data: {
            kind: 'shape',
            label: 'Canvas Output',
            shape: 'rectangle',
            text: 'Visual Clarity',
            color: 'amber',
          },
        },
      ],
      edges: [
        { id: 'e-s1-s2', source: 'shape-1', target: 'shape-2', label: 'creates' },
      ],
      strokes: [],
    }),
  },
  {
    id: 'architecture-sketch',
    name: 'System Architecture Sketch',
    description: 'Connected shapes and sticky notes for mapping system designs.',
    board: () => ({
      id: 'board-arch',
      name: 'Architecture Sketch',
      updatedAt: 0,
      nodes: [
        {
          id: 'shape-client',
          type: 'shape',
          position: { x: 80, y: 160 },
          data: {
            kind: 'shape',
            label: 'Client',
            shape: 'rounded',
            text: 'Web Whiteboard',
            color: 'sky',
          },
        },
        {
          id: 'shape-api',
          type: 'shape',
          position: { x: 360, y: 160 },
          data: {
            kind: 'shape',
            label: 'API',
            shape: 'rectangle',
            text: 'AI Agent API',
            color: 'emerald',
          },
        },
        {
          id: 'shape-llm',
          type: 'shape',
          position: { x: 640, y: 160 },
          data: {
            kind: 'shape',
            label: 'LLM',
            shape: 'diamond',
            text: 'OpenAI-Compat',
            color: 'amber',
          },
        },
        {
          id: 'note-arch',
          type: 'note',
          position: { x: 340, y: 310 },
          data: {
            kind: 'note',
            label: 'Note',
            text: 'Supports Ollama, LM Studio, OpenRouter, OpenAI, Gemini, and Anthropic.',
            color: 'amber',
          },
        },
      ],
      edges: [
        { id: 'e-c-a', source: 'shape-client', target: 'shape-api' },
        { id: 'e-a-l', source: 'shape-api', target: 'shape-llm' },
      ],
      strokes: [],
    }),
  },
  {
    id: 'blank-canvas',
    name: 'Blank Miro Canvas',
    description: 'Clean infinite whiteboard ready for your ideas.',
    board: () => ({
      id: `board-blank`,
      name: 'Untitled Whiteboard',
      updatedAt: 0,
      nodes: [
        {
          id: 'note-welcome',
          type: 'note',
          position: { x: 120, y: 140 },
          data: {
            kind: 'note',
            label: 'Idea',
            text: 'Start sketching or ask the AI Agent below to brainstorm!',
            color: 'amber',
          },
        },
      ],
      edges: [],
      strokes: [],
    }),
  },
];
