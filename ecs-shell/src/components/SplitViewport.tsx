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
        className="pointer-events-auto relative flex h-[28px] min-w-0 items-center justify-between gap-2 border-b border-[rgba(244,236,220,0.08)] bg-[#0D0708] px-2"
      >
        {isFocused && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#B00203]"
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
            className={`ecs-btn-anim pixel-btn-sm flex h-[22px] max-w-full min-w-0 items-center gap-1.5 px-1.5 text-left font-mono text-[11px] font-bold transition-colors ${
              isMenuOpen
                ? 'bg-[rgb(79,18,32)] text-[#F4ECDC]'
                : isFocused
                  ? 'text-[#F4ECDC] hover:bg-[rgb(79,18,32)]'
                  : 'text-[#8C8478] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]'
            }`}
          >
            <FaviconIcon favicon={tab.favicon} faviconUrl={tab.faviconUrl} className="h-3 w-3 shrink-0" />
            <span className="truncate">{localizeTabTitle(tab, locale)}</span>
            {tab.sleeping && (
              <Moon
                aria-label={t.sleepingLabel}
                className="h-3 w-3 shrink-0 text-[#8C8478]"
                strokeWidth={2}
              />
            )}
            <ChevronDown
              aria-hidden="true"
              className={`h-3 w-3 shrink-0 text-[#8C8478] transition-transform duration-200 ease-out ${
                isMenuOpen ? 'rotate-180 text-[#FF3B2F]' : 'rotate-0'
              }`}
              strokeWidth={2.2}
            />
          </button>

          {isMenuOpen && (
            <div
              role="listbox"
              aria-label={t.selectPaneTab(pane)}
              data-testid={`split-tab-menu-${pane}`}
              onMouseDown={(e) => e.stopPropagation()}
              className="pixel-popover ecs-popover-enter absolute left-0 top-[26px] z-50 w-[308px] max-w-[calc(100vw-24px)] overflow-hidden p-1.5 font-mono text-[12px] text-[#F4ECDC]"
            >
              <div className="mb-1 border-b border-[rgba(244,236,220,0.08)] px-2.5 pb-1.5 pt-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#8C8478]">
                {t.switchPaneTabHeading(pane)}
              </div>
              <div className="pixel-scroll max-h-[260px] space-y-0.5 overflow-y-auto">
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
                          ? 'bg-[rgb(79,18,32)] text-[#F4ECDC]'
                          : isSleeping
                            ? 'text-[#8C8478]'
                            : 'text-[#CFC6B4]'
                      }`}
                    >
                      <FaviconIcon
                        favicon={item.favicon}
                        faviconUrl={item.faviconUrl}
                        className={`h-3.5 w-3.5 shrink-0 ${isSleeping ? 'opacity-45' : ''}`}
                      />
                      <div className="min-w-0 flex-1">
                        <div
                          className={`truncate text-[11.5px] leading-tight ${
                            isSelected ? 'font-bold text-[#F4ECDC]' : 'font-medium group-hover:text-[#F4ECDC]'
                          }`}
                        >
                          {localizeTabTitle(item, locale)}
                        </div>
                        <div className="truncate text-[10px] leading-tight text-[#8C8478]">
                          {item.url}
                        </div>
                      </div>
                      {isSleeping && (
                        <Moon
                          aria-hidden="true"
                          className="h-3 w-3 shrink-0 text-[#8C8478]"
                          strokeWidth={2}
                        />
                      )}
                      {isSelected && (
                        <Check
                          aria-hidden="true"
                          className="h-3.5 w-3.5 shrink-0 text-[#FF3B2F]"
                          strokeWidth={2.5}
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
              className="ecs-btn-anim ecs-icon-pop pixel-btn-sm flex h-[20px] w-[20px] items-center justify-center text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]"
            >
              <ArrowLeftRight className="h-3 w-3" strokeWidth={2} />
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
              className="ecs-btn-anim ecs-x-spin pixel-btn-sm flex h-[20px] w-[20px] items-center justify-center text-[#8C8478] hover:bg-[#B00203] hover:text-[#F4ECDC]"
            >
              <X className="h-3 w-3" strokeWidth={2.2} />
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
        <div className="w-[5px] shrink-0 bg-[#1A1715]" aria-hidden="true" />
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
        className={`pointer-events-auto group absolute bottom-0 top-[28px] z-20 flex w-[5px] cursor-col-resize items-center justify-center transition-colors ${
          dragging ? 'bg-[#B00203]' : 'bg-[#1A1715] hover:bg-[#B00203]'
        }`}
      >
        <span
          aria-hidden="true"
          className={`h-8 w-px transition-colors ${
            dragging ? 'bg-[#F4ECDC]' : 'bg-[#2A2522] group-hover:bg-[#F4ECDC]'
          }`}
        />
      </div>
    </div>
  );
}
