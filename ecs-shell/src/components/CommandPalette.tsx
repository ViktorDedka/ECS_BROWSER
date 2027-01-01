import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Columns2,
  Folder,
  Moon,
  PanelLeft,
  Plus,
  RotateCw,
  Search,
  Terminal,
  X,
  ZoomIn,
  ZoomOut,
  Pin,
  VolumeX,
} from 'lucide-react';
import type { CommandPaletteGroup, CommandPaletteItem, LocaleCode } from '../types/browser';
import { getShellStrings } from '../utils/i18n';
import { FaviconIcon } from './FaviconIcon';

interface CommandPaletteProps {
  open: boolean;
  query: string;
  items: CommandPaletteItem[];
  locale: LocaleCode;
  onQueryChange: (value: string) => void;
  onClose: () => void;
  onExecute: (item: CommandPaletteItem) => void;
}

const GROUP_ORDER: CommandPaletteGroup[] = ['Commands', 'Open tabs', 'Bookmarks', 'History'];

function CommandIcon({ actionKind }: { actionKind: CommandPaletteItem['actionKind'] }) {
  const cls = 'h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]';
  switch (actionKind) {
    case 'newTab':
      return <Plus className={cls} strokeWidth={1.6} />;
    case 'openFind':
      return <Search className={cls} strokeWidth={1.5} />;
    case 'toggleSplit':
      return <Columns2 className={cls} strokeWidth={1.5} />;
    case 'toggleLayout':
      return <PanelLeft className={cls} strokeWidth={1.5} />;
    case 'openFolders':
      return <Folder className={cls} strokeWidth={1.5} />;
    case 'toggleSleep':
    case 'sleepOthers':
      return <Moon className={cls} strokeWidth={1.5} />;
    case 'reload':
      return <RotateCw className={cls} strokeWidth={1.5} />;
    case 'toggleBookmark':
      return <Bookmark className={cls} strokeWidth={1.5} />;
    case 'togglePin':
      return <Pin className={cls} strokeWidth={1.5} />;
    case 'toggleMute':
      return <VolumeX className={cls} strokeWidth={1.5} />;
    case 'zoomIn':
      return <ZoomIn className={cls} strokeWidth={1.5} />;
    case 'zoomOut':
    case 'zoomReset':
      return <ZoomOut className={cls} strokeWidth={1.5} />;
    default:
      return <Terminal className={cls} strokeWidth={1.5} />;
  }
}

export function CommandPalette({
  open,
  query,
  items,
  locale,
  onQueryChange,
  onClose,
  onExecute,
}: CommandPaletteProps) {
  const t = getShellStrings(locale);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      setSelectedIndex(0);
      const id = window.requestAnimationFrame(() => inputRef.current?.focus());
      return () => window.cancelAnimationFrame(id);
    }
  }, [open]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const grouped = useMemo(() => {
    const map = new Map<CommandPaletteGroup, Array<{ item: CommandPaletteItem; flatIdx: number }>>();
    items.forEach((item, flatIdx) => {
      const bucket = map.get(item.group) ?? [];
      bucket.push({ item, flatIdx });
      map.set(item.group, bucket);
    });
    return GROUP_ORDER.filter((g) => map.has(g)).map((group) => ({
      group,
      entries: map.get(group)!,
    }));
  }, [items]);

  useEffect(() => {
    if (!open) return;
    const activeEl = listRef.current?.querySelector(`[data-palette-index="${selectedIndex}"]`);
    if (activeEl instanceof HTMLElement) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [open, selectedIndex]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' && items.length > 0) {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % items.length);
    } else if (e.key === 'ArrowUp' && items.length > 0) {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + items.length) % items.length);
    } else if (e.key === 'Enter' && items.length > 0) {
      e.preventDefault();
      const target = items[Math.min(selectedIndex, items.length - 1)];
      if (target) onExecute(target);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-black/55 pt-[12vh]"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.commandPalette}
        data-testid="command-palette"
        onMouseDown={(e) => e.stopPropagation()}
        className="ecs-popover ecs-popover-enter w-[620px] max-w-[calc(100vw-32px)] overflow-hidden rounded-[12px] text-[var(--text-primary)]"
      >
        {/* Top search input row */}
        <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.6} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            autoComplete="off"
            aria-label={t.cmdPlaceholder}
            placeholder={t.cmdPlaceholder}
            data-testid="command-palette-input"
            className="ecs-bare-input min-w-0 flex-1 bg-transparent text-[14px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] caret-[var(--text-primary)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label={t.clear}
              className="ecs-btn-anim flex h-6 w-6 items-center justify-center rounded-[6px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.6} />
            </button>
          )}
          <span className="shrink-0 rounded-[5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
            Esc
          </span>
        </div>

        {/* Grouped list */}
        <div
          ref={listRef}
          role="listbox"
          aria-label={t.commandPalette}
          className="ecs-scroll max-h-[380px] overflow-y-auto p-1.5"
        >
          {items.length === 0 ? (
            <div className="px-4 py-10 text-center text-[13px] text-[var(--text-muted)]">
              {t.cmdNoResults}
            </div>
          ) : (
            grouped.map(({ group, entries }, groupIdx) => (
              <div key={group} className={groupIdx > 0 ? 'mt-2 border-t border-[var(--border-subtle)] pt-2' : ''}>
                <div className="px-2.5 pb-1 text-[11.5px] font-medium text-[var(--text-muted)]">
                  {t.cmdGroups[group]}
                </div>
                <div className="space-y-0.5">
                  {entries.map(({ item, flatIdx }) => {
                    const isSelected = flatIdx === selectedIndex;
                    const sleepingPrefix = `${t.sleepingLabel} · `;
                    const isSleepingTab = item.subtitle?.startsWith(sleepingPrefix) ?? false;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        data-palette-index={flatIdx}
                        aria-selected={isSelected}
                        onMouseEnter={() => setSelectedIndex(flatIdx)}
                        onClick={() => onExecute(item)}
                        className={`ecs-row-anim flex w-full items-center gap-2.5 rounded-[7px] px-2.5 py-2 text-left text-[13px] ${
                          isSelected
                            ? 'bg-[var(--bg-hover)] text-[var(--text-primary)]'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                          {item.group === 'Commands' ? (
                            <CommandIcon actionKind={item.actionKind} />
                          ) : (
                            <FaviconIcon
                              favicon={item.favicon ?? 'globe'}
                              faviconUrl={item.faviconUrl}
                              className={`h-[14px] w-[14px] ${isSleepingTab ? 'opacity-55' : ''}`}
                            />
                          )}
                        </span>
                        <span className={`min-w-0 flex-1 truncate ${isSelected ? 'font-medium text-[var(--text-primary)]' : 'font-normal'}`}>
                          {item.title}
                        </span>
                        {isSleepingTab && (
                          <Moon
                            aria-label={t.sleepingLabel}
                            className="h-3 w-3 shrink-0 text-[var(--text-muted)]"
                            strokeWidth={1.5}
                          />
                        )}
                        {item.subtitle && (() => {
                          const displaySub = isSleepingTab ? item.subtitle.replace(sleepingPrefix, '') : item.subtitle;
                          const isTechSub = /^(ecs:\/\/|https?:\/\/|[a-z0-9.-]+\.[a-z]{2,}\b)/i.test(displaySub.trim());
                          return (
                            <span className={`hidden max-w-[260px] shrink-0 truncate text-[11.5px] text-[var(--text-muted)] sm:inline ${isTechSub ? 'font-mono' : ''}`}>
                              {displaySub}
                            </span>
                          );
                        })()}
                        {item.shortcut && (
                          <span className="shrink-0 rounded-[5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                            {item.shortcut}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Minimalist footer keyboard hints */}
        <div className="flex items-center gap-4 border-t border-[var(--border-subtle)] px-4 py-2 text-[11.5px] text-[var(--text-muted)]">
          <span>{t.cmdNavigate}</span>
          <span>{t.cmdExecute}</span>
          <span>{t.cmdClose}</span>
        </div>
      </div>
    </div>
  );
}
