import type { Edge, Node } from '@xyflow/react';

export type NodeKind = 'note' | 'frame' | 'shape' | 'text';

export type AnnotationColor = 'amber' | 'sky' | 'emerald' | 'rose' | 'slate';
export type ShapeVariant = 'rectangle' | 'rounded' | 'diamond' | 'circle';

export type LLMProvider =
  | 'demo'
  | 'openai-compatible'
  | 'openai'
  | 'gemini'
  | 'anthropic';

export interface ProviderSettings {
  provider: LLMProvider;
  baseUrl: string;
  apiKey: string;
  model: string;
  temperature: number;
}

export interface BaseNodeData extends Record<string, unknown> {
  kind: NodeKind;
  label: string;
}

export interface NoteNodeData extends BaseNodeData {
  kind: 'note';
  text: string;
  color?: AnnotationColor;
}

export interface FrameNodeData extends BaseNodeData {
  kind: 'frame';
  title: string;
  color?: AnnotationColor;
}

export interface ShapeNodeData extends BaseNodeData {
  kind: 'shape';
  shape: ShapeVariant;
  text: string;
  color?: AnnotationColor;
}

export interface TextNodeData extends BaseNodeData {
  kind: 'text';
  text: string;
  fontSize?: 'sm' | 'md' | 'lg';
}

export type WhiteboardNodeData =
  | NoteNodeData
  | FrameNodeData
  | ShapeNodeData
  | TextNodeData;

export type WhiteboardNode = Node<WhiteboardNodeData>;
export type WhiteboardEdge = Edge<{ label?: string }>;

export interface FreehandStroke {
  id: string;
  points: Array<{ x: number; y: number }>;
  color: string;
  width: number;
}

export interface BoardDocument {
  id: string;
  name: string;
  updatedAt: number;
  nodes: WhiteboardNode[];
  edges: WhiteboardEdge[];
  strokes?: FreehandStroke[];
}

export interface AIChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  actionsCount?: number;
}

export type BoardAction =
  | {
      type: 'add_note';
      label?: string;
      text: string;
      color?: AnnotationColor;
      x?: number;
      y?: number;
    }
  | {
      type: 'add_frame';
      title: string;
      color?: AnnotationColor;
      x: number;
      y: number;
      width?: number;
      height?: number;
    }
  | {
      type: 'add_shape';
      id?: string;
      shape?: ShapeVariant;
      text: string;
      color?: AnnotationColor;
      x: number;
      y: number;
    }
  | {
      type: 'add_text';
      text: string;
      fontSize?: 'sm' | 'md' | 'lg';
      x: number;
      y: number;
    }
  | {
      type: 'update_node';
      id: string;
      title?: string;
      text?: string;
      color?: AnnotationColor;
      shape?: ShapeVariant;
      x?: number;
      y?: number;
      width?: number;
      height?: number;
    }
  | {
      type: 'group_into_frame';
      title: string;
      nodeIds: string[];
      color?: AnnotationColor;
    }
  | {
      type: 'add_edge';
      source: string;
      target: string;
      label?: string;
    };

export type Tool =
  | 'select'
  | 'pan'
  | 'note'
  | 'text'
  | 'shape'
  | 'frame'
  | 'connector'
  | 'pen';
