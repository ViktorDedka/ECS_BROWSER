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
      className="relative flex h-full shrink-0 flex-col border-r border-[rgba(244,236,220,0.1)] bg-[#0D0708] select-none"
    >
      {/* Full-screen pointer shield while dragging so <webview> never swallows pointer events */}
      {isResizing && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[999] cursor-col-resize bg-transparent"
        />
      )}

      {/* Header */}
      {isCollapsed ? (
        <div className="flex shrink-0 flex-col items-center gap-1.5 border-b border-[rgba(244,236,220,0.08)] py-2">
          <button
            type="button"
            onClick={onToggleBookmarkTree}
            aria-label={t.bookmarkFolders}
            aria-expanded={bookmarkTreeOpen}
            title={t.bookmarkFolders}
            data-testid="vertical-folders-btn"
            className={`ecs-btn-anim ecs-folder-nudge pixel-btn-sm flex h-[28px] w-[36px] items-center justify-center border ${
              bookmarkTreeOpen
                ? 'border-[#FF3B2F] bg-[#B00203] text-[#F4ECDC]'
                : 'border-[#2A2522] bg-[#1A1715] text-[#CFC6B4] hover:border-[#B00203] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]'
            }`}
          >
            <Folder className="h-[13.5px] w-[13.5px]" strokeWidth={2.1} />
          </button>
          <button
            type="button"
            onClick={onSwitchToHorizontal}
            aria-label={t.switchToHorizontalTabs}
            title={t.horizontalTabs}
            className="ecs-btn-anim ecs-icon-pop pixel-btn-sm flex h-[26px] w-[36px] items-center justify-center text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]"
          >
            <PanelTop className="h-[13.5px] w-[13.5px]" strokeWidth={2} />
          </button>
        </div>
      ) : (
        <div className="flex h-[38px] shrink-0 items-center justify-between gap-1 border-b border-[rgba(244,236,220,0.08)] px-2.5">
          <div className="flex min-w-0 items-center gap-1.5 overflow-hidden">
            <span className="truncate font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#8C8478]">
              {t.tabsShort}
            </span>
            <span className="shrink-0 font-mono text-[10.5px] font-bold tabular-nums text-[#F4ECDC]">
              {tabs.length}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onToggleBookmarkTree}
              aria-label={t.bookmarkFolders}
              aria-expanded={bookmarkTreeOpen}
              title={t.bookmarkFolders}
              data-testid="vertical-folders-btn"
              className={`ecs-btn-anim ecs-folder-nudge pixel-btn-sm flex h-[24px] w-[24px] items-center justify-center border ${
                bookmarkTreeOpen
                  ? 'border-[#FF3B2F] bg-[#B00203] text-[#F4ECDC]'
                  : 'border-[#2A2522] bg-[#1A1715] text-[#CFC6B4] hover:border-[#B00203] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]'
              }`}
            >
              <Folder className="h-[13px] w-[13px]" strokeWidth={2.1} />
            </button>
            <button
              type="button"
              onClick={onNewTab}
              aria-label={t.newTab}
              title={`${t.newTab} (Ctrl+T)`}
              data-testid="vertical-new-tab-header-btn"
              className="ecs-btn-anim ecs-plus-spin pixel-btn-sm flex h-[24px] w-[24px] items-center justify-center border border-[#2A2522] bg-[#1A1715] text-[#F4ECDC] hover:border-[#B00203] hover:bg-[#B00203] hover:text-[#F4ECDC]"
            >
              <Plus className="h-[13.5px] w-[13.5px]" strokeWidth={2.4} />
            </button>
            <button
              type="button"
              onClick={onSwitchToHorizontal}
              aria-label={t.switchToHorizontalTabs}
              title={t.horizontalTabs}
              className="ecs-btn-anim ecs-icon-pop pixel-btn-sm flex h-[24px] w-[24px] items-center justify-center text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]"
            >
              <PanelTop className="h-[13.5px] w-[13.5px]" strokeWidth={2} />
            </button>
          </div>
        </div>
      )}

      {/* Pinned tabs */}
      {pinnedTabs.length > 0 && (
        <div
          className={`flex shrink-0 border-b border-[rgba(244,236,220,0.12)] ${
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
                className={`ecs-btn-anim ecs-icon-pop pixel-btn-sm relative flex h-[34px] items-center justify-center border ${
                  isCollapsed ? 'w-[36px]' : 'w-[38px]'
                } ${
                  isDragSplit
                    ? 'border-[#FF3B2F] bg-[rgb(79,18,32)] text-[#F4ECDC]'
                    : isActive
                      ? 'border-[#B00203] bg-[#0F0D0C] text-[#F4ECDC]'
                      : isSplitMember
                        ? 'border-[#B00203]/70 bg-[#1A1715] text-[#CFC6B4] hover:bg-[rgb(79,18,32)]'
                        : 'border-[#2A2522] bg-[#1A1715] text-[#CFC6B4] hover:border-[#4A403A] hover:bg-[rgb(79,18,32)]'
                }`}
              >
                {isDragSplit && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[rgb(79,18,32)]/95"
                  >
                    <Columns2 className="h-3.5 w-3.5 text-[#FF3B2F]" strokeWidth={2.2} />
                  </span>
                )}
                {isActive && !isDragSplit && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#B00203]"
                  />
                )}
                {tab.isLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FF3B2F]" strokeWidth={2.2} />
                ) : (
                  <FaviconIcon
                    favicon={tab.favicon}
                    faviconUrl={tab.faviconUrl}
                    className={`h-[14px] w-[14px] ${isSleeping ? 'opacity-45' : ''}`}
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
        className={`pixel-scroll flex-1 overflow-y-auto ${
          isCollapsed ? 'flex flex-col items-center gap-2 py-2.5' : 'space-y-1 p-2'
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
                    className="pointer-events-none absolute inset-x-[-2px] top-[-4px] z-30 h-[2px] bg-[#F2C811]"
                  />
                )}
                {isDragAfter && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-[-2px] bottom-[-4px] z-30 h-[2px] bg-[#F2C811]"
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
                  className={`ecs-btn-anim relative flex h-[36px] w-[36px] items-center justify-center border ${
                    isDragSplit
                      ? 'border-[#FF3B2F] bg-[rgb(79,18,32)] text-[#F4ECDC]'
                      : isActive
                        ? 'border-[#B00203] bg-[#0F0D0C] text-[#F4ECDC] shadow-[0_0_0_1px_rgba(176,2,3,0.45)]'
                        : isSplitMember
                          ? 'border-[#B00203]/70 bg-[#1A1715] text-[#CFC6B4] hover:bg-[rgb(79,18,32)]'
                          : 'border-[#2A2522] bg-[#141010] text-[#CFC6B4] hover:border-[#4A403A] hover:bg-[rgb(79,18,32)]/85 hover:text-[#F4ECDC]'
                  }`}
                >
                  {isActive && !isDragSplit && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 w-[2px] bg-[#FF3B2F]"
                    />
                  )}
                  {isDragSplit && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[rgb(79,18,32)]/95"
                    >
                      <Columns2 className="h-3.5 w-3.5 text-[#FF3B2F]" strokeWidth={2.2} />
                    </span>
                  )}
                  <span
                    className={`flex h-4 w-4 items-center justify-center ${
                      isSleeping ? 'opacity-45' : 'opacity-100'
                    }`}
                  >
                    {tab.isLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FF3B2F]" strokeWidth={2.2} />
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
                  className="pointer-events-none absolute -left-[5px] -top-[5px] z-20 flex h-[16px] w-[16px] items-center justify-center border border-[#4A403A] bg-[#0D0708] text-[#F4ECDC] opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100 hover:border-[#B00203] hover:bg-[#B00203]"
                >
                  <X className="h-[9.5px] w-[9.5px]" strokeWidth={2.6} />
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
                    className={`absolute -bottom-[4px] -right-[4px] z-20 flex h-[14px] w-[14px] items-center justify-center border border-[#2A2522] bg-[#0D0708] hover:border-[#B00203] hover:bg-[#B00203] hover:text-[#F4ECDC] ${
                      tab.muted ? 'text-[#8C8478]' : 'text-[#FF3B2F]'
                    }`}
                  >
                    {tab.muted ? (
                      <VolumeX className="h-[8.5px] w-[8.5px]" strokeWidth={2.2} />
                    ) : (
                      <Volume2 className="h-[8.5px] w-[8.5px]" strokeWidth={2.2} />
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
              className={`ecs-row-anim group relative flex h-[36px] items-center rounded-[6px] border ${
                isDragSplit
                  ? 'border-[#FF3B2F] bg-[rgb(79,18,32)] text-[#F4ECDC]'
                  : isActive
                    ? 'border-[#B00203] bg-[#0F0D0C] text-[#F4ECDC]'
                    : isSplitMember
                      ? 'border-[#B00203]/65 bg-[#0F0D0C]/70 text-[#CFC6B4] hover:bg-[rgb(79,18,32)]/80 hover:text-[#F4ECDC]'
                      : 'border-transparent text-[#CFC6B4] hover:border-[#2A2522] hover:bg-[rgb(79,18,32)]/80 hover:text-[#F4ECDC]'
              }`}
            >
              {isDragBefore && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-[-1px] z-30 h-[2px] bg-[#F2C811]"
                />
              )}
              {isDragAfter && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-[-1px] z-30 h-[2px] bg-[#F2C811]"
                />
              )}
              {isDragSplit && (
                <span
                  aria-hidden="true"
                  data-testid={`vertical-tab-split-drop-hint-${tab.id}`}
                  className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center gap-1.5 rounded-[5px] bg-[rgb(79,18,32)]/95 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#F4ECDC]"
                >
                  <Columns2 className="h-3.5 w-3.5 text-[#FF3B2F]" strokeWidth={2.2} />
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
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FF3B2F]" strokeWidth={2.2} />
                  ) : (
                    <FaviconIcon
                      favicon={tab.favicon}
                      faviconUrl={tab.faviconUrl}
                      className="h-[14px] w-[14px]"
                    />
                  )}
                </span>
                <span
                  className={`min-w-0 flex-1 truncate font-mono text-[11.5px] leading-none ${
                    isActive
                      ? 'font-bold text-[#F4ECDC]'
                      : isSleeping
                        ? 'font-normal text-[#8C8478] group-hover:text-[#CFC6B4]'
                        : 'font-normal text-[#CFC6B4] group-hover:text-[#F4ECDC]'
                  }`}
                >
                  {tabTitle}
                </span>
                {isSleeping && (
                  <Moon
                    aria-hidden="true"
                    data-testid={`vertical-tab-sleep-icon-${tab.id}`}
                    className="h-3 w-3 shrink-0 text-[#8C8478] group-hover:hidden"
                    strokeWidth={2}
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
                  className={`ecs-btn-anim ecs-icon-pop absolute right-[26px] top-1/2 -translate-y-1/2 flex h-[20px] w-[20px] items-center justify-center hover:bg-[#B00203] hover:text-[#F4ECDC] ${
                    tab.muted ? 'text-[#8C8478]' : 'text-[#FF3B2F]'
                  }`}
                >
                  {tab.muted ? (
                    <VolumeX className="h-3 w-3" strokeWidth={2.1} />
                  ) : (
                    <Volume2 className="h-3 w-3" strokeWidth={2.1} />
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
                className={`ecs-btn-anim ecs-x-spin absolute right-[5px] top-1/2 -translate-y-1/2 flex h-[20px] w-[20px] items-center justify-center hover:bg-[#B00203] hover:text-[#F4ECDC] ${
                  isActive
                    ? 'text-[#8C8478] opacity-100'
                    : 'pointer-events-none text-[#8C8478] opacity-0 group-hover:pointer-events-auto group-hover:opacity-100'
                }`}
              >
                <X className="h-[11.5px] w-[11.5px]" strokeWidth={2.4} />
              </button>
            </div>
          );
        })}

        {/* Inline New Tab button directly below the last tab */}
        {isCollapsed ? (
          <button
            type="button"
            onClick={onNewTab}
            aria-label={t.newTab}
            title={`${t.newTab} (Ctrl+T)`}
            data-testid="vertical-new-tab-inline-btn"
            className="ecs-btn-anim ecs-plus-spin mt-0.5 flex h-[36px] w-[36px] shrink-0 items-center justify-center border border-[#2A2522] bg-[#1A1715] text-[#F4ECDC] hover:border-[#B00203] hover:bg-[#B00203] hover:text-[#F4ECDC]"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} />
          </button>
        ) : (
          <button
            type="button"
            onClick={onNewTab}
            aria-label={t.newTab}
            title={`${t.newTab} (Ctrl+T)`}
            data-testid="vertical-new-tab-inline-btn"
            className="ecs-btn-anim group pixel-btn mt-1.5 flex h-[34px] w-full items-center justify-between gap-2 bg-[#F4ECDC] px-2.5 font-mono text-[11.5px] font-bold text-[#070606] hover:bg-[rgb(106,21,38)] hover:text-[#F4ECDC]"
          >
            <span className="flex min-w-0 items-center gap-2">
              <Plus className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 ease-out group-hover:rotate-90 group-hover:scale-110" strokeWidth={2.6} />
              <span className="truncate">{t.newTab}</span>
            </span>
            {showNewTabShortcut && <span className="shrink-0 text-[10px] opacity-75">Ctrl+T</span>}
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
          className={`pointer-events-none absolute inset-y-0 left-[3px] w-[2px] transition-colors ${
            isResizing
              ? 'bg-[#FF3B2F]'
              : 'bg-transparent group-hover/resizer:bg-[#B00203] group-focus-visible/resizer:bg-[#FF3B2F]'
          }`}
        />
      </div>
    </aside>
  );
}
