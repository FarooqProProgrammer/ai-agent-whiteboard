'use client';

import React, { useRef } from 'react';
import {
  Download,
  ImageDown,
  LayoutTemplate,
  Moon,
  PanelRight,
  Play,
  Plus,
  Settings,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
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
import { cn } from '@/lib/utils';

interface TopToolbarProps {
  boards: BoardDocument[];
  activeBoard: BoardDocument;
  onSelectBoard: (id: string) => void;
  onRenameBoard: (name: string) => void;
  onNewBoardFromTemplate: (templateId: string) => void;
  onDeleteBoard: () => void;
  settings: ProviderSettings;
  onOpenSettings: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onExportJson: () => void;
  onImportJson: (jsonText: string) => void;
  onExportPng: () => void;
  agentOpen: boolean;
  onToggleAgent: () => void;
  onPresent: () => void;
}

const card =
  'pointer-events-auto flex items-center gap-1 rounded-xl border border-border bg-card p-1.5 shadow-[0_2px_10px_rgba(5,0,56,0.14)]';
const iconBtn =
  'flex h-9 w-9 items-center justify-center rounded-lg text-foreground/80 transition-colors hover:bg-accent disabled:opacity-30';

export function TopToolbar({
  boards,
  activeBoard,
  onSelectBoard,
  onRenameBoard,
  onNewBoardFromTemplate,
  onDeleteBoard,
  settings,
  onOpenSettings,
  theme,
  onToggleTheme,
  onExportJson,
  onImportJson,
  onExportPng,
  agentOpen,
  onToggleAgent,
  onPresent,
}: TopToolbarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const providerLabel =
    settings.provider === 'demo' ? 'Demo AI' : settings.model || settings.provider;

  return (
    <div className="pointer-events-none absolute inset-x-3 top-3 z-30 flex items-start justify-between gap-3">
      {/* Top-left: logo, board name, board switcher, templates */}
      <div className={cn(card, 'min-w-0')}>
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FFD02F] text-xs font-extrabold text-[#050038]"
          title="AI Whiteboard"
        >
          AW
        </div>
        <Input
          value={activeBoard.name}
          onChange={(e) => onRenameBoard(e.target.value)}
          className="h-9 w-40 border-transparent bg-transparent px-2 text-sm font-semibold shadow-none hover:bg-accent focus:bg-card sm:w-52"
          aria-label="Board name"
        />
        <div className="mx-0.5 h-6 w-px bg-border" />
        <Select value={activeBoard.id} onValueChange={(v) => v && onSelectBoard(v)}>
          <SelectTrigger className="h-9 w-32 border-transparent bg-transparent text-xs shadow-none hover:bg-accent">
            <SelectValue placeholder="Boards" />
          </SelectTrigger>
          <SelectContent>
            {boards.map((b) => (
              <SelectItem key={b.id} value={b.id} className="text-xs">
                {b.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value=""
          onValueChange={(v) => typeof v === 'string' && v && onNewBoardFromTemplate(v)}
        >
          <SelectTrigger className="h-9 w-[118px] border-transparent bg-transparent text-xs shadow-none hover:bg-accent">
            <div className="flex items-center gap-1.5">
              <LayoutTemplate className="h-4 w-4" />
              <span>Templates</span>
            </div>
          </SelectTrigger>
          <SelectContent>
            {BOARD_TEMPLATES.map((tpl) => (
              <SelectItem key={tpl.id} value={tpl.id} className="text-xs">
                <Plus className="mr-1 inline h-3 w-3" />
                {tpl.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {boards.length > 1 && (
          <button
            type="button"
            className={cn(iconBtn, 'hover:text-destructive')}
            onClick={onDeleteBoard}
            title="Delete this board"
            aria-label="Delete this board"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Top-right: export / import, theme, settings, AI panel */}
      <div className={card}>
        <button type="button" className={iconBtn} onClick={onExportPng} title="Export as PNG" aria-label="Export as PNG">
          <ImageDown className="h-[18px] w-[18px]" />
        </button>
        <button type="button" className={iconBtn} onClick={onExportJson} title="Export board (JSON)" aria-label="Export board">
          <Download className="h-[18px] w-[18px]" />
        </button>
        <button type="button" className={iconBtn} onClick={() => fileInputRef.current?.click()} title="Import board (JSON)" aria-label="Import board">
          <Upload className="h-[18px] w-[18px]" />
        </button>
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
        <div className="mx-0.5 h-6 w-px bg-border" />
        <button type="button" className={iconBtn} onClick={onToggleTheme} title="Toggle light / dark" aria-label="Toggle theme">
          {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
        </button>
        <button type="button" className={iconBtn} onClick={onOpenSettings} title="AI provider settings" aria-label="AI provider settings">
          <Settings className="h-[18px] w-[18px]" />
        </button>
        <button
          type="button"
          onClick={onPresent}
          title="Present (frames become slides)"
          className="flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-foreground/80 transition-colors hover:bg-accent"
        >
          <Play className="h-4 w-4" />
          <span className="hidden md:inline">Present</span>
        </button>
        <button
          type="button"
          onClick={onToggleAgent}
          title={agentOpen ? 'Hide AI panel' : 'Show AI panel'}
          className={cn(
            'ml-0.5 flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors',
            agentOpen
              ? 'bg-primary text-primary-foreground'
              : 'bg-accent text-primary hover:bg-primary hover:text-primary-foreground'
          )}
        >
          <Sparkles className="h-4 w-4" />
          <span className="hidden sm:inline">{providerLabel}</span>
          <PanelRight className="h-4 w-4 sm:hidden" />
        </button>
      </div>
    </div>
  );
}
