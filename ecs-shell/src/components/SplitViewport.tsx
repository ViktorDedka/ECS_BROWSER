import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Check, ChevronDown, Moon, X } from 'lucide-react';
import type { BrowserTab, LocaleCode } from '../types/browser';
import { clampSplitRatio } from '../utils/browserState';
import { getShellStrings, localizeTabTitle } from '../utils/i18n';
import { FaviconIcon } from './FaviconIcon';

interface SplitViewportProps {
  leftTab: BrowserTab;
  rightTab: BrowserTab;
  allTabs: BrowserTab[];
  ratio: number;
  activePane: 'left' | 'right';
  locale: LocaleCode;
  onFocusPane: (pane: 'left' | 'right') => void;
  onChangePaneTab: (pane: 'left' | 'right', tabId: string) => void;
  onSwap: () => void;
  onCloseSplit: () => void;
  onResize: (nextRatio: number) => void;
}

/**
 * Renders only the Split View chrome overlay (28px pane header strips + 5px draggable divider)
 * positioned cleanly above the persistent <webview> layer so toggling Split View never
 * reparents or reloads live <webview> elements.
 */
export function SplitViewport({
  leftTab,
  rightTab,
  allTabs,
  ratio,
  activePane,
  locale,
  onFocusPane,
  onChangePaneTab,
  onSwap,
  onCloseSplit,
  onResize,
}: SplitViewportProps) {
  const t = getShellStrings(locale);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [openMenuPane, setOpenMenuPane] = useState<'left' | 'right' | null>(null);
  const menuContainerRefs = useRef<{ left: HTMLDivElement | null; right: HTMLDivElement | null }>({
    left: null,
    right: null,
  });

  useEffect(() => {
    if (!openMenuPane) return;
    const handlePointerDown = (e: MouseEvent) => {
      const activeContainer = menuContainerRefs.current[openMenuPane];
      if (activeContainer && !activeContainer.contains(e.target as Node)) {
        setOpenMenuPane(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpenMenuPane(null);
      }
    };
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [openMenuPane]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;
    const nextRatio = clampSplitRatio((e.clientX - rect.left) / rect.width);
    onResize(nextRatio);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragging) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture already released
      }
      setDragging(false);
    }
  };

  const renderPaneHeader = (pane: 'left' | 'right', tab: BrowserTab) => {
    const isFocused = activePane === pane;
    const isMenuOpen = openMenuPane === pane;
    const pct = pane === 'left' ? `${ratio * 100}%` : `${(1 - ratio) * 100}%`;

    return (
      <section
        key={pane}
        data-testid={`split-pane-${pane}`}
        aria-label={t.splitPaneHeader(pane)}
        onMouseDown={() => onFocusPane(pane)}
        style={{ width: pct }}
        className="pointer-events-auto relative flex h-[28px] min-w-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-chrome)] px-2"
      >
        {isFocused && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-[var(--accent)]"
          />
        )}

        <div
          ref={(el) => {
            menuContainerRefs.current[pane] = el;
          }}
          className="relative flex min-w-0 flex-1 items-center gap-1"
        >
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={isMenuOpen}
            aria-label={t.selectPaneTab(pane)}
            data-testid={`split-tab-switcher-${pane}`}
            onMouseDown={(e) => {
              e.stopPropagation();
              onFocusPane(pane);
            }}
            onClick={() => setOpenMenuPane((prev) => (prev === pane ? null : pane))}
            className={`ecs-btn-anim flex h-[22px] max-w-full min-w-0 items-center gap-1.5 rounded-[6px] px-1.5 text-left text-[12px] ${
              isMenuOpen
                ? 'bg-[var(--bg-hover)] text-[var(--text-primary)]'
                : isFocused
                  ? 'font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                  : 'font-normal text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            <FaviconIcon favicon={tab.favicon} faviconUrl={tab.faviconUrl} className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{localizeTabTitle(tab, locale)}</span>
            {tab.sleeping && (
              <Moon
                aria-label={t.sleepingLabel}
                className="h-3 w-3 shrink-0 text-[var(--text-muted)]"
                strokeWidth={1.5}
              />
            )}
            <ChevronDown
              aria-hidden="true"
              className={`h-3 w-3 shrink-0 text-[var(--text-muted)] transition-transform duration-150 ${
                isMenuOpen ? 'rotate-180 text-[var(--text-secondary)]' : 'rotate-0'
              }`}
              strokeWidth={1.6}
            />
          </button>

          {isMenuOpen && (
            <div
              role="listbox"
              aria-label={t.selectPaneTab(pane)}
              data-testid={`split-tab-menu-${pane}`}
              onMouseDown={(e) => e.stopPropagation()}
              className="ecs-popover ecs-popover-enter absolute left-0 top-[26px] z-50 w-[308px] max-w-[calc(100vw-24px)] overflow-hidden rounded-[10px] p-1.5 text-[13px] text-[var(--text-primary)]"
            >
              <div className="mb-1 border-b border-[var(--border-subtle)] px-2.5 pb-1.5 pt-0.5 text-[11.5px] font-medium text-[var(--text-muted)]">
                {t.switchPaneTabHeading(pane)}
              </div>
              <div className="ecs-scroll max-h-[260px] space-y-0.5 overflow-y-auto">
                {allTabs.map((item) => {
                  const isSelected = item.id === tab.id;
                  const isSleeping = Boolean(item.sleeping);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onChangePaneTab(pane, item.id);
                        setOpenMenuPane(null);
                      }}
                      className={`ecs-menu-row group flex w-full items-center gap-2.5 px-2.5 py-2 text-left ${
                        isSelected
                          ? 'bg-[var(--bg-hover)] text-[var(--text-primary)]'
                          : isSleeping
                            ? 'text-[var(--text-muted)]'
                            : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      <FaviconIcon
                        favicon={item.favicon}
                        faviconUrl={item.faviconUrl}
                        className={`h-3.5 w-3.5 shrink-0 ${isSleeping ? 'opacity-45' : ''}`}
                      />
                      <div className="min-w-0 flex-1">
                        <div
                          className={`truncate text-[13px] leading-tight ${
                            isSelected ? 'font-medium text-[var(--text-primary)]' : 'font-normal group-hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {localizeTabTitle(item, locale)}
                        </div>
                        <div className="truncate font-mono text-[11px] leading-tight text-[var(--text-muted)]">
                          {item.url}
                        </div>
                      </div>
                      {isSleeping && (
                        <Moon
                          aria-hidden="true"
                          className="h-3 w-3 shrink-0 text-[var(--text-muted)]"
                          strokeWidth={1.5}
                        />
                      )}
                      {isSelected && (
                        <Check
                          aria-hidden="true"
                          className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]"
                          strokeWidth={1.8}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {pane === 'right' && (
          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSwap();
              }}
              aria-label={t.swapSplitPanes}
              title={t.swapSplitPanes}
              className="ecs-btn-anim flex h-[20px] w-[20px] items-center justify-center rounded-[5px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeftRight className="h-3 w-3" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCloseSplit();
              }}
              aria-label={t.exitSplitView}
              title={t.exitSplitView}
              data-testid="split-close-btn"
              className="ecs-btn-anim flex h-[20px] w-[20px] items-center justify-center rounded-[5px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3 w-3" strokeWidth={1.6} />
            </button>
          </div>
        )}
      </section>
    );
  };

  return (
    <div
      ref={containerRef}
      data-testid="split-viewport"
      className={`pointer-events-none absolute inset-0 z-20 ${
        dragging ? 'pointer-events-auto select-none cursor-col-resize' : ''
      }`}
    >
      {/* Top 28px split header strip row */}
      <div className="relative z-30 flex h-[28px] w-full">
        {renderPaneHeader('left', leftTab)}
        <div className="w-[5px] shrink-0 bg-[var(--bg-chrome)]" aria-hidden="true" />
        {renderPaneHeader('right', rightTab)}
      </div>

      {/* Draggable 5px vertical divider */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label={t.resizeSplitPanes}
        aria-valuenow={Math.round(ratio * 100)}
        aria-valuemin={25}
        aria-valuemax={75}
        data-testid="split-divider"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ left: `calc(${ratio * 100}% - 2.5px)` }}
        className={`pointer-events-auto group absolute bottom-0 top-[28px] z-20 flex w-[5px] cursor-col-resize items-center justify-center transition-colors duration-150 ${
          dragging ? 'bg-[var(--accent)]/60' : 'bg-[var(--border-subtle)] hover:bg-[var(--accent)]/50'
        }`}
      >
        <span
          aria-hidden="true"
          className={`h-8 w-[1.5px] rounded-full transition-colors ${
            dragging ? 'bg-[var(--text-primary)]' : 'bg-[var(--border-strong)] group-hover:bg-[var(--text-primary)]'
          }`}
        />
      </div>
    </div>
  );
}
