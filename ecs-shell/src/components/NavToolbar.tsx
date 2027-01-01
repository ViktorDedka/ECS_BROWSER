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
      className={`relative flex h-[46px] w-full items-center gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-chrome)] select-none ${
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
          className={`ecs-btn-anim flex h-[30px] w-[30px] items-center justify-center rounded-[7px] ${
            canGoBack
              ? 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
              : 'cursor-default text-[var(--text-muted)] opacity-50'
          }`}
        >
          <ArrowLeft className="h-[16px] w-[16px]" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={onGoForward}
          disabled={!canGoForward}
          aria-label={t.forward}
          title={`${t.forward} (Alt+Right)`}
          className={`ecs-btn-anim flex h-[30px] w-[30px] items-center justify-center rounded-[7px] ${
            canGoForward
              ? 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
              : 'cursor-default text-[var(--text-muted)] opacity-50'
          }`}
        >
          <ArrowRight className="h-[16px] w-[16px]" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={onReloadOrStop}
          aria-label={activeTab.isLoading ? t.stop : t.reload}
          title={activeTab.isLoading ? `${t.stop} (Esc)` : `${t.reload} (Ctrl+R)`}
          className="ecs-btn-anim flex h-[30px] w-[30px] items-center justify-center rounded-[7px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          {activeTab.isLoading ? (
            <X className="h-[15px] w-[15px] text-[var(--accent)]" strokeWidth={1.6} />
          ) : (
            <RotateCw className="h-[14.5px] w-[14.5px]" strokeWidth={1.5} />
          )}
        </button>
      </div>

      {/* Center minimalist recessed Omnibox */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onOmniboxSubmit(omniboxValue);
        }}
        className={`group relative flex h-[32px] min-w-0 flex-1 items-center rounded-[8px] border bg-[var(--bg-surface)] transition-colors duration-150 ${
          omniboxFocused
            ? 'border-[var(--border-strong)] bg-[var(--bg-canvas)]'
            : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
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
          className={`ecs-btn-anim ml-1 flex h-[24px] shrink-0 items-center justify-center gap-1 rounded-[5px] px-1.5 ${
            activePopover === 'siteInfo'
              ? 'bg-[var(--bg-hover)] text-[var(--text-primary)]'
              : 'hover:bg-[var(--bg-hover)]'
          }`}
        >
          {urlParts.security === 'secure' && (
            <Lock className="h-[13px] w-[13px] text-[var(--text-secondary)]" strokeWidth={1.6} />
          )}
          {urlParts.security === 'internal' && (
            <span className="whitespace-nowrap text-[11.5px] font-medium leading-none text-[var(--accent)]">
              ECS
            </span>
          )}
          {urlParts.security === 'insecure' && (
            <AlertTriangle className="h-[13px] w-[13px] text-[var(--accent)]" strokeWidth={1.6} />
          )}
        </button>

        {/* Search engine selector button */}
        <div
          className="mx-0.5 h-[14px] w-px shrink-0 bg-[var(--border-subtle)]"
          aria-hidden="true"
        />
        <button
          type="button"
          onClick={() => onTogglePopover(activePopover === 'searchEngine' ? null : 'searchEngine')}
          aria-label={t.searchEngineLabel(activeEngine.name)}
          aria-expanded={activePopover === 'searchEngine'}
          title={t.searchEngineLabel(activeEngine.name)}
          className={`ecs-btn-anim flex h-[24px] shrink-0 items-center gap-1 rounded-[5px] px-1.5 ${
            activePopover === 'searchEngine'
              ? 'bg-[var(--bg-hover)] text-[var(--text-primary)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
          }`}
        >
          <SearchEngineIcon engineId={searchEngineId} className="h-[13.5px] w-[13.5px] shrink-0" />
          <ChevronDown
            className={`h-[11px] w-[11px] shrink-0 opacity-75 transition-transform duration-150 ${
              activePopover === 'searchEngine' ? 'rotate-180' : 'rotate-0'
            }`}
            strokeWidth={1.6}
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
            className={`ecs-bare-input h-full w-full bg-transparent px-1.5 text-[13px] outline-none placeholder:font-sans placeholder:text-[var(--text-muted)] ${
              omniboxFocused
                ? 'font-mono text-[12.5px] text-[var(--text-primary)] caret-[var(--text-primary)]'
                : 'text-transparent caret-transparent'
            }`}
          />

          {/* Formatted URL view shown when omnibox is not focused */}
          {!omniboxFocused && (
            <div
              onClick={() => omniboxInputRef.current?.focus()}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center overflow-hidden px-1.5 font-mono text-[12.5px]"
            >
              <span className="truncate whitespace-nowrap">
                {urlParts.security === 'internal' ? (
                  <>
                    <span className="text-[var(--text-muted)]">{urlParts.protocol}</span>
                    <span className="font-medium text-[var(--text-primary)]">{urlParts.host}</span>
                    <span className="text-[var(--text-secondary)]">{urlParts.rest}</span>
                  </>
                ) : (
                  <>
                    <span className="text-[var(--text-muted)]">{urlParts.protocol}</span>
                    <span className="font-medium text-[var(--text-primary)]">{urlParts.host}</span>
                    <span className="text-[var(--text-muted)]">{urlParts.rest}</span>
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
              className="ecs-btn-anim flex h-[22px] items-center gap-1 rounded-[5px] bg-[var(--bg-hover)] px-1.5 font-mono text-[11px] font-medium tabular-nums text-[var(--text-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
            >
              <ZoomIn className="h-[11.5px] w-[11.5px]" strokeWidth={1.6} />
              <span>{activeTab.zoom}%</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? t.urlCopied : t.copyLink}
            title={copied ? t.copied : t.copyLink}
            className="ecs-btn-anim flex h-[24px] w-[24px] items-center justify-center rounded-[5px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            {copied ? (
              <Check className="h-[13.5px] w-[13.5px] text-[var(--accent)]" strokeWidth={1.8} />
            ) : (
              <Share2 className="h-[13px] w-[13px]" strokeWidth={1.5} />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleBookmark}
            aria-label={isBookmarked ? t.removeBookmarkThisPage : t.bookmarkThisPage}
            aria-pressed={isBookmarked}
            title={isBookmarked ? t.editBookmarkHint : t.addBookmarkHint}
            className={`ecs-btn-anim flex h-[24px] w-[24px] items-center justify-center rounded-[5px] hover:bg-[var(--bg-hover)] ${
              isBookmarked ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Star
              className="h-[13.5px] w-[13.5px]"
              strokeWidth={1.5}
              fill={isBookmarked ? 'currentColor' : 'none'}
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
            className={`ecs-btn-anim flex h-[30px] w-[30px] items-center justify-center rounded-[7px] ${
              splitViewEnabled
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Columns2 className="h-[15px] w-[15px]" strokeWidth={1.5} />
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
            className={`ecs-btn-anim flex h-[30px] w-[30px] items-center justify-center rounded-[7px] ${
              commandPaletteOpen
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Terminal className="h-[14.5px] w-[14.5px]" strokeWidth={1.5} />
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
            className={`ecs-btn-anim relative flex h-[30px] w-[30px] items-center justify-center rounded-[7px] ${
              activePopover === 'downloads'
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Download className="h-[15px] w-[15px]" strokeWidth={1.5} />
            {hasActiveDownload && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-[3px] left-[8px] right-[8px] h-[2px] rounded-full bg-[var(--accent)]"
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
            className={`ecs-btn-anim flex h-[30px] w-[30px] items-center justify-center rounded-[7px] ${
              activePopover === 'bookmark'
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Bookmark className="h-[14.5px] w-[14.5px]" strokeWidth={1.5} />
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
            className={`ecs-btn-anim flex h-[30px] w-[30px] items-center justify-center rounded-[7px] ${
              activePopover === 'history'
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Clock className="h-[14.5px] w-[14.5px]" strokeWidth={1.5} />
          </button>
        )}

        <div className="mx-1 h-[14px] w-px bg-[var(--border-subtle)]" aria-hidden="true" />

        <button
          type="button"
          onClick={() => onTogglePopover(activePopover === 'mainMenu' ? null : 'mainMenu')}
          aria-label={t.moreActions}
          aria-expanded={activePopover === 'mainMenu'}
          data-testid="toolbar-main-menu-btn"
          title={t.moreActions}
          className={`ecs-btn-anim flex h-[30px] w-[28px] items-center justify-center rounded-[7px] ${
            activePopover === 'mainMenu'
              ? 'bg-[var(--bg-hover)] text-[var(--text-primary)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
          }`}
        >
          <MoreVertical className="h-[15.5px] w-[15.5px]" strokeWidth={1.5} />
        </button>
      </div>

      {trailingSlot}

      {/* Minimalist 1.5px loading rail flush along bottom edge */}
      {activeTab.isLoading && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-[-1px] h-[1.5px] overflow-hidden bg-transparent"
        >
          <div className="ecs-progress-bar h-full w-1/3 bg-[var(--accent)]" />
        </div>
      )}
    </div>
  );
}
