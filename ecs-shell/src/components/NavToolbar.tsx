import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  Clock,
  Columns2,
  Download,
  Lock,
  MoreVertical,
  RotateCw,
  Share2,
  Star,
  Terminal,
  X,
  ZoomIn,
} from 'lucide-react';
import type {
  ActivePopover,
  BrowserTab,
  LocaleCode,
  SearchEngineId,
  SearchEngineOption,
  ToolbarItemsConfig,
} from '../types/browser';
import { getSearchEngine, parseUrlParts } from '../utils/browserState';
import { getShellStrings } from '../utils/i18n';
import { SearchEngineIcon } from './FaviconIcon';

interface NavToolbarProps {
  activeTab: BrowserTab;
  searchEngineId: SearchEngineId;
  customSearchEngines: SearchEngineOption[];
  toolbarItems: ToolbarItemsConfig;
  locale: LocaleCode;
  isBookmarked: boolean;
  hasActiveDownload: boolean;
  splitViewEnabled: boolean;
  commandPaletteOpen: boolean;
  activePopover: ActivePopover;
  omniboxFocused: boolean;
  omniboxValue: string;
  omniboxInputRef: React.RefObject<HTMLInputElement | null>;
  onGoBack: () => void;
  onGoForward: () => void;
  onReloadOrStop: () => void;
  onOmniboxFocus: () => void;
  onOmniboxBlur: () => void;
  onOmniboxChange: (value: string) => void;
  onOmniboxSubmit: (value: string) => void;
  onOmniboxKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onToggleBookmark: () => void;
  onToggleSplitView: () => void;
  onOpenCommandPalette: () => void;
  onTogglePopover: (popover: ActivePopover) => void;
  onCopyUrl: () => void;
  leadingSlot?: React.ReactNode;
  trailingSlot?: React.ReactNode;
}

export function NavToolbar({
  activeTab,
  searchEngineId,
  customSearchEngines,
  toolbarItems,
  locale,
  isBookmarked,
  hasActiveDownload,
  splitViewEnabled,
  commandPaletteOpen,
  activePopover,
  omniboxFocused,
  omniboxValue,
  omniboxInputRef,
  onGoBack,
  onGoForward,
  onReloadOrStop,
  onOmniboxFocus,
  onOmniboxBlur,
  onOmniboxChange,
  onOmniboxSubmit,
  onOmniboxKeyDown,
  onToggleBookmark,
  onToggleSplitView,
  onOpenCommandPalette,
  onTogglePopover,
  onCopyUrl,
  leadingSlot,
  trailingSlot,
}: NavToolbarProps) {
  const [copied, setCopied] = useState(false);
  const t = getShellStrings(locale);

  const canGoBack = activeTab.canGoBack;
  const canGoForward = activeTab.canGoForward;
  const urlParts = parseUrlParts(activeTab.url);
  const activeEngine = getSearchEngine(searchEngineId, customSearchEngines);

  useEffect(() => {
    setCopied(false);
  }, [activeTab.url]);

  const handleCopy = () => {
    onCopyUrl();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div
      data-testid="nav-toolbar"
      className={`relative flex h-[50px] w-full items-center gap-2 border-b border-[rgba(244,236,220,0.1)] bg-[#0F0D0C] select-none ${
        trailingSlot ? 'pl-2.5 pr-0' : 'px-2.5'
      }`}
    >
      {leadingSlot}

      {/* Left navigation cluster */}
      <div className="flex shrink-0 items-center gap-0.5">
        <button
          type="button"
          onClick={onGoBack}
          disabled={!canGoBack}
          aria-label={t.back}
          title={`${t.back} (Alt+Left)`}
          className={`ecs-btn-anim ecs-arrow-left pixel-btn-sm flex h-[32px] w-[32px] items-center justify-center ${
            canGoBack
              ? 'text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]'
              : 'cursor-default text-[#4C4641]'
          }`}
        >
          <ArrowLeft className="h-[15.5px] w-[15.5px]" strokeWidth={2} />
        </button>

        <button
          type="button"
          onClick={onGoForward}
          disabled={!canGoForward}
          aria-label={t.forward}
          title={`${t.forward} (Alt+Right)`}
          className={`ecs-btn-anim ecs-arrow-right pixel-btn-sm flex h-[32px] w-[32px] items-center justify-center ${
            canGoForward
              ? 'text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]'
              : 'cursor-default text-[#4C4641]'
          }`}
        >
          <ArrowRight className="h-[15.5px] w-[15.5px]" strokeWidth={2} />
        </button>

        <button
          type="button"
          onClick={onReloadOrStop}
          aria-label={activeTab.isLoading ? t.stop : t.reload}
          title={activeTab.isLoading ? `${t.stop} (Esc)` : `${t.reload} (Ctrl+R)`}
          className={`ecs-btn-anim pixel-btn-sm flex h-[32px] w-[32px] items-center justify-center text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC] ${
            activeTab.isLoading ? 'ecs-x-spin' : 'ecs-reload-nudge'
          }`}
        >
          {activeTab.isLoading ? (
            <X className="h-[15px] w-[15px] text-[#FF3B2F]" strokeWidth={2.2} />
          ) : (
            <RotateCw className="h-[14.5px] w-[14.5px]" strokeWidth={2} />
          )}
        </button>
      </div>

      {/* Center sharp terminal Omnibox */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onOmniboxSubmit(omniboxValue);
        }}
        className={`group relative flex h-[34px] min-w-0 flex-1 items-center border transition-colors duration-150 ${
          omniboxFocused
            ? 'border-[#B00203] bg-[#070606]'
            : 'border-[#2A2522] bg-[#070606] hover:border-[#4A403A]'
        }`}
      >
        {/* Site security / internal scheme button */}
        <button
          type="button"
          onClick={() => onTogglePopover(activePopover === 'siteInfo' ? null : 'siteInfo')}
          aria-label={t.viewSiteInfo}
          aria-expanded={activePopover === 'siteInfo'}
          title={
            urlParts.security === 'secure'
              ? t.connectionSecure
              : urlParts.security === 'internal'
                ? t.connectionInternal
                : t.connectionInsecure
          }
          className={`ecs-btn-anim ecs-icon-pop ml-1 flex h-[26px] shrink-0 items-center justify-center gap-1.5 px-1.5 ${
            activePopover === 'siteInfo'
              ? 'bg-[rgb(79,18,32)] text-[#F4ECDC]'
              : 'hover:bg-[#1A1715]'
          }`}
        >
          {urlParts.security === 'secure' && (
            <Lock className="h-[12.5px] w-[12.5px] text-[#F4ECDC]" strokeWidth={2.2} />
          )}
          {urlParts.security === 'internal' && (
            <span className="font-pixel text-[8px] uppercase leading-none tracking-[0.04em] text-[#FF3B2F] whitespace-nowrap">
              ECS
            </span>
          )}
          {urlParts.security === 'insecure' && (
            <AlertTriangle className="h-[13px] w-[13px] text-[#FF3B2F]" strokeWidth={2.2} />
          )}
        </button>

        {/* Search engine selector button */}
        <div
          className="mx-0.5 h-[14px] w-px shrink-0 bg-[rgba(244,236,220,0.14)]"
          aria-hidden="true"
        />
        <button
          type="button"
          onClick={() => onTogglePopover(activePopover === 'searchEngine' ? null : 'searchEngine')}
          aria-label={t.searchEngineLabel(activeEngine.name)}
          aria-expanded={activePopover === 'searchEngine'}
          title={t.searchEngineLabel(activeEngine.name)}
          className={`ecs-btn-anim flex h-[26px] shrink-0 items-center gap-1 px-1.5 ${
            activePopover === 'searchEngine'
              ? 'bg-[rgb(79,18,32)] text-[#F4ECDC]'
              : 'text-[#CFC6B4] hover:bg-[#1A1715] hover:text-[#F4ECDC]'
          }`}
        >
          <SearchEngineIcon engineId={searchEngineId} className="h-[13.5px] w-[13.5px] shrink-0" />
          <ChevronDown
            className={`h-[10px] w-[10px] shrink-0 opacity-85 transition-transform duration-200 ease-out ${
              activePopover === 'searchEngine' ? 'rotate-180' : 'rotate-0'
            }`}
            strokeWidth={2.4}
          />
        </button>

        {/* Editable input + formatted blurred overlay */}
        <div className="relative flex h-full min-w-0 flex-1 items-center">
          <input
            ref={omniboxInputRef}
            type="text"
            value={omniboxValue}
            onFocus={onOmniboxFocus}
            onBlur={onOmniboxBlur}
            onChange={(e) => onOmniboxChange(e.target.value)}
            onKeyDown={onOmniboxKeyDown}
            spellCheck={false}
            autoComplete="off"
            aria-label={t.addressPlaceholder}
            placeholder={omniboxFocused ? t.addressPlaceholder : ''}
            className={`ecs-bare-input h-full w-full bg-transparent px-1.5 font-mono text-[12.5px] tracking-[0.005em] outline-none placeholder:text-[#8C8478] ${
              omniboxFocused
                ? 'text-[#F4ECDC] caret-[#F2C811]'
                : 'text-transparent caret-transparent'
            }`}
          />

          {/* Formatted URL view shown when omnibox is not focused */}
          {!omniboxFocused && (
            <div
              onClick={() => omniboxInputRef.current?.focus()}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center overflow-hidden px-1.5 font-mono text-[12.5px] tracking-[0.005em]"
            >
              <span className="truncate whitespace-nowrap">
                {urlParts.security === 'internal' ? (
                  <>
                    <span className="text-[#8C8478]">{urlParts.protocol}</span>
                    <span className="font-bold text-[#F4ECDC]">{urlParts.host}</span>
                    <span className="text-[#CFC6B4]">{urlParts.rest}</span>
                  </>
                ) : (
                  <>
                    <span className="text-[#8C8478]">{urlParts.protocol}</span>
                    <span className="font-bold text-[#F4ECDC]">{urlParts.host}</span>
                    <span className="text-[#8C8478]">{urlParts.rest}</span>
                  </>
                )}
              </span>
            </div>
          )}
        </div>

        {/* Right in-omnibox utilities */}
        <div className="mr-1 flex shrink-0 items-center gap-0.5">
          {activeTab.zoom !== 100 && (
            <button
              type="button"
              onClick={() => onTogglePopover(activePopover === 'zoom' ? null : 'zoom')}
              aria-label={t.pageZoomLabel(activeTab.zoom)}
              title={t.zoomLevel}
              className="flex h-[22px] items-center gap-1 border border-[#2A2522] bg-[#1A1715] px-1.5 font-mono text-[10.5px] font-bold tabular-nums text-[#F4ECDC] transition-colors hover:border-[#B00203] hover:bg-[#B00203]"
            >
              <ZoomIn className="h-[11px] w-[11px]" strokeWidth={2.2} />
              <span>{activeTab.zoom}%</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? t.urlCopied : t.copyLink}
            title={copied ? t.copied : t.copyLink}
            className="ecs-btn-anim ecs-icon-pop flex h-[26px] w-[26px] items-center justify-center text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]"
          >
            {copied ? (
              <Check className="h-[13.5px] w-[13.5px] text-[#F2C811]" strokeWidth={2.4} />
            ) : (
              <Share2 className="h-[13px] w-[13px]" strokeWidth={2} />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleBookmark}
            aria-label={isBookmarked ? t.removeBookmarkThisPage : t.bookmarkThisPage}
            aria-pressed={isBookmarked}
            title={isBookmarked ? t.editBookmarkHint : t.addBookmarkHint}
            className={`ecs-btn-anim ecs-icon-pop flex h-[26px] w-[26px] items-center justify-center hover:bg-[rgb(79,18,32)] ${
              isBookmarked ? 'text-[#FF3B2F]' : 'text-[#CFC6B4] hover:text-[#F4ECDC]'
            }`}
          >
            <Star
              className="h-[13.5px] w-[13.5px]"
              strokeWidth={2}
              fill={isBookmarked ? '#B00203' : 'none'}
            />
          </button>
        </div>
      </form>

      {/* Right toolbar utility controls */}
      <div className="flex shrink-0 items-center gap-0.5 pl-0.5">
        {toolbarItems.splitView && (
          <button
            type="button"
            onClick={onToggleSplitView}
            aria-label={splitViewEnabled ? t.exitSplitView : t.splitView}
            aria-pressed={splitViewEnabled}
            title={splitViewEnabled ? t.exitSplitView : t.splitView}
            data-testid="toolbar-split-view-btn"
            className={`ecs-btn-anim ecs-icon-pop pixel-btn-sm flex h-[32px] w-[32px] items-center justify-center ${
              splitViewEnabled
                ? 'bg-[#B00203] text-[#F4ECDC]'
                : 'text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]'
            }`}
          >
            <Columns2 className="h-[15px] w-[15px]" strokeWidth={2} />
          </button>
        )}

        {toolbarItems.commandPalette && (
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label={t.commandPalette}
            aria-expanded={commandPaletteOpen}
            title={`${t.commandPalette} (Ctrl+K)`}
            data-testid="toolbar-command-palette-btn"
            className={`ecs-btn-anim ecs-icon-pop pixel-btn-sm flex h-[32px] w-[32px] items-center justify-center ${
              commandPaletteOpen
                ? 'bg-[#B00203] text-[#F4ECDC]'
                : 'text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]'
            }`}
          >
            <Terminal className="h-[14.5px] w-[14.5px]" strokeWidth={2} />
          </button>
        )}

        {toolbarItems.downloads && (
          <button
            type="button"
            onClick={() => onTogglePopover(activePopover === 'downloads' ? null : 'downloads')}
            aria-label={t.downloads}
            aria-expanded={activePopover === 'downloads'}
            title={t.downloads}
            data-testid="toolbar-downloads-btn"
            className={`ecs-btn-anim ecs-icon-pop pixel-btn-sm relative flex h-[32px] w-[32px] items-center justify-center ${
              activePopover === 'downloads'
                ? 'bg-[#B00203] text-[#F4ECDC]'
                : 'text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]'
            }`}
          >
            <Download className="h-[15px] w-[15px]" strokeWidth={2} />
            {hasActiveDownload && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-[3px] left-[7px] right-[7px] h-[2px] bg-[#D10F0C]"
              />
            )}
          </button>
        )}

        {toolbarItems.bookmarks && (
          <button
            type="button"
            onClick={() => onTogglePopover(activePopover === 'bookmark' ? null : 'bookmark')}
            aria-label={t.bookmarks}
            aria-expanded={activePopover === 'bookmark'}
            title={t.bookmarks}
            data-testid="toolbar-bookmarks-btn"
            className={`ecs-btn-anim ecs-icon-pop pixel-btn-sm flex h-[32px] w-[32px] items-center justify-center ${
              activePopover === 'bookmark'
                ? 'bg-[#B00203] text-[#F4ECDC]'
                : 'text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]'
            }`}
          >
            <Bookmark className="h-[14.5px] w-[14.5px]" strokeWidth={2} />
          </button>
        )}

        {toolbarItems.history && (
          <button
            type="button"
            onClick={() => onTogglePopover(activePopover === 'history' ? null : 'history')}
            aria-label={t.history}
            aria-expanded={activePopover === 'history'}
            title={t.history}
            data-testid="toolbar-history-btn"
            className={`ecs-btn-anim ecs-icon-pop pixel-btn-sm flex h-[32px] w-[32px] items-center justify-center ${
              activePopover === 'history'
                ? 'bg-[#B00203] text-[#F4ECDC]'
                : 'text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]'
            }`}
          >
            <Clock className="h-[14.5px] w-[14.5px]" strokeWidth={2} />
          </button>
        )}

        <div className="mx-1 h-[16px] w-px bg-[rgba(244,236,220,0.14)]" aria-hidden="true" />

        <button
          type="button"
          onClick={() => onTogglePopover(activePopover === 'mainMenu' ? null : 'mainMenu')}
          aria-label={t.moreActions}
          aria-expanded={activePopover === 'mainMenu'}
          data-testid="toolbar-main-menu-btn"
          title={t.moreActions}
          className={`ecs-btn-anim ecs-icon-pop pixel-btn-sm flex h-[32px] w-[28px] items-center justify-center ${
            activePopover === 'mainMenu'
              ? 'bg-[#B00203] text-[#F4ECDC]'
              : 'text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]'
          }`}
        >
          <MoreVertical className="h-[15.5px] w-[15.5px]" strokeWidth={2.1} />
        </button>
      </div>

      {trailingSlot}

      {/* Sharp 2px crimson loading rail flush along bottom edge of Row 2 */}
      {activeTab.isLoading && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-[-1px] h-[2px] overflow-hidden bg-[#1A1715]"
        >
          <div className="ecs-progress-bar h-full w-1/3 bg-[#D10F0C]" />
        </div>
      )}
    </div>
  );
}
