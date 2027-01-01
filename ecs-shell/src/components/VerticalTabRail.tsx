import React, { useEffect, useRef, useState } from 'react';
import { Columns2, Folder, Loader2, Moon, PanelTop, Plus, Volume2, VolumeX, X } from 'lucide-react';
import type { BrowserTab, LocaleCode } from '../types/browser';
import {
  BOOKMARK_DRAG_MIME,
  TAB_DRAG_MIME,
  VERTICAL_TAB_RAIL_COLLAPSED_WIDTH,
  VERTICAL_TAB_RAIL_DEFAULT_WIDTH,
  VERTICAL_TAB_RAIL_MAX_WIDTH,
  type BookmarkDragPayload,
  type TabDropMode,
  isInternalUrl,
  isVerticalTabRailCollapsed,
  parseBookmarkDragPayload,
  resolveTabDropMode,
  resolveVerticalTabWidth,
} from '../utils/browserState';
import { getShellStrings, localizeTabTitle } from '../utils/i18n';
import { FaviconIcon } from './FaviconIcon';

interface VerticalTabRailProps {
  tabs: BrowserTab[];
  activeTabId: string;
  splitTabIds?: Set<string>;
  bookmarkTreeOpen: boolean;
  locale: LocaleCode;
  width: number;
  onResizeWidth: (nextWidth: number) => void;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onNewTab: () => void;
  onToggleBookmarkTree: () => void;
  onToggleMute: (id: string) => void;
  onReorderTabs: (sourceId: string, targetId: string) => void;
  onSplitTabs: (sourceId: string, targetId: string) => void;
  onSplitBookmark: (bookmark: BookmarkDragPayload, targetId: string) => void;
  onTabContextMenu: (e: React.MouseEvent, tabId: string) => void;
  onSwitchToHorizontal: () => void;
}

export function VerticalTabRail({
  tabs,
  activeTabId,
  splitTabIds,
  bookmarkTreeOpen,
  locale,
  width,
  onResizeWidth,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onToggleBookmarkTree,
  onToggleMute,
  onReorderTabs,
  onSplitTabs,
  onSplitBookmark,
  onTabContextMenu,
  onSwitchToHorizontal,
}: VerticalTabRailProps) {
  const t = getShellStrings(locale);
  const [draggedTabId, setDraggedTabId] = useState<string | null>(null);
  const draggedTabIdRef = useRef<string | null>(null);
  const [dragOverState, setDragOverState] = useState<{ tabId: string; mode: TabDropMode } | null>(
    null,
  );
  const [isResizing, setIsResizing] = useState(false);
  const railRef = useRef<HTMLElement | null>(null);
  const tabListRef = useRef<HTMLDivElement | null>(null);
  const lastExpandedWidthRef = useRef<number>(
    isVerticalTabRailCollapsed(width) ? VERTICAL_TAB_RAIL_DEFAULT_WIDTH : width,
  );

  const isCollapsed = isVerticalTabRailCollapsed(width);
  const showNewTabShortcut = width >= 190;

  useEffect(() => {
    if (!isCollapsed) {
      lastExpandedWidthRef.current = width;
    }
  }, [isCollapsed, width]);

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

  useEffect(() => {
    if (!isResizing) return;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = railRef.current?.getBoundingClientRect();
      const left = rect?.left ?? 0;
      const next = resolveVerticalTabWidth(e.clientX - left);
      onResizeWidth(next);
    };

    const stopResizing = () => {
      setIsResizing(false);
    };

    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', stopResizing);
    window.addEventListener('pointercancel', stopResizing);

    return () => {
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', stopResizing);
      window.removeEventListener('pointercancel', stopResizing);
    };
  }, [isResizing, onResizeWidth]);

  const handleToggleCollapse = () => {
    if (isCollapsed) {
      onResizeWidth(resolveVerticalTabWidth(lastExpandedWidthRef.current || VERTICAL_TAB_RAIL_DEFAULT_WIDTH));
    } else {
      onResizeWidth(VERTICAL_TAB_RAIL_COLLAPSED_WIDTH);
    }
  };

  const handleResizerKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (!isCollapsed) {
        onResizeWidth(resolveVerticalTabWidth(width - 20));
      }
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      onResizeWidth(
        isCollapsed ? resolveVerticalTabWidth(lastExpandedWidthRef.current) : resolveVerticalTabWidth(width + 20),
      );
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleToggleCollapse();
    }
  };

  const pinnedTabs = tabs.filter((tab) => tab.pinned);
  const regularTabs = tabs.filter((tab) => !tab.pinned);

  return (
    <aside
      ref={railRef}
      data-testid="vertical-tab-rail"
      data-collapsed={isCollapsed ? 'true' : 'false'}
      aria-label={t.verticalTabs}
      style={{ width }}
      className="relative flex h-full shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-chrome)] select-none"
    >
      {/* Full-screen pointer shield while dragging so <webview> never swallows pointer events */}
      {isResizing && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[999] cursor-col-resize bg-transparent"
        />
      )}

      {/* Header — clean label without counter or duplicate + button */}
      {isCollapsed ? (
        <div className="flex shrink-0 flex-col items-center gap-1 border-b border-[var(--border-subtle)] py-2">
          <button
            type="button"
            onClick={onToggleBookmarkTree}
            aria-label={t.bookmarkFolders}
            aria-expanded={bookmarkTreeOpen}
            title={t.bookmarkFolders}
            data-testid="vertical-folders-btn"
            className={`ecs-btn-anim flex h-[30px] w-[36px] items-center justify-center rounded-[7px] ${
              bookmarkTreeOpen
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Folder className="h-[15px] w-[15px]" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={onSwitchToHorizontal}
            aria-label={t.switchToHorizontalTabs}
            title={t.horizontalTabs}
            className="ecs-btn-anim flex h-[28px] w-[36px] items-center justify-center rounded-[7px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <PanelTop className="h-[14.5px] w-[14.5px]" strokeWidth={1.5} />
          </button>
        </div>
      ) : (
        <div className="flex h-[38px] shrink-0 items-center justify-between gap-1 border-b border-[var(--border-subtle)] px-3">
          <span className="truncate text-[12px] font-medium text-[var(--text-secondary)]">
            {t.tabsShort}
          </span>
          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={onToggleBookmarkTree}
              aria-label={t.bookmarkFolders}
              aria-expanded={bookmarkTreeOpen}
              title={t.bookmarkFolders}
              data-testid="vertical-folders-btn"
              className={`ecs-btn-anim flex h-[26px] w-[26px] items-center justify-center rounded-[6px] ${
                bookmarkTreeOpen
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Folder className="h-[14px] w-[14px]" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={onSwitchToHorizontal}
              aria-label={t.switchToHorizontalTabs}
              title={t.horizontalTabs}
              className="ecs-btn-anim flex h-[26px] w-[26px] items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <PanelTop className="h-[14px] w-[14px]" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      )}

      {/* Pinned tabs */}
      {pinnedTabs.length > 0 && (
        <div
          className={`flex shrink-0 border-b border-[var(--border-subtle)] ${
            isCollapsed ? 'flex-col items-center gap-1.5 py-2' : 'flex-wrap gap-1.5 p-2'
          }`}
        >
          {pinnedTabs.map((tab) => {
            const isActive = tab.id === activeTabId;
            const isSplitMember = splitTabIds?.has(tab.id) ?? false;
            const isSleeping = Boolean(tab.sleeping);
            const isDragSplit =
              dragOverState?.tabId === tab.id && dragOverState.mode === 'split';
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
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
                  setDragOverState((prev) =>
                    prev?.tabId === tab.id && prev.mode === 'split'
                      ? prev
                      : { tabId: tab.id, mode: 'split' },
                  );
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    setDragOverState((prev) => (prev?.tabId === tab.id ? null : prev));
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const bookmark = parseBookmarkDragPayload(e.dataTransfer.getData(BOOKMARK_DRAG_MIME));
                  if (bookmark) {
                    onSplitBookmark(bookmark, tab.id);
                  } else {
                    const sourceId = draggedTabIdRef.current || draggedTabId || e.dataTransfer.getData('text/plain');
                    if (sourceId && sourceId !== tab.id) {
                      onSplitTabs(sourceId, tab.id);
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
                aria-selected={isActive}
                aria-label={`${localizeTabTitle(tab, locale)}${t.pinnedSuffix}${isSleeping ? t.sleepingSuffix : ''}`}
                title={`${localizeTabTitle(tab, locale)}${isSleeping ? ` — ${t.sleepingLabel}` : ''}`}
                onClick={() => onSelectTab(tab.id)}
                onContextMenu={(e) => onTabContextMenu(e, tab.id)}
                className={`ecs-btn-anim relative flex h-[34px] items-center justify-center rounded-[7px] ${
                  isCollapsed ? 'w-[36px]' : 'w-[38px]'
                } ${
                  isDragSplit
                    ? 'border border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                    : isActive
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                      : isSplitMember
                        ? 'bg-[var(--bg-surface)]/50 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isDragSplit && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-[7px] bg-[var(--accent-soft)]"
                  >
                    <Columns2 className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.6} />
                  </span>
                )}
                {isActive && !isDragSplit && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-[7px] left-0 w-[2px] rounded-full bg-[var(--accent)]"
                  />
                )}
                {tab.isLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" strokeWidth={1.7} />
                ) : (
                  <FaviconIcon
                    favicon={tab.favicon}
                    faviconUrl={tab.faviconUrl}
                    className={`h-[15px] w-[15px] ${isSleeping ? 'opacity-45' : ''}`}
                  />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Vertical regular tab list */}
      <div
        ref={tabListRef}
        role="tablist"
        aria-orientation="vertical"
        aria-label={t.openTabs}
        className={`ecs-scroll flex-1 overflow-y-auto ${
          isCollapsed ? 'flex flex-col items-center gap-1.5 py-2.5' : 'space-y-0.5 p-2'
        }`}
      >
        {regularTabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          const isSplitMember = splitTabIds?.has(tab.id) ?? false;
          const isSleeping = Boolean(tab.sleeping);
          const dropMode =
            dragOverState?.tabId === tab.id ? dragOverState.mode : null;
          const isDragSplit = dropMode === 'split';
          const isDragBefore = dropMode === 'before';
          const isDragAfter = dropMode === 'after';
          const hasAudioIcon = tab.audible || tab.muted;
          const tabTitle = localizeTabTitle(tab, locale);

          if (isCollapsed) {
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
                  const mode = resolveTabDropMode(e.clientY - rect.top, rect.height, isBookmark);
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
                  const bookmark = parseBookmarkDragPayload(e.dataTransfer.getData(BOOKMARK_DRAG_MIME));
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
                    const mode = resolveTabDropMode(e.clientY - rect.top, rect.height, false);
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
                onContextMenu={(e) => onTabContextMenu(e, tab.id)}
                className="group relative flex h-[36px] w-[36px] shrink-0 items-center justify-center"
              >
                {isDragBefore && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-[-2px] top-[-3px] z-30 h-[2px] rounded-full bg-[var(--accent)]"
                  />
                )}
                {isDragAfter && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-[-2px] bottom-[-3px] z-30 h-[2px] rounded-full bg-[var(--accent)]"
                  />
                )}

                <button
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`${tabTitle}${isSleeping ? t.sleepingSuffix : ''}`}
                  title={`${tabTitle}${isSleeping ? ` — ${t.sleepingLabel}` : ''}`}
                  onClick={() => onSelectTab(tab.id)}
                  onMouseDown={(e) => {
                    if (e.button === 1) {
                      e.preventDefault();
                      onCloseTab(tab.id);
                    }
                  }}
                  className={`ecs-btn-anim relative flex h-[36px] w-[36px] items-center justify-center rounded-[7px] ${
                    isDragSplit
                      ? 'border border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : isActive
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                        : isSplitMember
                          ? 'bg-[var(--bg-surface)]/50 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {isActive && !isDragSplit && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-[7px] left-0 w-[2px] rounded-full bg-[var(--accent)]"
                    />
                  )}
                  {isDragSplit && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-[7px] bg-[var(--accent-soft)]"
                    >
                      <Columns2 className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.6} />
                    </span>
                  )}
                  <span
                    className={`flex h-4 w-4 items-center justify-center ${
                      isSleeping ? 'opacity-45' : 'opacity-100'
                    }`}
                  >
                    {tab.isLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" strokeWidth={1.7} />
                    ) : (
                      <FaviconIcon
                        favicon={tab.favicon}
                        faviconUrl={tab.faviconUrl}
                        className="h-[15px] w-[15px]"
                      />
                    )}
                  </span>
                </button>

                {/* Small Firefox-style close × badge on hover (top-left of icon) */}
                <button
                  type="button"
                  data-testid={`vertical-compact-close-${tab.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab(tab.id);
                  }}
                  aria-label={`${t.closeTab}: ${tabTitle}`}
                  title={`${t.closeTab} (Ctrl+W)`}
                  className="pointer-events-none absolute -left-[4px] -top-[4px] z-20 flex h-[16px] w-[16px] items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-popover)] text-[var(--text-secondary)] opacity-0 transition-opacity duration-150 group-hover:pointer-events-auto group-hover:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-[9.5px] w-[9.5px]" strokeWidth={2} />
                </button>

                {hasAudioIcon && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleMute(tab.id);
                    }}
                    aria-label={tab.muted ? `${t.unmuteTab}: ${tabTitle}` : `${t.muteTab}: ${tabTitle}`}
                    title={tab.muted ? t.unmuteTab : t.muteTab}
                    className={`absolute -bottom-[3px] -right-[3px] z-20 flex h-[15px] w-[15px] items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-popover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] ${
                      tab.muted ? 'text-[var(--text-muted)]' : 'text-[var(--accent)]'
                    }`}
                  >
                    {tab.muted ? (
                      <VolumeX className="h-[9px] w-[9px]" strokeWidth={1.7} />
                    ) : (
                      <Volume2 className="h-[9px] w-[9px]" strokeWidth={1.7} />
                    )}
                  </button>
                )}
              </div>
            );
          }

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
                const mode = resolveTabDropMode(e.clientY - rect.top, rect.height, isBookmark);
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
                const bookmark = parseBookmarkDragPayload(e.dataTransfer.getData(BOOKMARK_DRAG_MIME));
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
                  const mode = resolveTabDropMode(e.clientY - rect.top, rect.height, false);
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
              onContextMenu={(e) => onTabContextMenu(e, tab.id)}
              className={`ecs-row-anim group relative flex h-[34px] items-center rounded-[7px] ${
                isDragSplit
                  ? 'border border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                  : isActive
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    : isSplitMember
                      ? 'bg-[var(--bg-surface)]/50 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
              }`}
            >
              {/* Thin 2px vertical accent rail on active tab */}
              {isActive && !isDragSplit && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-[7px] left-0 w-[2px] rounded-full bg-[var(--accent)]"
                />
              )}

              {isDragBefore && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-1 top-[-1px] z-30 h-[2px] rounded-full bg-[var(--accent)]"
                />
              )}
              {isDragAfter && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-1 bottom-[-1px] z-30 h-[2px] rounded-full bg-[var(--accent)]"
                />
              )}
              {isDragSplit && (
                <span
                  aria-hidden="true"
                  data-testid={`vertical-tab-split-drop-hint-${tab.id}`}
                  className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center gap-1.5 rounded-[7px] bg-[var(--accent-soft)] text-[11.5px] font-medium text-[var(--text-primary)]"
                >
                  <Columns2 className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.6} />
                  <span>{t.splitDropLabel}</span>
                </span>
              )}
              <button
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`${tabTitle}${isSleeping ? t.sleepingSuffix : ''}`}
                title={`${tabTitle}${isSleeping ? ` — ${t.sleepingLabel}` : ''}`}
                onClick={() => onSelectTab(tab.id)}
                onMouseDown={(e) => {
                  if (e.button === 1) {
                    e.preventDefault();
                    onCloseTab(tab.id);
                  }
                }}
                className={`flex h-full min-w-0 flex-1 items-center gap-2.5 pl-2.5 text-left ${
                  hasAudioIcon ? 'pr-12' : 'pr-7'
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
                      className="h-[14.5px] w-[14.5px]"
                    />
                  )}
                </span>
                <span
                  className={`min-w-0 flex-1 truncate text-[13px] leading-none ${
                    isActive
                      ? 'font-medium text-[var(--text-primary)]'
                      : isSleeping
                        ? 'font-normal text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]'
                        : 'font-normal text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tabTitle}
                </span>
                {isSleeping && (
                  <Moon
                    aria-hidden="true"
                    data-testid={`vertical-tab-sleep-icon-${tab.id}`}
                    className="h-3 w-3 shrink-0 text-[var(--text-muted)] group-hover:hidden"
                    strokeWidth={1.5}
                  />
                )}
              </button>

              {hasAudioIcon && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleMute(tab.id);
                  }}
                  aria-label={tab.muted ? `${t.unmuteTab}: ${tabTitle}` : `${t.muteTab}: ${tabTitle}`}
                  title={tab.muted ? t.unmuteTab : t.muteTab}
                  className={`ecs-btn-anim absolute right-[25px] top-1/2 -translate-y-1/2 flex h-[20px] w-[20px] items-center justify-center rounded-[5px] hover:bg-[var(--bg-hover)] ${
                    tab.muted ? 'text-[var(--text-muted)] hover:text-[var(--text-primary)]' : 'text-[var(--accent)]'
                  }`}
                >
                  {tab.muted ? (
                    <VolumeX className="h-3.5 w-3.5" strokeWidth={1.5} />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseTab(tab.id);
                }}
                aria-label={`${t.closeTab}: ${tabTitle}`}
                title={`${t.closeTab} (Ctrl+W)`}
                className={`ecs-btn-anim absolute right-[5px] top-1/2 -translate-y-1/2 flex h-[20px] w-[20px] items-center justify-center rounded-[5px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] ${
                  isActive
                    ? 'opacity-100'
                    : 'pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100'
                }`}
              >
                <X className="h-[13px] w-[13px]" strokeWidth={1.5} />
              </button>
            </div>
          );
        })}

        {/* Single calm New Tab button directly below the last tab */}
        {isCollapsed ? (
          <button
            type="button"
            onClick={onNewTab}
            aria-label={t.newTab}
            title={`${t.newTab} (Ctrl+T)`}
            data-testid="vertical-new-tab-inline-btn"
            className="ecs-btn-anim mt-0.5 flex h-[34px] w-[36px] shrink-0 items-center justify-center rounded-[7px] bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <Plus className="h-4 w-4" strokeWidth={1.6} />
          </button>
        ) : (
          <button
            type="button"
            onClick={onNewTab}
            aria-label={t.newTab}
            title={`${t.newTab} (Ctrl+T)`}
            data-testid="vertical-new-tab-inline-btn"
            className="ecs-btn-anim mt-1 flex h-[34px] w-full items-center justify-between gap-2 rounded-[7px] bg-transparent px-2.5 text-[13px] font-normal text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Plus className="h-[15px] w-[15px] shrink-0" strokeWidth={1.6} />
              <span className="truncate">{t.newTab}</span>
            </span>
            {showNewTabShortcut && (
              <span className="shrink-0 font-mono text-[11px] text-[var(--text-muted)]">Ctrl+T</span>
            )}
          </button>
        )}
      </div>

      {/* Right-edge interactive resize handle */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label={t.resizeVerticalTabs}
        aria-valuemin={VERTICAL_TAB_RAIL_COLLAPSED_WIDTH}
        aria-valuemax={VERTICAL_TAB_RAIL_MAX_WIDTH}
        aria-valuenow={width}
        tabIndex={0}
        data-testid="vertical-tab-rail-resizer"
        title={t.resizeVerticalTabs}
        onPointerDown={(e) => {
          e.preventDefault();
          setIsResizing(true);
        }}
        onDoubleClick={handleToggleCollapse}
        onKeyDown={handleResizerKeyDown}
        className="group/resizer absolute inset-y-0 -right-[4px] z-30 w-[8px] cursor-col-resize outline-none"
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 left-[3px] w-[2px] transition-colors duration-150 ${
            isResizing
              ? 'bg-[var(--accent)]'
              : 'bg-transparent group-hover/resizer:bg-[var(--border-strong)] group-focus-visible/resizer:bg-[var(--accent)]'
          }`}
        />
      </div>
    </aside>
  );
}
