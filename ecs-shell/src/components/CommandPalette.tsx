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
  const cls = 'h-3.5 w-3.5 shrink-0 text-[#FF3B2F]';
  switch (actionKind) {
    case 'newTab':
      return <Plus className={cls} strokeWidth={2.2} />;
    case 'openFind':
      return <Search className={cls} strokeWidth={2.1} />;
    case 'toggleSplit':
      return <Columns2 className={cls} strokeWidth={2} />;
    case 'toggleLayout':
      return <PanelLeft className={cls} strokeWidth={2} />;
    case 'openFolders':
      return <Folder className={cls} strokeWidth={2} />;
    case 'toggleSleep':
    case 'sleepOthers':
      return <Moon className={cls} strokeWidth={2} />;
    case 'reload':
      return <RotateCw className={cls} strokeWidth={2} />;
    case 'toggleBookmark':
      return <Bookmark className={cls} strokeWidth={2} />;
    case 'togglePin':
      return <Pin className={cls} strokeWidth={2} />;
    case 'toggleMute':
      return <VolumeX className={cls} strokeWidth={2} />;
    case 'zoomIn':
      return <ZoomIn className={cls} strokeWidth={2} />;
    case 'zoomOut':
    case 'zoomReset':
      return <ZoomOut className={cls} strokeWidth={2} />;
    default:
      return <Terminal className={cls} strokeWidth={2} />;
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
      className="fixed inset-0 z-[70] flex items-start justify-center bg-[#070606]/70 pt-[10vh]"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.commandPalette}
        data-testid="command-palette"
        onMouseDown={(e) => e.stopPropagation()}
        className="pixel-popover ecs-popover-enter w-[680px] max-w-[calc(100vw-32px)] overflow-hidden text-[#F4ECDC]"
      >
        {/* Top search input row */}
        <div className="flex items-center gap-2.5 border-b border-[rgba(244,236,220,0.1)] bg-[#0D0708] px-3.5 py-2.5 focus-within:border-b-[#B00203]">
          <Terminal className="h-4 w-4 shrink-0 text-[#FF3B2F]" strokeWidth={2.2} />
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
            className="ecs-bare-input min-w-0 flex-1 bg-transparent font-mono text-[13px] text-[#F4ECDC] outline-none placeholder:text-[#8C8478] caret-[#F2C811]"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label={t.clear}
              className="ecs-btn-anim ecs-x-spin flex h-6 w-6 items-center justify-center text-[#8C8478] hover:bg-[#B00203] hover:text-[#F4ECDC]"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2.2} />
            </button>
          )}
          <span className="shrink-0 border border-[#2A2522] bg-[#1A1715] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[#8C8478]">
            Esc
          </span>
        </div>

        {/* Grouped list */}
        <div
          ref={listRef}
          role="listbox"
          aria-label={t.commandPalette}
          className="pixel-scroll max-h-[380px] overflow-y-auto p-1.5"
        >
          {items.length === 0 ? (
            <div className="px-4 py-8 text-center font-mono text-[12px] text-[#8C8478]">
              {t.cmdNoResults}
            </div>
          ) : (
            grouped.map(({ group, entries }, groupIdx) => (
              <div key={group} className={groupIdx > 0 ? 'mt-2 border-t border-[rgba(244,236,220,0.08)] pt-2' : ''}>
                <div className="px-2.5 pb-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[#8C8478]">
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
                        className={`ecs-row-anim flex w-full items-center gap-2.5 rounded-[4px] px-2.5 py-2 text-left font-mono text-[12px] ${
                          isSelected
                            ? 'bg-[rgb(79,18,32)] text-[#F4ECDC]'
                            : 'text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]'
                        }`}
                      >
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                          {item.group === 'Commands' ? (
                            <CommandIcon actionKind={item.actionKind} />
                          ) : (
                            <FaviconIcon
                              favicon={item.favicon ?? 'globe'}
                              faviconUrl={item.faviconUrl}
                              className={`h-[13.5px] w-[13.5px] ${isSleepingTab ? 'opacity-55' : ''}`}
                            />
                          )}
                        </span>
                        <span className={`min-w-0 flex-1 truncate font-bold ${isSelected ? 'text-[#F4ECDC]' : ''}`}>
                          {item.title}
                        </span>
                        {isSleepingTab && (
                          <Moon
                            aria-label={t.sleepingLabel}
                            className="h-3 w-3 shrink-0 text-[#8C8478]"
                            strokeWidth={2}
                          />
                        )}
                        {item.subtitle && (
                          <span className="hidden max-w-[300px] shrink-0 truncate text-[10.5px] text-[#8C8478] sm:inline">
                            {isSleepingTab ? item.subtitle.replace(sleepingPrefix, '') : item.subtitle}
                          </span>
                        )}
                        {item.shortcut && (
                          <span className="shrink-0 border border-[#2A2522] bg-[#1A1715] px-1.5 py-0.5 font-mono text-[10px] text-[#CFC6B4]">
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

        {/* Footer keyboard hints */}
        <div className="flex items-center justify-between border-t border-[rgba(244,236,220,0.08)] bg-[#070606]/80 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[#8C8478]">
          <div className="flex items-center gap-3">
            <span>{t.cmdNavigate}</span>
            <span>{t.cmdExecute}</span>
            <span>{t.cmdClose}</span>
          </div>
          <span className="tabular-nums text-[#CFC6B4]">{t.cmdItemsCount(items.length)}</span>
        </div>
      </div>
    </div>
  );
}
