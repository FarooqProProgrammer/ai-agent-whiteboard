'use client';

import React from 'react';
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
import { Trash2 } from 'lucide-react';
import type {
  AgentNodeData,
  AnnotationColor,
  ExecutionLogEntry,
  FrameNodeData,
  NoteNodeData,
  OutputNodeData,
  RouterNodeData,
  RouterOperator,
  ShapeNodeData,
  ShapeVariant,
  TextNodeData,
  ToolKind,
  ToolNodeData,
  TriggerNodeData,
  WhiteboardNode,
  WhiteboardNodeData,
} from '@/types/whiteboard';

interface RightInspectorProps {
  selectedNode: WhiteboardNode | null;
  onUpdateNodeData: (nodeId: string, patch: Partial<WhiteboardNodeData>) => void;
  onDeleteNode: (nodeId: string) => void;
  logs: ExecutionLogEntry[];
  activeTab: 'properties' | 'trace';
  onTabChange: (tab: 'properties' | 'trace') => void;
}

export function RightInspector({
  selectedNode,
  onUpdateNodeData,
  onDeleteNode,
  logs,
  activeTab,
  onTabChange,
}: RightInspectorProps) {
  return (
    <aside className="flex w-80 shrink-0 flex-col border-l border-border bg-card/60">
      <Tabs
        value={activeTab}
        onValueChange={(v) => onTabChange(v as 'properties' | 'trace')}
        className="flex h-full flex-col"
      >
        <div className="border-b border-border px-3 pt-2.5 pb-2">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="properties" className="text-xs">
              Properties
            </TabsTrigger>
            <TabsTrigger value="trace" className="text-xs gap-1.5">
              Execution Trace
              {logs.length > 0 && (
                <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                  {logs.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="properties" className="flex-1 overflow-hidden m-0">
          <ScrollArea className="h-full p-3">
            {!selectedNode ? (
              <div className="flex h-48 items-center justify-center text-center text-xs text-muted-foreground px-4">
                Select any node on the whiteboard to edit its prompt, role, tool,
                or routing condition.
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

                {selectedNode.data.kind === 'trigger' && (
                  <div className="space-y-1.5">
                    <Label className="text-xs">Starting Prompt</Label>
                    <Textarea
                      rows={5}
                      value={(selectedNode.data as TriggerNodeData).prompt}
                      onChange={(e) =>
                        onUpdateNodeData(selectedNode.id, {
                          prompt: e.target.value,
                        })
                      }
                      className="text-xs"
                    />
                  </div>
                )}

                {selectedNode.data.kind === 'agent' && (
                  <>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Role</Label>
                      <Input
                        value={(selectedNode.data as AgentNodeData).role}
                        onChange={(e) =>
                          onUpdateNodeData(selectedNode.id, {
                            role: e.target.value,
                          })
                        }
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">System Prompt</Label>
                      <Textarea
                        rows={5}
                        value={(selectedNode.data as AgentNodeData).systemPrompt}
                        onChange={(e) =>
                          onUpdateNodeData(selectedNode.id, {
                            systemPrompt: e.target.value,
                          })
                        }
                        className="text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">
                        Model Override (optional)
                      </Label>
                      <Input
                        value={(selectedNode.data as AgentNodeData).model || ''}
                        onChange={(e) =>
                          onUpdateNodeData(selectedNode.id, {
                            model: e.target.value,
                          })
                        }
                        placeholder="Uses global settings model"
                        className="h-8 font-mono text-xs"
                      />
                    </div>
                  </>
                )}

                {selectedNode.data.kind === 'tool' && (
                  <>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Tool Type</Label>
                      <Select
                        value={(selectedNode.data as ToolNodeData).toolKind}
                        onValueChange={(v) =>
                          onUpdateNodeData(selectedNode.id, {
                            toolKind: v as ToolKind,
                          })
                        }
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="http_fetch">HTTP Fetch</SelectItem>
                          <SelectItem value="json_transform">
                            JSON / Template Transform
                          </SelectItem>
                          <SelectItem value="markdown_format">
                            Markdown Formatter
                          </SelectItem>
                          <SelectItem value="web_search">Web Search</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">
                        Config (URL, JSON path, heading, or query)
                      </Label>
                      <Textarea
                        rows={3}
                        value={(selectedNode.data as ToolNodeData).config}
                        onChange={(e) =>
                          onUpdateNodeData(selectedNode.id, {
                            config: e.target.value,
                          })
                        }
                        className="font-mono text-xs"
                      />
                    </div>
                  </>
                )}

                {selectedNode.data.kind === 'router' && (
                  <>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Condition Operator</Label>
                      <Select
                        value={(selectedNode.data as RouterNodeData).operator}
                        onValueChange={(v) =>
                          onUpdateNodeData(selectedNode.id, {
                            operator: v as RouterOperator,
                          })
                        }
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="contains">Contains text</SelectItem>
                          <SelectItem value="regex">Regex match</SelectItem>
                          <SelectItem value="min_length">Min length</SelectItem>
                          <SelectItem value="not_empty">Not empty</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Match Value</Label>
                      <Input
                        value={(selectedNode.data as RouterNodeData).value}
                        onChange={(e) =>
                          onUpdateNodeData(selectedNode.id, {
                            value: e.target.value,
                          })
                        }
                        className="h-8 font-mono text-xs"
                      />
                    </div>
                  </>
                )}

                {selectedNode.data.kind === 'note' && (
                  <>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Note Content</Label>
                      <Textarea
                        rows={5}
                        value={(selectedNode.data as NoteNodeData).text}
                        onChange={(e) =>
                          onUpdateNodeData(selectedNode.id, {
                            text: e.target.value,
                          })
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
                            color: v as NoteNodeData['color'],
                          })
                        }
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="amber">Amber</SelectItem>
                          <SelectItem value="sky">Sky</SelectItem>
                          <SelectItem value="emerald">Emerald</SelectItem>
                          <SelectItem value="rose">Rose</SelectItem>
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

                {selectedNode.data.kind === 'output' && (
                  <div className="space-y-1.5">
                    <Label className="text-xs">Format</Label>
                    <Select
                      value={(selectedNode.data as OutputNodeData).format}
                      onValueChange={(v) =>
                        onUpdateNodeData(selectedNode.id, {
                          format: v as 'markdown' | 'plain',
                        })
                      }
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="markdown">Markdown</SelectItem>
                        <SelectItem value="plain">Plain Text</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {selectedNode.data.output && (
                  <div className="space-y-1.5 pt-2 border-t border-border">
                    <Label className="text-xs">Latest Output</Label>
                    <div className="max-h-48 overflow-y-auto whitespace-pre-wrap rounded-md border border-border bg-muted/40 p-2 font-mono text-[11px]">
                      {selectedNode.data.output}
                    </div>
                  </div>
                )}
              </div>
            )}
          </ScrollArea>
        </TabsContent>

        <TabsContent value="trace" className="flex-1 overflow-hidden m-0">
          <ScrollArea className="h-full p-3">
            {logs.length === 0 ? (
              <div className="flex h-48 items-center justify-center text-center text-xs text-muted-foreground px-4">
                Click &quot;Run Workflow&quot; to watch live token streaming and
                execution timing here.
              </div>
            ) : (
              <div className="space-y-3">
                {logs.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-lg border border-border bg-background/70 p-2.5 text-xs"
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="font-semibold truncate">
                        {entry.nodeLabel}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {entry.durationMs !== undefined && (
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {(entry.durationMs / 1000).toFixed(2)}s
                          </span>
                        )}
                        <Badge
                          variant={
                            entry.status === 'error' ? 'destructive' : 'secondary'
                          }
                          className="text-[10px]"
                        >
                          {entry.status}
                        </Badge>
                      </div>
                    </div>
                    {entry.error ? (
                      <p className="text-destructive text-[11px]">{entry.error}</p>
                    ) : (
                      <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-foreground/90 max-h-44 overflow-y-auto">
                        {entry.output || '...'}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </aside>
  );
}
