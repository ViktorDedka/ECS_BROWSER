import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  Clock,
  Download,
  Plus,
  RotateCw,
  Search,
  Star,
  X,
} from 'lucide-react';
import type {
  BookmarkItem,
  BrowserSettings,
  HistoryEntry,
  SearchEngineId,
  UpdateState,
} from '../types/browser';
import {
  BOOKMARK_DRAG_MIME,
  buildNewTabShortcuts,
  deriveTitleFromUrl,
  getAllSearchEngines,
  getSearchEngine,
  isInternalUrl,
  normalizeNavigationInput,
} from '../utils/browserState';
import { getShellStrings } from '../utils/i18n';
import { isSafeImageUrl } from '../utils/settings';
import { shouldShowUpdateCta } from '../utils/updater';
import { FaviconIcon, SearchEngineIcon } from './FaviconIcon';

interface NewTabPageProps {
  tabId: string;
  compact?: boolean;
  searchEngineId: SearchEngineId;
  bookmarks: BookmarkItem[];
  history: HistoryEntry[];
  openTabCount: number;
  zoom?: number;
  settings: BrowserSettings;
  updateState?: UpdateState;
  style?: React.CSSProperties;
  onFocusPane?: () => void;
  onNavigate: (url: string, title?: string) => void;
  onOpenNewTab: (url: string) => void;
  onOpenUpdates?: () => void;
  onSelectSearchEngine: (engineId: SearchEngineId) => void;
  onAddBookmark: (entry: { url: string; title: string }) => void;
  onRemoveBookmark: (bookmarkId: string) => void;
}

function formatClockTime(date: Date, clockFormat: '24h' | '12h'): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  if (clockFormat === '12h') {
    const h24 = date.getHours();
    const suffix = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 || 12;
    return `${pad(h12)}:${pad(date.getMinutes())}:${pad(date.getSeconds())} ${suffix}`;
  }
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function formatClockDate(date: Date, locale: 'ru' | 'en'): string {
  try {
    return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'ru-RU', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return date.toLocaleDateString();
  }
}

export function NewTabPage({
  tabId,
  compact = false,
  searchEngineId,
  bookmarks,
  history,
  openTabCount,
  zoom = 100,
  settings,
  updateState,
  style,
  onFocusPane,
  onNavigate,
  onOpenNewTab,
  onOpenUpdates,
  onSelectSearchEngine,
  onAddBookmark,
  onRemoveBookmark,
}: NewTabPageProps) {
  const t = getShellStrings(settings.locale);
  const [now, setNow] = useState<Date>(() => new Date());
  const [query, setQuery] = useState('');
  const [engineMenuOpen, setEngineMenuOpen] = useState(false);
  const [addingTile, setAddingTile] = useState(false);
  const [tileUrl, setTileUrl] = useState('');
  const [tileTitle, setTileTitle] = useState('');
  const [tileError, setTileError] = useState<string | null>(null);

  const enginePickerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const allEngines = useMemo(
    () => getAllSearchEngines(settings.customSearchEngines),
    [settings.customSearchEngines],
  );
  const activeEngine = getSearchEngine(searchEngineId, settings.customSearchEngines);

  const shortcuts = useMemo(
    () =>
      buildNewTabShortcuts(
        bookmarks,
        history,
        compact ? Math.min(7, settings.newTabShortcutsLimit) : settings.newTabShortcutsLimit,
        settings.newTabShortcutsSource,
      ),
    [bookmarks, history, compact, settings.newTabShortcutsLimit, settings.newTabShortcutsSource],
  );

  // Real system clock tick every second (only when clock is visible)
  useEffect(() => {
    if (!settings.newTabShowClock) return;
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [settings.newTabShowClock]);

  // Close engine selector when clicking outside
  useEffect(() => {
    if (!engineMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (enginePickerRef.current && !enginePickerRef.current.contains(e.target as Node)) {
        setEngineMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handlePointerDown);
    return () => window.removeEventListener('mousedown', handlePointerDown);
  }, [engineMenuOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    const normalized = normalizeNavigationInput(
      trimmed,
      searchEngineId,
      settings.customSearchEngines,
    );
    if (isInternalUrl(normalized.url)) {
      onNavigate(normalized.url);
      return;
    }
    onNavigate(normalized.url);
  };

  const handleAddTileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rawUrl = tileUrl.trim();
    if (!rawUrl) {
      setTileError(t.tileUrlErrorEmpty);
      return;
    }
    const normalized = normalizeNavigationInput(rawUrl, searchEngineId, settings.customSearchEngines);
    if (normalized.isSearch || isInternalUrl(normalized.url)) {
      setTileError(t.tileUrlErrorInvalid);
      return;
    }
    const resolvedTitle = tileTitle.trim() || deriveTitleFromUrl(normalized.url);
    onAddBookmark({ url: normalized.url, title: resolvedTitle });
    setTileUrl('');
    setTileTitle('');
    setTileError(null);
    setAddingTile(false);
  };

  const hasValidBgImage =
    settings.newTabBackground === 'image' && isSafeImageUrl(settings.newTabBackgroundImage);

  return (
    <section
      data-testid="newtab-page"
      data-tab-id={tabId}
      aria-label={t.newTabTitle}
      style={style}
      onMouseDown={() => onFocusPane?.()}
      className="crt-scanlines pixel-scroll absolute z-[15] flex flex-col overflow-y-auto bg-[#070606] text-[#F4ECDC]"
    >
      {/* Configurable backdrop: gradient | solid | safe image */}
      {settings.newTabBackground === 'gradient' && (
        <div
          aria-hidden="true"
          data-testid="ecs-ambient-backdrop"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: [
              'radial-gradient(ellipse 68% 52% at 50% 34%, color-mix(in srgb, var(--blood) 22%, transparent) 0%, color-mix(in srgb, var(--menu-hover) 24%, transparent) 44%, transparent 78%)',
              'radial-gradient(color-mix(in srgb, var(--paper) 6%, transparent) 1px, transparent 1px)',
            ].join(','),
            backgroundSize: '100% 100%, 24px 24px',
          }}
        />
      )}
      {hasValidBgImage && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-40"
          style={{ backgroundImage: `url("${settings.newTabBackgroundImage}")` }}
        />
      )}

      {/* Main centered workspace */}
      <div
        style={zoom !== 100 ? { zoom: zoom / 100 } : undefined}
        className={`relative z-10 mx-auto flex w-full flex-1 flex-col items-center justify-center ${
          compact ? 'max-w-[540px] px-4 py-6' : 'max-w-[820px] px-6 py-10'
        }`}
      >
        {/* Real live system clock & date widget */}
        {settings.newTabShowClock && (
          <div
            data-testid="newtab-clock"
            className={`flex flex-col items-center text-center ${compact ? 'mb-5' : 'mb-7'}`}
          >
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#8C8478]">
              {formatClockDate(now, settings.locale)}
            </div>
            <div className="mt-1 font-mono text-[28px] font-bold leading-none tabular-nums tracking-[0.06em] text-[#F4ECDC] sm:text-[32px]">
              {formatClockTime(now, settings.clockFormat)}
            </div>
          </div>
        )}

        {/* Pixel ECS Brand Logo */}
        {settings.newTabShowLogo && (
          <div className={`flex flex-col items-center ${compact ? 'mb-6' : 'mb-8'}`}>
            <div className="flex items-center gap-2.5">
              <h1
                className={`font-pixel uppercase leading-none tracking-[0.06em] text-[#F4ECDC] ${
                  compact ? 'text-[26px]' : 'text-[38px]'
                }`}
                style={{
                  textShadow: compact ? '3px 3px 0 var(--blood)' : '4px 4px 0 var(--blood)',
                }}
              >
                ECS
              </h1>
              <span
                aria-hidden="true"
                className={`inline-flex items-center justify-center rounded-full bg-[#B00203] font-mono font-bold leading-none text-[#F4ECDC] ${
                  compact ? 'h-[16px] w-[16px] text-[9px]' : 'h-[20px] w-[20px] text-[11px]'
                }`}
              >
                ®
              </span>
            </div>
            <div className="mt-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#8C8478]">
              ecs://newtab
            </div>
            {updateState && shouldShowUpdateCta(updateState) && onOpenUpdates && (
              <button
                type="button"
                data-testid="newtab-update-btn"
                onClick={onOpenUpdates}
                className="ecs-btn-anim pixel-btn-sm relative mt-3.5 inline-flex items-center gap-2 overflow-hidden border border-[#B00203] bg-[#0D0708] px-3.5 py-1.5 font-mono text-[11px] font-bold text-[#F4ECDC] shadow-[3px_3px_0_0_#6E0102] hover:bg-[#B00203] hover:text-[#F4ECDC]"
              >
                {updateState.status === 'downloading' && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 bg-[#B00203]/45 transition-[width] duration-200"
                    style={{ width: `${Math.max(0, Math.min(100, updateState.progress))}%` }}
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-2">
                  {updateState.status === 'downloaded' ? (
                    <RotateCw className="h-3.5 w-3.5 text-[#FF3B2F]" strokeWidth={2.3} />
                  ) : (
                    <Download
                      className={`h-3.5 w-3.5 text-[#FF3B2F] ${
                        updateState.status === 'downloading' ? 'animate-pulse' : ''
                      }`}
                      strokeWidth={2.3}
                    />
                  )}
                  <span>
                    {updateState.status === 'downloaded'
                      ? t.updateBtnRestart(updateState.availableVersion ?? '')
                      : updateState.status === 'downloading'
                        ? t.updateBtnDownloading(updateState.progress)
                        : updateState.availableVersion
                          ? t.updateBtnVersion(updateState.availableVersion)
                          : t.updateBtnShort}
                  </span>
                </span>
              </button>
            )}
          </div>
        )}

        {/* Centered Search Bar bound to shell's active search engine */}
        <form
          onSubmit={handleSearchSubmit}
          data-testid="newtab-search-form"
          className={`relative w-full ${compact ? 'max-w-[460px]' : 'max-w-[660px]'}`}
        >
          <div className="flex items-center border border-[#2A2522] bg-[#0D0708]/95 shadow-[6px_6px_0_0_#6E0102] transition-colors focus-within:border-[#B00203]">
            {/* Search Engine Switcher */}
            <div ref={enginePickerRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setEngineMenuOpen((prev) => !prev)}
                aria-label={`${t.defaultSearchTitle}: ${activeEngine.name}`}
                aria-haspopup="menu"
                aria-expanded={engineMenuOpen}
                data-testid="newtab-engine-btn"
                className="ecs-btn-anim flex h-[50px] items-center gap-1.5 border-r border-[rgba(244,236,220,0.1)] px-3.5 text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]"
              >
                <SearchEngineIcon
                  engineId={searchEngineId}
                  className="h-[18px] w-[18px] shrink-0"
                />
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#8C8478] transition-transform duration-150 ${
                    engineMenuOpen ? 'rotate-180 text-[#F4ECDC]' : ''
                  }`}
                />
              </button>

              {engineMenuOpen && (
                <div
                  role="menu"
                  aria-label={t.defaultSearchTitle}
                  className="pixel-popover ecs-popover-enter absolute left-0 top-[56px] z-30 w-[236px] overflow-hidden p-1.5"
                >
                  <div className="border-b border-[rgba(244,236,220,0.1)] px-2.5 pb-1.5 pt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#8C8478]">
                    {t.defaultSearchTitle}
                  </div>
                  <div className="pixel-scroll max-h-[320px] overflow-y-auto overflow-x-hidden pr-1 pt-1">
                    {allEngines.map((engine) => {
                      const isSelected = engine.id === searchEngineId;
                      return (
                        <button
                          key={engine.id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={isSelected}
                          onClick={() => {
                            onSelectSearchEngine(engine.id);
                            setEngineMenuOpen(false);
                            searchInputRef.current?.focus();
                          }}
                          className={`ecs-menu-row flex w-full items-center gap-2.5 px-2.5 py-2 text-left font-mono text-[12px] ${
                            isSelected
                              ? 'bg-[rgb(79,18,32)] text-[#F4ECDC]'
                              : 'text-[#CFC6B4]'
                          }`}
                        >
                          <SearchEngineIcon
                            engineId={engine.id}
                            className="h-[15px] w-[15px] shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-bold leading-tight text-[#F4ECDC]">
                              {engine.name}
                            </div>
                            <div className="truncate text-[10px] leading-tight text-[#8C8478]">
                              {engine.domain}
                            </div>
                          </div>
                          {isSelected && (
                            <Check
                              className="h-3.5 w-3.5 shrink-0 text-[#FF3B2F]"
                              strokeWidth={2.6}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <Search
              className="ml-3.5 h-4 w-4 shrink-0 text-[#8C8478]"
              strokeWidth={2.2}
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder(activeEngine.name)}
              aria-label={t.searchPlaceholder(activeEngine.name)}
              data-testid="newtab-search-input"
              spellCheck={false}
              autoComplete="off"
              className="ecs-bare-input h-[50px] min-w-0 flex-1 bg-transparent px-3 font-mono text-[13.5px] text-[#F4ECDC] outline-none placeholder:text-[#8C8478]"
            />

            <button
              type="submit"
              aria-label={t.go}
              title={t.go}
              className="ecs-btn-anim ecs-arrow-right mr-2 flex h-[34px] shrink-0 items-center justify-center bg-[#F4ECDC] px-3 font-mono text-[11.5px] font-bold text-[#070606] hover:bg-[rgb(106,21,38)] hover:text-[#F4ECDC] pixel-btn-sm"
            >
              <ArrowRight className="h-4 w-4" strokeWidth={2.4} />
            </button>
          </div>
        </form>

        {/* Quick-access tiles (real bookmarks + history only) */}
        {settings.newTabShowShortcuts && (
          <div className={`w-full ${compact ? 'mt-7 max-w-[460px]' : 'mt-10 max-w-[740px]'}`}>
            <div className="mb-3 flex items-center justify-between px-0.5">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#8C8478]">
                {t.quickAccess}
              </span>
              <span className="font-mono text-[10.5px] tabular-nums text-[#8C8478]">
                {shortcuts.length > 0 ? `${shortcuts.length}` : t.empty}
              </span>
            </div>

            <div
              data-testid="newtab-shortcuts-grid"
              className={`grid gap-2.5 ${
                shortcuts.length === 0
                  ? 'grid-cols-1 justify-items-center'
                  : compact
                    ? 'grid-cols-2'
                    : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
              }`}
            >
              {shortcuts.map((tile) => (
                <div
                  key={tile.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = 'copyMove';
                    e.dataTransfer.setData(
                      BOOKMARK_DRAG_MIME,
                      JSON.stringify({
                        bookmarkId: tile.bookmarkId,
                        url: tile.url,
                        title: tile.title,
                        favicon: tile.favicon,
                        faviconUrl: tile.faviconUrl,
                      }),
                    );
                    e.dataTransfer.setData('text/plain', tile.url);
                  }}
                  className="group relative flex min-w-0 cursor-grab border border-[#2A2522] bg-[#0D0708]/90 transition-colors hover:border-[#B00203] hover:bg-[rgb(79,18,32)]/45 active:cursor-grabbing"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (tile.kind === 'bookmark' && settings.openBookmarksInNewTab) {
                        onOpenNewTab(tile.url);
                      } else {
                        onNavigate(tile.url, tile.title);
                      }
                    }}
                    title={`${tile.title}\n${tile.url}`}
                    className="flex w-full min-w-0 items-center gap-3 px-3 py-3 text-left"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-[rgba(244,236,220,0.1)] bg-[#070606]">
                      <FaviconIcon
                        favicon={tile.favicon}
                        faviconUrl={tile.faviconUrl}
                        className="h-4 w-4"
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-mono text-[12px] font-bold text-[#F4ECDC]">
                          {tile.title}
                        </span>
                        {tile.kind === 'bookmark' && (
                          <Star
                            className="h-2.5 w-2.5 shrink-0 text-[#FF3B2F]"
                            fill="var(--blood)"
                            aria-label={t.bookmarks}
                          />
                        )}
                      </div>
                      <div className="truncate font-mono text-[10.5px] text-[#8C8478]">
                        {tile.host}
                      </div>
                    </div>
                  </button>

                  {tile.kind === 'bookmark' && tile.bookmarkId && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveBookmark(tile.bookmarkId!);
                      }}
                      aria-label={`${t.removeTile}: ${tile.title}`}
                      title={t.removeTile}
                      className="ecs-btn-anim ecs-x-spin absolute right-1 top-1 flex h-5 w-5 items-center justify-center bg-[#070606]/90 text-[#8C8478] opacity-0 transition-opacity hover:bg-[#B00203] hover:text-[#F4ECDC] group-hover:opacity-100"
                    >
                      <X className="h-3 w-3" strokeWidth={2.2} />
                    </button>
                  )}
                </div>
              ))}

              {/* Add Tile button */}
              <button
                type="button"
                data-testid="newtab-add-tile-btn"
                onClick={() => {
                  setTileError(null);
                  setAddingTile(true);
                }}
                className={`ecs-btn-anim ecs-plus-spin flex min-h-[58px] items-center justify-center gap-2 border border-dashed border-[#2A2522] bg-[#0D0708]/50 px-3 py-3 font-mono text-[11.5px] text-[#CFC6B4] hover:border-[#B00203] hover:bg-[rgb(79,18,32)]/40 hover:text-[#F4ECDC] ${
                  shortcuts.length === 0 ? 'w-full max-w-[260px]' : ''
                }`}
              >
                <Plus className="h-4 w-4 shrink-0 text-[#FF3B2F]" strokeWidth={2.4} />
                <span className="truncate">{t.addTile}</span>
              </button>
            </div>

            {shortcuts.length === 0 && !addingTile && (
              <p className="mt-3 text-center font-mono text-[11px] text-[#8C8478]">
                {t.emptyShortcutsHint}
              </p>
            )}

            {/* Inline Add Tile Form (saves to real bookmarks in localStorage) */}
            {addingTile && (
              <form
                onSubmit={handleAddTileSubmit}
                data-testid="newtab-add-tile-form"
                className="pixel-popover ecs-popover-enter mt-3 space-y-2.5 p-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#8C8478]">
                    {t.newTileHeading}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingTile(false);
                      setTileError(null);
                    }}
                    aria-label={t.close}
                    className="ecs-btn-anim ecs-x-spin flex h-6 w-6 items-center justify-center text-[#8C8478] hover:bg-[#B00203] hover:text-[#F4ECDC]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className={`grid gap-2 ${compact ? 'grid-cols-1' : 'grid-cols-2'}`}>
                  <input
                    type="text"
                    autoFocus
                    value={tileUrl}
                    onChange={(e) => {
                      setTileUrl(e.target.value);
                      if (tileError) setTileError(null);
                    }}
                    placeholder="https://github.com"
                    aria-label="URL"
                    data-testid="newtab-tile-url-input"
                    className="ecs-bare-input w-full border border-[#2A2522] bg-[#070606] px-2.5 py-2 font-mono text-[12px] text-[#F4ECDC] outline-none placeholder:text-[#8C8478] focus:border-[#B00203]"
                  />
                  <input
                    type="text"
                    value={tileTitle}
                    onChange={(e) => setTileTitle(e.target.value)}
                    placeholder={t.tileTitleOptional}
                    aria-label={t.tileTitleOptional}
                    data-testid="newtab-tile-title-input"
                    className="ecs-bare-input w-full border border-[#2A2522] bg-[#070606] px-2.5 py-2 font-mono text-[12px] text-[#F4ECDC] outline-none placeholder:text-[#8C8478] focus:border-[#B00203]"
                  />
                </div>
                {tileError && (
                  <div role="alert" className="font-mono text-[11px] text-[#FF3B2F]">
                    {tileError}
                  </div>
                )}
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAddingTile(false);
                      setTileError(null);
                    }}
                    className="ecs-btn-anim border border-[#2A2522] bg-[#1A1715] px-3 py-1.5 font-mono text-[11px] text-[#CFC6B4] hover:border-[#F4ECDC] hover:text-[#F4ECDC]"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="submit"
                    data-testid="newtab-tile-save-btn"
                    className="ecs-btn-anim pixel-btn-sm bg-[#F4ECDC] px-3 py-1.5 font-mono text-[11px] font-bold text-[#070606] hover:bg-[rgb(106,21,38)] hover:text-[#F4ECDC]"
                  >
                    {t.add}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>

      {/* Real local state footer */}
      {settings.newTabShowFooter && (
        <footer className="relative z-10 flex w-full shrink-0 flex-wrap items-center justify-center gap-x-5 gap-y-1 border-t border-[rgba(244,236,220,0.06)] px-4 py-2.5 font-mono text-[10.5px] text-[#8C8478]">
          <span>
            {t.tabsCount}:{' '}
            <strong className="tabular-nums text-[#CFC6B4]">{openTabCount}</strong>
          </span>
          <span className="flex items-center gap-1.5">
            <Bookmark className="h-3 w-3 text-[#FF3B2F]" strokeWidth={2} />
            {t.bookmarksCount}:{' '}
            <strong className="tabular-nums text-[#CFC6B4]">{bookmarks.length}</strong>
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="h-3 w-3 text-[#8C8478]" strokeWidth={2} />
            {t.historyCount}:{' '}
            <strong className="tabular-nums text-[#CFC6B4]">{history.length}</strong>
          </span>
          <span>
            {t.searchLabel}:{' '}
            <strong className="text-[#F4ECDC]">{activeEngine.name}</strong>
          </span>
        </footer>
      )}
    </section>
  );
}
