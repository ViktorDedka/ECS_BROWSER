import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Columns2,
  Copy,
  Loader2,
  Minus,
  Moon,
  Plus,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { ActivePopover, BrowserTab, LocaleCode } from '../types/browser';
import {
  BOOKMARK_DRAG_MIME,
  TAB_DRAG_MIME,
  type BookmarkDragPayload,
  type TabDropMode,
  isInternalUrl,
  parseBookmarkDragPayload,
  resolveTabDropMode,
} from '../utils/browserState';
import { getShellStrings, localizeTabTitle } from '../utils/i18n';
import { FaviconIcon } from './FaviconIcon';

interface TabStripProps {
  tabs: BrowserTab[];
  activeTabId: string;
  splitTabIds?: Set<string>;
  isMaximized: boolean;
  locale: LocaleCode;
  activePopover: ActivePopover;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onNewTab: () => void;
  onToggleMute: (id: string) => void;
  onReorderTabs: (sourceId: string, targetId: string) => void;
  onSplitTabs: (sourceId: string, targetId: string) => void;
  onSplitBookmark: (bookmark: BookmarkDragPayload, targetId: string) => void;
  onTabContextMenu: (e: React.MouseEvent, tabId: string) => void;
  onTogglePopover: (popover: ActivePopover) => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onCloseWindow: () => void;
}

export function TabStrip({
  tabs,
  activeTabId,
  splitTabIds,
  isMaximized,
  locale,
  activePopover,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onToggleMute,
  onReorderTabs,
  onSplitTabs,
  onSplitBookmark,
  onTabContextMenu,
  onTogglePopover,
  onMinimize,
  onToggleMaximize,
  onCloseWindow,
}: TabStripProps) {
  const t = getShellStrings(locale);
  const [draggedTabId, setDraggedTabId] = useState<string | null>(null);
  const draggedTabIdRef = useRef<string | null>(null);
  const [dragOverState, setDragOverState] = useState<{ tabId: string; mode: TabDropMode } | null>(
    null,
  );
  const [hoveredTabId, setHoveredTabId] = useState<string | null>(null);
  const tabListRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const listEl = tabListRef.current;
    if (!listEl) return;
    const escaped =
      typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
        ? CSS.escape(activeTabId)
        : activeTabId;
    const activeEl = listEl.querySelector<HTMLElement>(`[data-tab-item-id="${escaped}"]`);
    activeEl?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [activeTabId]);

  return (
    <div
      data-testid="tab-strip"
      className="relative flex h-[40px] w-full items-center overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-chrome)] select-none"
    >
      {/* Left minimalist brand button */}
      <div className="flex h-full shrink-0 items-center pl-2.5 pr-1.5">
        <button
          type="button"
          onClick={() => onTogglePopover(activePopover === 'about' ? null : 'about')}
          aria-label={t.aboutEcsShell}
          aria-expanded={activePopover === 'about'}
          className={`ecs-btn-anim flex h-[28px] shrink-0 items-center gap-1.5 rounded-[7px] px-2.5 whitespace-nowrap ${
            activePopover === 'about'
              ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
              : 'text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
          }`}
        >
          <span className="h-[6px] w-[6px] shrink-0 rounded-full bg-[var(--accent)]" aria-hidden="true" />
          <span className="text-[13px] font-semibold leading-none tracking-[-0.015em]">
            ECS
          </span>
        </button>
        <div
          className="ml-1.5 h-[14px] w-px bg-[var(--border-subtle)]"
          aria-hidden="true"
        />
      </div>

      {/* Horizontal tab strip */}
      <div
        ref={tabListRef}
        role="tablist"
        aria-label={t.browserTabs}
        className="flex h-full min-w-0 flex-1 items-center gap-0.5 overflow-x-auto no-scrollbar px-1"
      >
        {tabs.map((tab, index) => {
          const isActive = tab.id === activeTabId;
          const isSplitMember = splitTabIds?.has(tab.id) ?? false;
          const isSleeping = Boolean(tab.sleeping);
          const isHovered = tab.id === hoveredTabId;
          const nextTab = tabs[index + 1];
          const isNextActive = nextTab?.id === activeTabId;
          const isNextHovered = nextTab?.id === hoveredTabId;
          const showRightDivider =
            index < tabs.length - 1 &&
            !isActive &&
            !isHovered &&
            !isNextActive &&
            !isNextHovered;
          const dropMode =
            dragOverState?.tabId === tab.id ? dragOverState.mode : null;
          const isDragSplit = dropMode === 'split';
          const isDragBefore = dropMode === 'before';
          const isDragAfter = dropMode === 'after';
          const hasAudioIcon = !tab.pinned && (tab.audible || tab.muted);
          const tabTitle = localizeTabTitle(tab, locale);

          return (
            <div
              key={tab.id}
              data-tab-item-id={tab.id}
              draggable
              onDragStart={(e) => {
                draggedTabIdRef.current = tab.id;
                setDraggedTabId(tab.id);
                e.dataTransfer.effectAllowed = 'copyMove';
                e.dataTransfer.setData('text/plain', tab.id);
                if (!isInternalUrl(tab.url)) {
                  e.dataTransfer.setData(
                    TAB_DRAG_MIME,
                    JSON.stringify({
                      tabId: tab.id,
                      url: tab.url,
                      title: tab.title,
                      favicon: tab.favicon,
                      faviconUrl: tab.faviconUrl,
                    }),
                  );
                }
              }}
              onDragOver={(e) => {
                const isBookmark = e.dataTransfer.types.includes(BOOKMARK_DRAG_MIME);
                const activeDragId = draggedTabIdRef.current || draggedTabId;
                if (!isBookmark && (!activeDragId || activeDragId === tab.id)) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = isBookmark ? 'copy' : 'move';
                const rect = e.currentTarget.getBoundingClientRect();
                const mode = resolveTabDropMode(e.clientX - rect.left, rect.width, isBookmark);
                setDragOverState((prev) =>
                  prev?.tabId === tab.id && prev.mode === mode ? prev : { tabId: tab.id, mode },
                );
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setDragOverState((prev) => (prev?.tabId === tab.id ? null : prev));
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                const bookmarkRaw = e.dataTransfer.getData(BOOKMARK_DRAG_MIME);
                const bookmark = parseBookmarkDragPayload(bookmarkRaw);
                if (bookmark) {
                  onSplitBookmark(bookmark, tab.id);
                  draggedTabIdRef.current = null;
                  setDraggedTabId(null);
                  setDragOverState(null);
                  return;
                }
                const sourceId = draggedTabIdRef.current || draggedTabId || e.dataTransfer.getData('text/plain');
                if (sourceId && sourceId !== tab.id) {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const mode = resolveTabDropMode(e.clientX - rect.left, rect.width, false);
                  if (mode === 'split') {
                    onSplitTabs(sourceId, tab.id);
                  } else {
                    onReorderTabs(sourceId, tab.id);
                  }
                }
                draggedTabIdRef.current = null;
                setDraggedTabId(null);
                setDragOverState(null);
              }}
              onDragEnd={() => {
                draggedTabIdRef.current = null;
                setDraggedTabId(null);
                setDragOverState(null);
              }}
              onMouseEnter={() => setHoveredTabId(tab.id)}
              onMouseLeave={() => setHoveredTabId((prev) => (prev === tab.id ? null : prev))}
              onContextMenu={(e) => onTabContextMenu(e, tab.id)}
              className={`group relative flex h-[30px] items-center rounded-[7px] transition-colors duration-150 ${
                tab.pinned
                  ? 'w-[34px] shrink-0 justify-center'
                  : isActive
                    ? 'min-w-[160px] max-w-[260px] flex-[1.32]'
                    : 'min-w-[100px] max-w-[200px] flex-1'
              } ${
                isDragSplit
                  ? 'z-30 border border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                  : isActive
                    ? 'z-20 border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    : isSplitMember
                      ? 'z-10 border border-[var(--border-subtle)] bg-[var(--bg-surface)]/50 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                      : 'z-10 border border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
              }`}
            >
              {/* Reorder edge indicator */}
              {isDragBefore && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-[4px] left-[-2px] z-30 w-[2px] rounded-full bg-[var(--accent)]"
                />
              )}
              {isDragAfter && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-[4px] right-[-2px] z-30 w-[2px] rounded-full bg-[var(--accent)]"
                />
              )}

              {/* Split-pair center drop indicator */}
              {isDragSplit && (
                <span
                  aria-hidden="true"
                  data-testid={`tab-split-drop-hint-${tab.id}`}
                  className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center gap-1.5 rounded-[6px] bg-[var(--accent-soft)] text-[11.5px] font-medium text-[var(--text-primary)]"
                >
                  <Columns2 className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.6} />
                  {!tab.pinned && <span>{t.splitShort}</span>}
                </span>
              )}

              {/* Subtle bottom accent indicator for split partner tab */}
              {isSplitMember && !isActive && !isDragSplit && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-2.5 bottom-[1px] h-[1.5px] rounded-full bg-[var(--accent)]/60"
                />
              )}

              {/* Primary tab click button */}
              <button
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`${tabTitle}${tab.pinned ? t.pinnedSuffix : ''}${isSleeping ? t.sleepingSuffix : ''}`}
                title={`${tabTitle}${isSleeping ? ` — ${t.sleepingLabel}` : ''}`}
                onClick={() => onSelectTab(tab.id)}
                onMouseDown={(e) => {
                  if (e.button === 1 && !tab.pinned) {
                    e.preventDefault();
                    onCloseTab(tab.id);
                  }
                }}
                className={`flex h-full min-w-0 flex-1 items-center ${
                  tab.pinned
                    ? 'justify-center px-1'
                    : isActive
                      ? hasAudioIcon
                        ? 'gap-2 pl-2.5 pr-12'
                        : 'gap-2 pl-2.5 pr-7'
                      : hasAudioIcon
                        ? 'gap-2 pl-2.5 pr-7 group-hover:pr-12'
                        : 'gap-2 pl-2.5 pr-2.5 group-hover:pr-7'
                }`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center transition-opacity ${
                    isSleeping ? 'opacity-45' : 'opacity-100'
                  }`}
                >
                  {tab.isLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" strokeWidth={1.7} />
                  ) : (
                    <FaviconIcon
                      favicon={tab.favicon}
                      faviconUrl={tab.faviconUrl}
                      className="h-[14px] w-[14px]"
                    />
                  )}
                </span>

                {!tab.pinned && (
                  <span
                    className={`min-w-0 flex-1 truncate text-left text-[13px] leading-none ${
                      isActive
                        ? 'font-medium text-[var(--text-primary)]'
                        : isSleeping
                          ? 'font-normal text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]'
                          : 'font-normal text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {tabTitle}
                  </span>
                )}

                {!tab.pinned && isSleeping && (
                  <Moon
                    aria-hidden="true"
                    data-testid={`tab-sleep-icon-${tab.id}`}
                    className="h-3 w-3 shrink-0 text-[var(--text-muted)] group-hover:hidden"
                    strokeWidth={1.5}
                  />
                )}
              </button>

              {/* Audio mute toggle button */}
              {hasAudioIcon && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleMute(tab.id);
                  }}
                  aria-label={tab.muted ? `${t.unmuteTab}: ${tabTitle}` : `${t.muteTab}: ${tabTitle}`}
                  title={tab.muted ? t.unmuteTab : t.muteTab}
                  className={`ecs-btn-anim absolute top-1/2 -translate-y-1/2 flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-[5px] hover:bg-[var(--bg-hover)] ${
                    isActive ? 'right-[25px]' : 'right-[5px] group-hover:right-[25px]'
                  } ${tab.muted ? 'text-[var(--text-muted)] hover:text-[var(--text-primary)]' : 'text-[var(--accent)]'}`}
                >
                  {tab.muted ? (
                    <VolumeX className="h-3.5 w-3.5" strokeWidth={1.5} />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  )}
                </button>
              )}

              {/* Tab close button */}
              {!tab.pinned && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab(tab.id);
                  }}
                  aria-label={`${t.closeTab}: ${tabTitle}`}
                  title={`${t.closeTab} (Ctrl+W)`}
                  className={`ecs-btn-anim absolute right-[4px] top-1/2 -translate-y-1/2 flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-[5px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] ${
                    isActive
                      ? 'opacity-100'
                      : 'pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100'
                  }`}
                >
                  <X className="h-[13px] w-[13px]" strokeWidth={1.5} />
                </button>
              )}

              {/* Subtle divider between adjacent inactive tabs */}
              {showRightDivider && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-[-2px] top-1/2 h-[14px] w-px -translate-y-1/2 bg-[var(--border-subtle)]"
                />
              )}
            </div>
          );
        })}

        {/* Calm new tab (+) button */}
        <div className="flex shrink-0 items-center pl-1 pr-2">
          <button
            type="button"
            onClick={onNewTab}
            aria-label={t.newTab}
            title={`${t.newTab} (Ctrl+T)`}
            className="ecs-btn-anim flex h-[28px] w-[28px] items-center justify-center rounded-[7px] bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <Plus className="h-[15px] w-[15px]" strokeWidth={1.6} />
          </button>
        </div>
      </div>

      {/* Right utility: Tab Search + Window Controls */}
      <div className="flex h-full shrink-0 items-center">
        <div className="flex items-center pr-1.5">
          <button
            type="button"
            onClick={() => onTogglePopover(activePopover === 'tabSearch' ? null : 'tabSearch')}
            aria-label={t.searchOpenTabs}
            aria-expanded={activePopover === 'tabSearch'}
            title={`${t.searchOpenTabs} (Ctrl+Shift+A)`}
            className={`ecs-btn-anim flex h-[28px] w-[28px] items-center justify-center rounded-[7px] ${
              activePopover === 'tabSearch'
                ? 'bg-[var(--bg-hover)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            <ChevronDown
              className={`h-[14px] w-[14px] transition-transform duration-150 ${
                activePopover === 'tabSearch' ? 'rotate-180' : 'rotate-0'
              }`}
              strokeWidth={1.5}
            />
          </button>
        </div>

        {/* Calm desktop window caption controls */}
        <div
          className="flex h-full items-center border-l border-[var(--border-subtle)]"
          role="group"
          aria-label={t.windowControls}
        >
          <button
            type="button"
            onClick={onMinimize}
            aria-label={t.minimizeWindow}
            title={t.minimize}
            className="ecs-btn-anim flex h-full w-[42px] items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <Minus className="h-[14px] w-[14px]" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={onToggleMaximize}
            aria-label={isMaximized ? t.restoreWindow : t.maximizeWindow}
            title={isMaximized ? t.restore : t.maximize}
            className="ecs-btn-anim flex h-full w-[42px] items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            {isMaximized ? (
              <Copy className="h-[11.5px] w-[11.5px] rotate-90" strokeWidth={1.5} />
            ) : (
              <Square className="h-[11px] w-[11px]" strokeWidth={1.5} />
            )}
          </button>
          <button
            type="button"
            onClick={onCloseWindow}
            aria-label={t.closeWindow}
            title={t.close}
            className="ecs-btn-anim flex h-full w-[44px] items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--accent)] hover:text-white"
          >
            <X className="h-[14.5px] w-[14.5px]" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );
}
