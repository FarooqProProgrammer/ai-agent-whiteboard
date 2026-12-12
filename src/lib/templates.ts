import type { BoardDocument } from '@/types/whiteboard';

export interface BoardTemplate {
  id: string;
  name: string;
  description: string;
  board: () => BoardDocument;
}

export const BOARD_TEMPLATES: BoardTemplate[] = [
  {
    id: 'research-crew',
    name: 'Research & Fact-Check Crew',
    description:
      'Parallel Researcher + Skeptic agents feeding a Synthesizer agent and final Markdown Output.',
    board: () => ({
      id: 'board-research-crew',
      name: 'Research & Fact-Check Crew',
      updatedAt: 0,
      nodes: [
        {
          id: 'note-1',
          type: 'note',
          position: { x: 40, y: 20 },
          data: {
            kind: 'note',
            label: 'Architecture Note',
            text: 'Parallel fan-out: Researcher gathers key points while Skeptic stress-tests assumptions. Synthesizer merges both into an executive brief.',
            color: 'amber',
          },
        },
        {
          id: 'trigger-1',
          type: 'trigger',
          position: { x: 40, y: 210 },
          data: {
            kind: 'trigger',
            label: 'Topic Prompt',
            prompt:
              'Evaluate the tradeoffs of local-first AI agent workflows vs cloud-hosted multi-agent orchestrators.',
            status: 'idle',
          },
        },
        {
          id: 'agent-researcher',
          type: 'agent',
          position: { x: 370, y: 90 },
          data: {
            kind: 'agent',
            label: 'Lead Researcher',
            role: 'Researcher',
            systemPrompt:
              'You are a thorough technical researcher. Identify core benefits, architectural patterns, and real-world evidence for the given topic.',
            status: 'idle',
          },
        },
        {
          id: 'agent-skeptic',
          type: 'agent',
          position: { x: 370, y: 330 },
          data: {
            kind: 'agent',
            label: 'Red-Team Skeptic',
            role: 'Critic',
            systemPrompt:
              'You are a critical reviewer. Surface hidden risks, failure modes, latency bottlenecks, and counterarguments.',
            status: 'idle',
          },
        },
        {
          id: 'agent-synth',
          type: 'agent',
          position: { x: 720, y: 210 },
          data: {
            kind: 'agent',
            label: 'Executive Synthesizer',
            role: 'Synthesizer',
            systemPrompt:
              'Synthesize the research findings and critical counterarguments into a balanced, actionable decision brief.',
            status: 'idle',
          },
        },
        {
          id: 'output-1',
          type: 'output',
          position: { x: 1060, y: 210 },
          data: {
            kind: 'output',
            label: 'Final Brief',
            format: 'markdown',
            status: 'idle',
          },
        },
      ],
      edges: [
        {
          id: 'e-t-r',
          source: 'trigger-1',
          target: 'agent-researcher',
        },
        {
          id: 'e-t-s',
          source: 'trigger-1',
          target: 'agent-skeptic',
        },
        {
          id: 'e-r-syn',
          source: 'agent-researcher',
          target: 'agent-synth',
        },
        {
          id: 'e-s-syn',
          source: 'agent-skeptic',
          target: 'agent-synth',
        },
        {
          id: 'e-syn-out',
          source: 'agent-synth',
          target: 'output-1',
        },
      ],
    }),
  },
  {
    id: 'spec-router',
    name: 'Feature Spec & Conditional Router',
    description:
      'PM Agent drafts a spec, Router checks for security/API keywords, and routes to Security Auditor or UX Polish.',
    board: () => ({
      id: 'board-spec-router',
      name: 'Feature Spec & Conditional Router',
      updatedAt: 0,
      nodes: [
        {
          id: 'trigger-1',
          type: 'trigger',
          position: { x: 40, y: 200 },
          data: {
            kind: 'trigger',
            label: 'Feature Idea',
            prompt:
              'Add OAuth2 API key management and webhook signing for external agent triggers.',
            status: 'idle',
          },
        },
        {
          id: 'agent-pm',
          type: 'agent',
          position: { x: 350, y: 200 },
          data: {
            kind: 'agent',
            label: 'Product Manager',
            role: 'PM',
            systemPrompt:
              'Draft a concise product specification with user stories, API surface, and acceptance criteria.',
            status: 'idle',
          },
        },
        {
          id: 'router-1',
          type: 'router',
          position: { x: 670, y: 200 },
          data: {
            kind: 'router',
            label: 'Security Check?',
            operator: 'contains',
            value: 'API',
            status: 'idle',
          },
        },
        {
          id: 'agent-sec',
          type: 'agent',
          position: { x: 990, y: 80 },
          data: {
            kind: 'agent',
            label: 'Security Auditor',
            role: 'Security Engineer',
            systemPrompt:
              'Audit the spec for authentication, token storage, SSRF, and webhook signature verification risks.',
            status: 'idle',
          },
        },
        {
          id: 'agent-ux',
          type: 'agent',
          position: { x: 990, y: 320 },
          data: {
            kind: 'agent',
            label: 'UX Designer',
            role: 'UX Lead',
            systemPrompt:
              'Review the spec for onboarding clarity, empty states, and user ergonomics.',
            status: 'idle',
          },
        },
        {
          id: 'output-1',
          type: 'output',
          position: { x: 1320, y: 200 },
          data: {
            kind: 'output',
            label: 'Reviewed Spec',
            format: 'markdown',
            status: 'idle',
          },
        },
      ],
      edges: [
        { id: 'e-t-pm', source: 'trigger-1', target: 'agent-pm' },
        { id: 'e-pm-rot', source: 'agent-pm', target: 'router-1' },
        {
          id: 'e-rot-sec',
          source: 'router-1',
          sourceHandle: 'true',
          target: 'agent-sec',
          label: 'true',
        },
        {
          id: 'e-rot-ux',
          source: 'router-1',
          sourceHandle: 'false',
          target: 'agent-ux',
          label: 'false',
        },
        { id: 'e-sec-out', source: 'agent-sec', target: 'output-1' },
        { id: 'e-ux-out', source: 'agent-ux', target: 'output-1' },
      ],
    }),
  },
  {
    id: 'blank-starter',
    name: 'Minimal Starter Canvas',
    description: 'Clean Trigger → AI Agent → Output starter board.',
    board: () => ({
      id: 'board-blank-starter',
      name: 'Untitled Whiteboard',
      updatedAt: 0,
      nodes: [
        {
          id: 'trigger-1',
          type: 'trigger',
          position: { x: 80, y: 180 },
          data: {
            kind: 'trigger',
            label: 'Input Prompt',
            prompt: 'Summarize the key principles of reliable agentic systems.',
            status: 'idle',
          },
        },
        {
          id: 'agent-1',
          type: 'agent',
          position: { x: 420, y: 180 },
          data: {
            kind: 'agent',
            label: 'Assistant Agent',
            role: 'Assistant',
            systemPrompt:
              'Provide a clear, structured, and concise response to the user input.',
            status: 'idle',
          },
        },
        {
          id: 'output-1',
          type: 'output',
          position: { x: 760, y: 180 },
          data: {
            kind: 'output',
            label: 'Output',
            format: 'markdown',
            status: 'idle',
          },
        },
      ],
      edges: [
        { id: 'e-1', source: 'trigger-1', target: 'agent-1' },
        { id: 'e-2', source: 'agent-1', target: 'output-1' },
      ],
    }),
  },
];
