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

function parseCssColor(raw: string, fallback: [number, number, number]): [number, number, number] {
  const value = raw.trim();
  if (value.startsWith('#')) {
    const hex = value.slice(1);
    if (hex.length === 3) {
      return [
        parseInt(hex[0] + hex[0], 16),
        parseInt(hex[1] + hex[1], 16),
        parseInt(hex[2] + hex[2], 16),
      ];
    }
    if (hex.length === 6) {
      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
      ];
    }
  }
  const rgbMatch = value.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbMatch) {
    return [Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])];
  }
  return fallback;
}

/**
 * Low-res 52x2 pixelated canvas stretching across Row 1 for subtle
 * slow-shimmering CRT interference stripes matched to the active theme.
 */
function HeaderNoiseCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 52;
    const h = 2;
    const root = document.documentElement;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let baseColor: [number, number, number] = [13, 7, 8];
    let peakColor: [number, number, number] = [57, 12, 17];
    let effectsEnabled = true;
    let reduceMotion = prefersReduced;

    const syncTheme = () => {
      const styles = window.getComputedStyle(root);
      baseColor = parseCssColor(styles.getPropertyValue('--bg-chrome'), [13, 7, 8]);
      const accent = parseCssColor(styles.getPropertyValue('--blood'), [176, 2, 3]);
      peakColor = [
        Math.round(baseColor[0] * 0.74 + accent[0] * 0.26),
        Math.round(baseColor[1] * 0.74 + accent[1] * 0.26),
        Math.round(baseColor[2] * 0.74 + accent[2] * 0.26),
      ];
      effectsEnabled = root.dataset.crtEffects !== 'false';
      reduceMotion = prefersReduced || root.dataset.reduceMotion === 'true';
    };

    const drawFrame = (t: number) => {
      if (!effectsEnabled) {
        ctx.clearRect(0, 0, w, h);
        return;
      }
      for (let x = 0; x < w; x++) {
        for (let y = 0; y < h; y++) {
          const wave =
            Math.sin(x * 0.42 + t * 0.0009 + y * 1.7) * 0.5 +
            Math.sin(x * 1.13 - t * 0.0006 + y * 0.8) * 0.5;
          const intensity = Math.max(0, (wave + 1) * 0.5);
          const r = Math.round(baseColor[0] + (peakColor[0] - baseColor[0]) * intensity);
          const g = Math.round(baseColor[1] + (peakColor[1] - baseColor[1]) * intensity);
          const b = Math.round(baseColor[2] + (peakColor[2] - baseColor[2]) * intensity);
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    };

    syncTheme();
    drawFrame(0);

    let rafId = 0;
    let lastDraw = 0;
    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
    const startLoop = () => {
      if (rafId || reduceMotion || !effectsEnabled) return;
      const loop = (now: number) => {
        if (now - lastDraw >= 110) {
          drawFrame(now);
          lastDraw = now;
        }
        rafId = window.requestAnimationFrame(loop);
      };
      rafId = window.requestAnimationFrame(loop);
    };

    const observer = new MutationObserver(() => {
      syncTheme();
      drawFrame(lastDraw);
      if (reduceMotion || !effectsEnabled) {
        stopLoop();
      } else {
        startLoop();
      }
    });
    observer.observe(root, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-crt-effects', 'data-reduce-motion', 'style'],
    });

    startLoop();
    return () => {
      observer.disconnect();
      stopLoop();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={52}
      height={2}
      aria-hidden="true"
      style={{ imageRendering: 'pixelated' }}
      className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
    />
  );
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
      className="relative flex h-[42px] w-full items-end overflow-hidden border-b border-[rgba(244,236,220,0.08)] bg-[#0D0708] select-none"
    >
      <HeaderNoiseCanvas />

      {/* Left pixel-terminal brand lockup */}
      <div className="relative z-10 flex h-[34px] shrink-0 items-center pl-2.5 pr-2">
        <button
          type="button"
          onClick={() => onTogglePopover(activePopover === 'about' ? null : 'about')}
          aria-label={t.aboutEcsShell}
          aria-expanded={activePopover === 'about'}
          className={`pixel-btn-sm flex h-[28px] items-center gap-1.5 px-2.5 transition-colors whitespace-nowrap shrink-0 ${
            activePopover === 'about'
              ? 'bg-[rgb(79,18,32)] text-[#F4ECDC]'
              : 'text-[#F4ECDC] hover:bg-[rgb(79,18,32)]'
          }`}
        >
          <span
            className="font-pixel text-[11px] uppercase leading-none tracking-[0.04em]"
            style={{ textShadow: '2px 2px 0 var(--blood)' }}
          >
            ECS
          </span>
          <span
            aria-hidden="true"
            className="inline-flex h-[10px] w-[10px] shrink-0 items-center justify-center rounded-full bg-[#B00203] font-mono text-[6.5px] font-bold leading-none text-[#F4ECDC]"
          >
            ®
          </span>
        </button>
        <div
          className="ml-2 h-[16px] w-px bg-[rgba(244,236,220,0.14)]"
          aria-hidden="true"
        />
      </div>

      {/* Sharp terminal tab strip */}
      <div
        ref={tabListRef}
        role="tablist"
        aria-label={t.browserTabs}
        className="relative z-10 flex h-full min-w-0 flex-1 items-end overflow-x-auto no-scrollbar pl-1"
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
              className={`group relative flex h-[34px] items-center transition-colors duration-100 ${
                tab.pinned
                  ? 'w-[40px] shrink-0 justify-center mr-1'
                  : isActive
                    ? 'min-w-[164px] max-w-[278px] flex-[1.38]'
                    : 'min-w-[104px] max-w-[208px] flex-1'
              } ${
                isDragSplit
                  ? 'z-30 border border-[#FF3B2F] bg-[rgb(79,18,32)] text-[#F4ECDC]'
                  : isActive
                    ? 'z-20 border-l border-r border-t border-[#2A2522] bg-[#0F0D0C] text-[#F4ECDC] -mb-px h-[35px]'
                    : 'z-10 border-t border-transparent text-[#CFC6B4] hover:bg-[rgb(79,18,32)]/85 hover:text-[#F4ECDC]'
              }`}
            >
              {/* Reorder edge indicator */}
              {isDragBefore && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-[-1px] z-30 w-[2px] bg-[#F2C811]"
                />
              )}
              {isDragAfter && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-[-1px] z-30 w-[2px] bg-[#F2C811]"
                />
              )}

              {/* Split-pair center drop indicator */}
              {isDragSplit && (
                <span
                  aria-hidden="true"
                  data-testid={`tab-split-drop-hint-${tab.id}`}
                  className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center gap-1.5 bg-[rgb(79,18,32)]/95 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#F4ECDC]"
                >
                  <Columns2 className="h-3.5 w-3.5 text-[#FF3B2F]" strokeWidth={2.2} />
                  {!tab.pinned && <span>{t.splitShort}</span>}
                </span>
              )}

              {/* Razor-sharp crimson accent rail across the top edge of active tab */}
              {isActive && !isDragSplit && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-[-1px] top-[-1px] h-[2px] bg-[#B00203]"
                />
              )}

              {/* Subtle crimson bar marking Split View partner tab */}
              {isSplitMember && !isActive && !isDragSplit && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#B00203]/75"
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
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FF3B2F]" strokeWidth={2.2} />
                  ) : (
                    <FaviconIcon
                      favicon={tab.favicon}
                      faviconUrl={tab.faviconUrl}
                      className="h-[13.5px] w-[13.5px]"
                    />
                  )}
                </span>

                {!tab.pinned && (
                  <span
                    className={`min-w-0 flex-1 truncate text-left font-mono text-[11.5px] tracking-[0.01em] leading-none ${
                      isActive
                        ? 'font-bold text-[#F4ECDC]'
                        : isSleeping
                          ? 'font-normal text-[#8C8478] group-hover:text-[#CFC6B4]'
                          : 'font-normal text-[#CFC6B4] group-hover:text-[#F4ECDC]'
                    }`}
                  >
                    {tabTitle}
                  </span>
                )}

                {!tab.pinned && isSleeping && (
                  <Moon
                    aria-hidden="true"
                    data-testid={`tab-sleep-icon-${tab.id}`}
                    className="h-3 w-3 shrink-0 text-[#8C8478] group-hover:hidden"
                    strokeWidth={2}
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
                  className={`ecs-btn-anim ecs-icon-pop absolute top-1/2 -translate-y-1/2 flex h-[20px] w-[20px] shrink-0 items-center justify-center hover:bg-[#B00203] hover:text-[#F4ECDC] ${
                    isActive ? 'right-[25px]' : 'right-[6px] group-hover:right-[25px]'
                  } ${tab.muted ? 'text-[#8C8478]' : 'text-[#FF3B2F]'}`}
                >
                  {tab.muted ? (
                    <VolumeX className="h-3 w-3" strokeWidth={2.1} />
                  ) : (
                    <Volume2 className="h-3 w-3" strokeWidth={2.1} />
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
                  className={`ecs-btn-anim ecs-x-spin absolute right-[4px] top-1/2 -translate-y-1/2 flex h-[20px] w-[20px] shrink-0 items-center justify-center hover:bg-[#B00203] hover:text-[#F4ECDC] ${
                    isActive
                      ? 'text-[#8C8478] opacity-100'
                      : 'pointer-events-none text-[#8C8478] opacity-0 group-hover:pointer-events-auto group-hover:opacity-100'
                  }`}
                >
                  <X className="h-[11.5px] w-[11.5px]" strokeWidth={2.4} />
                </button>
              )}

              {/* Hairline divider between recessed inactive tabs */}
              {showRightDivider && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-0 top-1/2 h-[14px] w-px -translate-y-1/2 bg-[rgba(244,236,220,0.1)]"
                />
              )}
            </div>
          );
        })}

        {/* New tab (+) pixel button */}
        <div className="flex h-[34px] shrink-0 items-center pl-2 pr-2">
          <button
            type="button"
            onClick={onNewTab}
            aria-label={t.newTab}
            title={`${t.newTab} (Ctrl+T)`}
            className="ecs-btn-anim ecs-plus-spin pixel-btn-sm flex h-[24px] w-[24px] items-center justify-center border border-[#2A2522] bg-[#1A1715] text-[#F4ECDC] hover:border-[#B00203] hover:bg-[#B00203]"
          >
            <Plus className="h-[13.5px] w-[13.5px]" strokeWidth={2.4} />
          </button>
        </div>
      </div>

      {/* Right utility: Tab Search + Native Terminal Window Caption Controls */}
      <div className="relative z-10 flex h-full shrink-0 items-end">
        <div className="flex h-[34px] items-center pr-1.5">
          <button
            type="button"
            onClick={() => onTogglePopover(activePopover === 'tabSearch' ? null : 'tabSearch')}
            aria-label={t.searchOpenTabs}
            aria-expanded={activePopover === 'tabSearch'}
            title={`${t.searchOpenTabs} (Ctrl+Shift+A)`}
            className={`ecs-btn-anim pixel-btn-sm flex h-[24px] w-[24px] items-center justify-center ${
              activePopover === 'tabSearch'
                ? 'bg-[#B00203] text-[#F4ECDC]'
                : 'text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]'
            }`}
          >
            <ChevronDown
              className={`h-[13.5px] w-[13.5px] transition-transform duration-200 ease-out ${
                activePopover === 'tabSearch' ? 'rotate-180' : 'rotate-0'
              }`}
              strokeWidth={2.2}
            />
          </button>
        </div>

        {/* Sharp desktop window caption controls */}
        <div
          className="flex h-full items-center border-l border-[rgba(244,236,220,0.08)]"
          role="group"
          aria-label={t.windowControls}
        >
          <button
            type="button"
            onClick={onMinimize}
            aria-label={t.minimizeWindow}
            title={t.minimize}
            className="ecs-btn-anim ecs-icon-pop flex h-full w-[44px] items-center justify-center text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]"
          >
            <Minus className="h-[13px] w-[13px]" strokeWidth={2} />
          </button>
          <button
            type="button"
            onClick={onToggleMaximize}
            aria-label={isMaximized ? t.restoreWindow : t.maximizeWindow}
            title={isMaximized ? t.restore : t.maximize}
            className="ecs-btn-anim ecs-icon-pop flex h-full w-[44px] items-center justify-center text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]"
          >
            {isMaximized ? (
              <Copy className="h-[11px] w-[11px] rotate-90" strokeWidth={2} />
            ) : (
              <Square className="h-[11px] w-[11px]" strokeWidth={2} />
            )}
          </button>
          <button
            type="button"
            onClick={onCloseWindow}
            aria-label={t.closeWindow}
            title={t.close}
            className="ecs-btn-anim ecs-x-spin flex h-full w-[46px] items-center justify-center text-[#CFC6B4] hover:bg-[#B00203] hover:text-[#F4ECDC]"
          >
            <X className="h-[14px] w-[14px]" strokeWidth={2.1} />
          </button>
        </div>
      </div>
    </div>
  );
}
