'use client';

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { LLMProvider, ProviderSettings } from '@/types/whiteboard';

interface SettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings: ProviderSettings;
  onSave: (settings: ProviderSettings) => void;
}

const PRESETS: Record<
  LLMProvider,
  { label: string; baseUrl: string; model: string; needsKey: boolean }
> = {
  demo: {
    label: 'Demo Mode (Built-in Mock)',
    baseUrl: '',
    model: 'demo-agent-v1',
    needsKey: false,
  },
  'openai-compatible': {
    label: 'OpenAI-Compatible (Ollama / LM Studio / OpenRouter / vLLM)',
    baseUrl: 'http://localhost:11434/v1',
    model: 'llama3.2',
    needsKey: false,
  },
  openai: {
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    needsKey: true,
  },
  gemini: {
    label: 'Google Gemini',
    baseUrl: '',
    model: 'gemini-2.5-flash',
    needsKey: true,
  },
  anthropic: {
    label: 'Anthropic Claude',
    baseUrl: '',
    model: 'claude-3-5-sonnet-latest',
    needsKey: true,
  },
};

export function SettingsModal({
  open,
  onOpenChange,
  settings,
  onSave,
}: SettingsModalProps) {
  const [draft, setDraft] = useState<ProviderSettings>(settings);

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) setDraft(settings);
    onOpenChange(nextOpen);
  };

  const handleProviderChange = (provider: LLMProvider) => {
    const preset = PRESETS[provider];
    setDraft((prev) => ({
      ...prev,
      provider,
      baseUrl: preset.baseUrl,
      model: preset.model,
    }));
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>LLM Provider Settings</DialogTitle>
          <DialogDescription>
            Configure your OpenAI-Compatible endpoint, cloud provider, or Demo Mode.
            Keys stay in browser localStorage and are never written to disk.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Provider</Label>
            <Select
              value={draft.provider}
              onValueChange={(v) => handleProviderChange(v as LLMProvider)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(PRESETS).map(([key, info]) => (
                  <SelectItem key={key} value={key}>
                    {info.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {draft.provider === 'openai-compatible' && (
            <div className="space-y-1.5">
              <Label htmlFor="base-url">Base URL</Label>
              <Input
                id="base-url"
                value={draft.baseUrl}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, baseUrl: e.target.value }))
                }
                placeholder="http://localhost:11434/v1"
                className="font-mono text-xs"
              />
              <p className="text-[11px] text-muted-foreground">
                Examples: Ollama (http://localhost:11434/v1), LM Studio
                (http://localhost:1234/v1), OpenRouter (https://openrouter.ai/api/v1)
              </p>
            </div>
          )}

          {draft.provider !== 'demo' && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="model-name">Model</Label>
                <Input
                  id="model-name"
                  value={draft.model}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, model: e.target.value }))
                  }
                  placeholder={PRESETS[draft.provider].model}
                  className="font-mono text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="api-key">
                  API Key{' '}
                  {draft.provider === 'openai-compatible' && (
                    <span className="text-muted-foreground font-normal">
                      (optional for local servers)
                    </span>
                  )}
                </Label>
                <Input
                  id="api-key"
                  type="password"
                  value={draft.apiKey}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, apiKey: e.target.value }))
                  }
                  placeholder="sk-..."
                  className="font-mono text-xs"
                />
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="temperature">
              Temperature ({draft.temperature.toFixed(1)})
            </Label>
            <Input
              id="temperature"
              type="number"
              min={0}
              max={2}
              step={0.1}
              value={draft.temperature}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  temperature: Number.parseFloat(e.target.value) || 0.5,
                }))
              }
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              onSave(draft);
              onOpenChange(false);
            }}
          >
            Save Settings
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
