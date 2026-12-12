'use client';

import React, { useRef } from 'react';
import {
  Download,
  ImageDown,
  Moon,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Settings,
  Square,
  Sun,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { BOARD_TEMPLATES } from '@/lib/templates';
import type { BoardDocument, ProviderSettings } from '@/types/whiteboard';

interface TopToolbarProps {
  boards: BoardDocument[];
  activeBoard: BoardDocument;
  onSelectBoard: (id: string) => void;
  onRenameBoard: (name: string) => void;
  onNewBoardFromTemplate: (templateId: string) => void;
  onDeleteBoard: () => void;
  isRunning: boolean;
  onRun: () => void;
  onStop: () => void;
  onResetStatus: () => void;
  settings: ProviderSettings;
  onOpenSettings: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onExportJson: () => void;
  onImportJson: (jsonText: string) => void;
  onExportPng: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

export function TopToolbar({
  boards,
  activeBoard,
  onSelectBoard,
  onRenameBoard,
  onNewBoardFromTemplate,
  onDeleteBoard,
  isRunning,
  onRun,
  onStop,
  onResetStatus,
  settings,
  onOpenSettings,
  theme,
  onToggleTheme,
  onExportJson,
  onImportJson,
  onExportPng,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}: TopToolbarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const providerLabel =
    settings.provider === 'demo'
      ? 'Demo Mode'
      : settings.provider === 'openai-compatible'
        ? `OpenAI-Compat (${settings.model})`
        : `${settings.provider} (${settings.model})`;

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-card/80 px-3 backdrop-blur">
      <div className="flex items-center gap-2 min-w-0">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FFD02F] text-[#050038] font-bold text-xs shadow-xs">
          AW
        </div>
        <Input
          value={activeBoard.name}
          onChange={(e) => onRenameBoard(e.target.value)}
          className="h-8 w-44 text-xs font-semibold bg-transparent border-transparent hover:border-border focus:border-border"
          aria-label="Board name"
        />

        <Select value={activeBoard.id} onValueChange={(v) => v && onSelectBoard(v)}>
          <SelectTrigger className="h-8 w-44 text-xs">
            <SelectValue placeholder="Switch board" />
          </SelectTrigger>
          <SelectContent>
            {boards.map((b) => (
              <SelectItem key={b.id} value={b.id} className="text-xs">
                {b.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value="" onValueChange={(v) => typeof v === 'string' && v && onNewBoardFromTemplate(v)}>
          <SelectTrigger className="h-8 w-36 text-xs">
            <div className="flex items-center gap-1">
              <Plus className="h-3.5 w-3.5" />
              <span>Template</span>
            </div>
          </SelectTrigger>
          <SelectContent>
            {BOARD_TEMPLATES.map((tpl) => (
              <SelectItem key={tpl.id} value={tpl.id} className="text-xs">
                {tpl.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {boards.length > 1 && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-destructive"
            onClick={onDeleteBoard}
            title="Delete current board"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenSettings}
          className="hidden md:inline-flex"
          title="Configure LLM Provider"
        >
          <Badge variant="outline" className="h-7 cursor-pointer px-2.5 text-xs hover:bg-accent">
            {providerLabel}
          </Badge>
        </button>

        {isRunning ? (
          <Button
            size="sm"
            variant="destructive"
            className="h-8 gap-1.5 text-xs"
            onClick={onStop}
          >
            <Square className="h-3.5 w-3.5 fill-current" />
            Stop
          </Button>
        ) : (
          <Button
            size="sm"
            className="h-8 gap-1.5 text-xs"
            onClick={onRun}
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Run Workflow
          </Button>
        )}

        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
        >
          <Undo2 className="h-3.5 w-3.5" />
        </Button>

        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Shift+Z)"
        >
          <Redo2 className="h-3.5 w-3.5" />
        </Button>

        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          onClick={onResetStatus}
          disabled={isRunning}
          title="Reset run status"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </Button>

        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          onClick={onExportPng}
          title="Export PNG image"
        >
          <ImageDown className="h-3.5 w-3.5" />
        </Button>

        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          onClick={onExportJson}
          title="Export board JSON"
        >
          <Download className="h-3.5 w-3.5" />
        </Button>

        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          onClick={() => fileInputRef.current?.click()}
          title="Import board JSON"
        >
          <Upload className="h-3.5 w-3.5" />
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            file.text().then(onImportJson);
            e.target.value = '';
          }}
        />

        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          onClick={onToggleTheme}
          title="Toggle Dark / Light theme"
        >
          {theme === 'dark' ? (
            <Sun className="h-3.5 w-3.5" />
          ) : (
            <Moon className="h-3.5 w-3.5" />
          )}
        </Button>

        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          onClick={onOpenSettings}
          title="Provider Settings"
        >
          <Settings className="h-3.5 w-3.5" />
        </Button>
      </div>
    </header>
  );
}
