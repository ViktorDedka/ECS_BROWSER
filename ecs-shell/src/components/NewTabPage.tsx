import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Download,
  Plus,
  RotateCw,
  Search,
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
    return `${pad(h12)}:${pad(date.getMinutes())} ${suffix}`;
  }
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatClockDate(date: Date, locale: 'ru' | 'en'): string {
  try {
    return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'ru-RU', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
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

  // Sync clock every 15s (HH:MM format doesn't need per-second churn)
  useEffect(() => {
    if (!settings.newTabShowClock) return;
    setNow(new Date());
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 15_000);
    return () => window.clearInterval(timer);
  }, [settings.newTabShowClock]);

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
      className="ecs-scroll absolute z-[15] flex flex-col overflow-y-auto bg-[var(--bg-canvas)] text-[var(--text-primary)]"
    >
      {/* Optional safe user wallpaper */}
      {hasValidBgImage && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-25"
          style={{ backgroundImage: `url("${settings.newTabBackgroundImage}")` }}
        />
      )}

      {/* Main centered workspace */}
      <div
        style={zoom !== 100 ? { zoom: zoom / 100 } : undefined}
        className={`relative z-10 mx-auto flex w-full flex-1 flex-col items-center justify-center ${
          compact ? 'max-w-[520px] px-4 py-8' : 'max-w-[740px] px-6 py-12'
        }`}
      >
        {/* Minimalist HH:MM clock */}
        {settings.newTabShowClock && (
          <div
            data-testid="newtab-clock"
            className={`flex flex-col items-center text-center ${compact ? 'mb-4' : 'mb-6'}`}
          >
            <div className="font-mono text-[42px] font-medium leading-none tabular-nums tracking-[-0.02em] text-[var(--text-primary)] sm:text-[52px]">
              {formatClockTime(now, settings.clockFormat)}
            </div>
            <div className="mt-2 text-[13px] font-normal text-[var(--text-muted)] first-letter:uppercase">
              {formatClockDate(now, settings.locale)}
            </div>
          </div>
        )}

        {/* Understated ECS Wordmark */}
        {settings.newTabShowLogo && (
          <div className={`flex flex-col items-center ${compact ? 'mb-6' : 'mb-8'}`}>
            <div className="flex items-center gap-2">
              <span className="h-[7px] w-[7px] rounded-full bg-[var(--accent)]" aria-hidden="true" />
              <h1
                className={`font-semibold leading-none tracking-[-0.02em] text-[var(--text-primary)] ${
                  compact ? 'text-[18px]' : 'text-[22px]'
                }`}
              >
                ECS
              </h1>
            </div>
            {updateState && shouldShowUpdateCta(updateState) && onOpenUpdates && (
              <button
                type="button"
                data-testid="newtab-update-btn"
                onClick={onOpenUpdates}
                className="ecs-btn-anim relative mt-3 inline-flex items-center gap-2 overflow-hidden rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-[12.5px] font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]"
              >
                {updateState.status === 'downloading' && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 bg-[var(--accent-soft)] transition-[width] duration-200"
                    style={{ width: `${Math.max(0, Math.min(100, updateState.progress))}%` }}
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-2">
                  {updateState.status === 'downloaded' ? (
                    <RotateCw className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.6} />
                  ) : (
                    <Download
                      className={`h-3.5 w-3.5 text-[var(--accent)] ${
                        updateState.status === 'downloading' ? 'animate-pulse' : ''
                      }`}
                      strokeWidth={1.6}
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

        {/* Calm flat Search Bar */}
        <form
          onSubmit={handleSearchSubmit}
          data-testid="newtab-search-form"
          className={`relative w-full ${compact ? 'max-w-[440px]' : 'max-w-[580px]'}`}
        >
          <div className="flex items-center rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-colors duration-150 focus-within:border-[var(--border-strong)]">
            {/* Search Engine Switcher */}
            <div ref={enginePickerRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setEngineMenuOpen((prev) => !prev)}
                aria-label={`${t.defaultSearchTitle}: ${activeEngine.name}`}
                aria-haspopup="menu"
                aria-expanded={engineMenuOpen}
                data-testid="newtab-engine-btn"
                className="ecs-btn-anim flex h-[48px] items-center gap-1.5 rounded-l-[11px] border-r border-[var(--border-subtle)] px-3.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <SearchEngineIcon
                  engineId={searchEngineId}
                  className="h-[17px] w-[17px] shrink-0"
                />
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[var(--text-muted)] transition-transform duration-150 ${
                    engineMenuOpen ? 'rotate-180 text-[var(--text-primary)]' : ''
                  }`}
                  strokeWidth={1.6}
                />
              </button>

              {engineMenuOpen && (
                <div
                  role="menu"
                  aria-label={t.defaultSearchTitle}
                  className="ecs-popover ecs-popover-enter absolute left-0 top-[54px] z-30 w-[236px] overflow-hidden rounded-[10px] p-1.5"
                >
                  <div className="border-b border-[var(--border-subtle)] px-2.5 pb-1.5 pt-1 text-[12px] font-medium text-[var(--text-secondary)]">
                    {t.defaultSearchTitle}
                  </div>
                  <div className="ecs-scroll max-h-[300px] overflow-y-auto overflow-x-hidden pr-0.5 pt-1">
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
                          className={`ecs-menu-row flex w-full items-center gap-2.5 px-2.5 py-2 text-left text-[13px] ${
                            isSelected
                              ? 'bg-[var(--bg-hover)] text-[var(--text-primary)]'
                              : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          <SearchEngineIcon
                            engineId={engine.id}
                            className="h-[15px] w-[15px] shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-medium leading-tight text-[var(--text-primary)]">
                              {engine.name}
                            </div>
                            <div className="truncate font-mono text-[11px] leading-tight text-[var(--text-muted)]">
                              {engine.domain}
                            </div>
                          </div>
                          {isSelected && (
                            <Check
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

            <Search
              className="ml-3.5 h-4 w-4 shrink-0 text-[var(--text-muted)]"
              strokeWidth={1.5}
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
              className="ecs-bare-input h-[48px] min-w-0 flex-1 bg-transparent px-3 text-[14px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
            />

            <button
              type="submit"
              aria-label={t.go}
              title={t.go}
              className="ecs-btn-anim mr-2 flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-[7px] bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
            </button>
          </div>
        </form>

        {/* Clean borderless Quick Access tiles */}
        {settings.newTabShowShortcuts && (
          <div className={`w-full ${compact ? 'mt-7 max-w-[440px]' : 'mt-10 max-w-[660px]'}`}>
            <div
              data-testid="newtab-shortcuts-grid"
              className={`grid gap-2.5 ${
                shortcuts.length === 0
                  ? 'grid-cols-1 justify-items-center'
                  : compact
                    ? 'grid-cols-3'
                    : 'grid-cols-3 sm:grid-cols-4'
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
                  className="group relative flex min-w-0 cursor-grab rounded-[10px] bg-[var(--bg-surface)] transition-colors duration-150 hover:bg-[var(--bg-hover)] active:cursor-grabbing"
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
                    className="flex w-full min-w-0 flex-col items-center justify-center gap-2.5 px-3 py-4 text-center"
                  >
                    <FaviconIcon
                      favicon={tile.favicon}
                      faviconUrl={tile.faviconUrl}
                      className="h-6 w-6 shrink-0"
                    />
                    <span className="w-full truncate text-[13px] font-medium text-[var(--text-primary)]">
                      {tile.title}
                    </span>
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
                      className="ecs-btn-anim absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-[5px] text-[var(--text-muted)] opacity-0 transition-opacity hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] group-hover:opacity-100"
                    >
                      <X className="h-3 w-3" strokeWidth={1.6} />
                    </button>
                  )}
                </div>
              ))}

              {/* Calm Add Tile button */}
              <button
                type="button"
                data-testid="newtab-add-tile-btn"
                onClick={() => {
                  setTileError(null);
                  setAddingTile(true);
                }}
                className={`ecs-btn-anim flex min-h-[88px] flex-col items-center justify-center gap-2 rounded-[10px] border border-dashed border-[var(--border-subtle)] bg-transparent px-3 py-4 text-[12.5px] font-medium text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] ${
                  shortcuts.length === 0 ? 'w-full max-w-[200px]' : ''
                }`}
              >
                <Plus className="h-5 w-5 shrink-0" strokeWidth={1.5} />
                <span className="truncate">{t.addTile}</span>
              </button>
            </div>

            {shortcuts.length === 0 && !addingTile && (
              <p className="mt-4 text-center text-[12.5px] text-[var(--text-muted)]">
                {t.emptyShortcutsHint}
              </p>
            )}

            {/* Inline Add Tile Form */}
            {addingTile && (
              <form
                onSubmit={handleAddTileSubmit}
                data-testid="newtab-add-tile-form"
                className="ecs-popover ecs-popover-enter mt-4 space-y-3 rounded-[10px] p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-medium text-[var(--text-secondary)]">
                    {t.newTileHeading}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingTile(false);
                      setTileError(null);
                    }}
                    aria-label={t.close}
                    className="ecs-btn-anim flex h-6 w-6 items-center justify-center rounded-[6px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </button>
                </div>
                <div className={`grid gap-2.5 ${compact ? 'grid-cols-1' : 'grid-cols-2'}`}>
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
                    className="ecs-bare-input w-full rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-[12.5px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)]"
                  />
                  <input
                    type="text"
                    value={tileTitle}
                    onChange={(e) => setTileTitle(e.target.value)}
                    placeholder={t.tileTitleOptional}
                    aria-label={t.tileTitleOptional}
                    data-testid="newtab-tile-title-input"
                    className="ecs-bare-input w-full rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-[13px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)]"
                  />
                </div>
                {tileError && (
                  <div role="alert" className="text-[12px] text-[var(--accent)]">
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
                    className="ecs-btn-anim rounded-[7px] px-3 py-1.5 text-[12.5px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="submit"
                    data-testid="newtab-tile-save-btn"
                    className="ecs-btn-anim rounded-[7px] bg-[var(--accent)] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:opacity-90"
                  >
                    {t.add}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
