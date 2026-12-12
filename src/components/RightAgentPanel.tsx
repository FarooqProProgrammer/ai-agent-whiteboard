'use client';

import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2, Send, Sparkles, Trash2 } from 'lucide-react';
import type {
  AIChatMessage,
  AnnotationColor,
  FrameNodeData,
  NoteNodeData,
  ShapeNodeData,
  ShapeVariant,
  TextNodeData,
  WhiteboardNode,
  WhiteboardNodeData,
} from '@/types/whiteboard';

interface RightAgentPanelProps {
  selectedNode: WhiteboardNode | null;
  onUpdateNodeData: (nodeId: string, patch: Partial<WhiteboardNodeData>) => void;
  onDeleteNode: (nodeId: string) => void;
  messages: AIChatMessage[];
  isThinking: boolean;
  onAskAgent: (message: string) => Promise<void>;
  activeTab: 'agent' | 'properties';
  onTabChange: (tab: 'agent' | 'properties') => void;
}

const QUICK_PROMPTS = [
  'Brainstorm 4 product ideas',
  'Cluster into Frames',
  'Sketch a concept diagram',
  'Summarize the board',
];

export function RightAgentPanel({
  selectedNode,
  onUpdateNodeData,
  onDeleteNode,
  messages,
  isThinking,
  onAskAgent,
  activeTab,
  onTabChange,
}: RightAgentPanelProps) {
  const [input, setInput] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isThinking) return;
    setInput('');
    await onAskAgent(trimmed);
  };

  return (
    <aside className="flex w-80 shrink-0 flex-col border-l border-border bg-card/85">
      <Tabs
        value={activeTab}
        onValueChange={(v) => onTabChange(v as 'agent' | 'properties')}
        className="flex h-full flex-col"
      >
        <div className="border-b border-border px-3 pt-2.5 pb-2">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="agent" className="text-xs gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              AI Agent
            </TabsTrigger>
            <TabsTrigger value="properties" className="text-xs">
              Properties
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="agent" className="flex flex-1 flex-col overflow-hidden m-0">
          <div className="flex flex-wrap gap-1.5 border-b border-border/70 p-2.5">
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp}
                type="button"
                disabled={isThinking}
                onClick={() => onAskAgent(qp)}
                className="rounded-full border border-border bg-background/80 px-2.5 py-1 text-[11px] text-foreground/85 transition-colors hover:border-primary/50 hover:bg-accent"
              >
                {qp}
              </button>
            ))}
          </div>

          <ScrollArea className="flex-1 p-3">
            {messages.length === 0 ? (
              <div className="flex h-48 flex-col items-center justify-center text-center text-xs text-muted-foreground px-4 gap-2">
                <Sparkles className="h-5 w-5 text-primary/70" />
                <p>
                  Ask the AI Agent to brainstorm sticky notes, group ideas into
                  Frames, sketch diagrams, or summarize your board.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={
                      m.role === 'user'
                        ? 'ml-6 rounded-xl bg-primary px-3 py-2 text-xs text-primary-foreground'
                        : 'mr-4 rounded-xl border border-border bg-background/80 px-3 py-2 text-xs text-foreground'
                    }
                  >
                    <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                    {m.actionsCount !== undefined && m.actionsCount > 0 && (
                      <Badge variant="secondary" className="mt-1.5 text-[10px]">
                        +{m.actionsCount} canvas update{m.actionsCount === 1 ? '' : 's'}
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-1.5 border-t border-border p-2.5"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask AI Agent to act on board..."
              className="h-8 text-xs"
              disabled={isThinking}
            />
            <Button
              type="submit"
              size="icon"
              className="h-8 w-8 shrink-0"
              disabled={isThinking || !input.trim()}
            >
              {isThinking ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
            </Button>
          </form>
        </TabsContent>

        <TabsContent value="properties" className="flex-1 overflow-hidden m-0">
          <ScrollArea className="h-full p-3">
            {!selectedNode ? (
              <div className="flex h-48 items-center justify-center text-center text-xs text-muted-foreground px-4">
                Select any sticky note, frame, shape, or text on the board to edit its properties.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="uppercase text-[10px]">
                    {selectedNode.data.kind}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1 text-xs text-muted-foreground hover:text-destructive"
                    onClick={() => onDeleteNode(selectedNode.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Label</Label>
                  <Input
                    value={selectedNode.data.label}
                    onChange={(e) =>
                      onUpdateNodeData(selectedNode.id, { label: e.target.value })
                    }
                    className="h-8 text-xs"
                  />
                </div>

                {selectedNode.data.kind === 'note' && (
                  <>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Note Content</Label>
                      <Textarea
                        rows={5}
                        value={(selectedNode.data as NoteNodeData).text}
                        onChange={(e) =>
                          onUpdateNodeData(selectedNode.id, { text: e.target.value })
                        }
                        className="text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Color</Label>
                      <Select
                        value={(selectedNode.data as NoteNodeData).color || 'amber'}
                        onValueChange={(v) =>
                          onUpdateNodeData(selectedNode.id, {
                            color: v as AnnotationColor,
                          })
                        }
                      >
                        <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="amber">Yellow</SelectItem>
                          <SelectItem value="sky">Blue</SelectItem>
                          <SelectItem value="emerald">Green</SelectItem>
                          <SelectItem value="rose">Pink</SelectItem>
                          <SelectItem value="slate">Gray</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                )}

                {selectedNode.data.kind === 'frame' && (
                  <>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Frame Title</Label>
                      <Input
                        value={(selectedNode.data as FrameNodeData).title}
                        onChange={(e) =>
                          onUpdateNodeData(selectedNode.id, {
                            title: e.target.value,
                            label: e.target.value,
                          })
                        }
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Color</Label>
                      <Select
                        value={(selectedNode.data as FrameNodeData).color || 'slate'}
                        onValueChange={(v) =>
                          onUpdateNodeData(selectedNode.id, {
                            color: v as AnnotationColor,
                          })
                        }
                      >
                        <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="slate">Slate</SelectItem>
                          <SelectItem value="amber">Yellow</SelectItem>
                          <SelectItem value="sky">Blue</SelectItem>
                          <SelectItem value="emerald">Green</SelectItem>
                          <SelectItem value="rose">Pink</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                )}

                {selectedNode.data.kind === 'shape' && (
                  <>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Shape</Label>
                      <Select
                        value={(selectedNode.data as ShapeNodeData).shape}
                        onValueChange={(v) =>
                          onUpdateNodeData(selectedNode.id, {
                            shape: v as ShapeVariant,
                          })
                        }
                      >
                        <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="rectangle">Rectangle</SelectItem>
                          <SelectItem value="rounded">Rounded Pill</SelectItem>
                          <SelectItem value="diamond">Diamond</SelectItem>
                          <SelectItem value="circle">Circle</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Text</Label>
                      <Textarea
                        rows={3}
                        value={(selectedNode.data as ShapeNodeData).text}
                        onChange={(e) =>
                          onUpdateNodeData(selectedNode.id, { text: e.target.value })
                        }
                        className="text-xs"
                      />
                    </div>
                  </>
                )}

                {selectedNode.data.kind === 'text' && (
                  <>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Text</Label>
                      <Textarea
                        rows={4}
                        value={(selectedNode.data as TextNodeData).text}
                        onChange={(e) =>
                          onUpdateNodeData(selectedNode.id, { text: e.target.value })
                        }
                        className="text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Size</Label>
                      <Select
                        value={(selectedNode.data as TextNodeData).fontSize || 'md'}
                        onValueChange={(v) =>
                          onUpdateNodeData(selectedNode.id, {
                            fontSize: v as 'sm' | 'md' | 'lg',
                          })
                        }
                      >
                        <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="sm">Small</SelectItem>
                          <SelectItem value="md">Medium</SelectItem>
                          <SelectItem value="lg">Large Heading</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                )}
              </div>
            )}
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </aside>
  );
}
