import { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Bookmark,
  Camera,
  Check,
  Clock,
  Columns2,
  Copy,
  Download,
  ExternalLink,
  Folder,
  FolderOpen,
  Lock,
  Mic,
  Minus,
  Moon,
  PanelLeft,
  PanelTop,
  Pause,
  Pin,
  PinOff,
  Play,
  Plus,
  RotateCw,
  Search,
  Settings,
  ShieldCheck,
  Star,
  Sun,
  Terminal,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  ActivePopover,
  BookmarkFolder,
  BookmarkItem,
  BrowserTab,
  DownloadItem,
  HistoryEntry,
  LocaleCode,
  MenuItemsConfig,
  OmniboxSuggestion,
  SearchEngineId,
  SearchEngineOption,
  SitePermissionState,
  TabLayout,
} from '../types/browser';
import type { PermissionKey, PermissionValue, ShellAppInfo } from '../types/electron';
import {
  BOOKMARK_DRAG_MIME,
  formatRelativeTime,
  getAllSearchEngines,
  parseUrlParts,
} from '../utils/browserState';
import { getShellStrings, localizeTabTitle } from '../utils/i18n';
import { EcsSelect } from './EcsSelect';
import { FaviconIcon, SearchEngineIcon } from './FaviconIcon';

const POPOVER_BASE = 'ecs-popover ecs-popover-enter z-50 rounded-[10px] text-[var(--text-primary)]';
const MENU_ROW = 'ecs-menu-row';
const SECTION_LABEL = 'text-[12px] font-medium text-[var(--text-secondary)]';

interface OmniboxSuggestionsProps {
  suggestions: OmniboxSuggestion[];
  selectedIndex: number;
  locale: LocaleCode;
  topOffset?: number;
  leftOffset?: number;
  rightOffset?: number;
  onSelect: (suggestion: OmniboxSuggestion) => void;
  onHover: (index: number) => void;
}

export function OmniboxSuggestions({
  suggestions,
  selectedIndex,
  locale,
  topOffset = 86,
  leftOffset = 112,
  rightOffset = 220,
  onSelect,
  onHover,
}: OmniboxSuggestionsProps) {
  if (suggestions.length === 0) return null;
  const t = getShellStrings(locale);

  return (
    <div
      role="listbox"
      aria-label={t.omniboxSuggestionsLabel}
      style={{
        top: `${topOffset}px`,
        left: `${leftOffset}px`,
        right: `${rightOffset}px`,
      }}
      className={`${POPOVER_BASE} absolute overflow-hidden p-1.5`}
    >
      {suggestions.map((item, idx) => {
        const isSelected = idx === selectedIndex;
        return (
          <button
            key={item.id}
            type="button"
            role="option"
            aria-selected={isSelected}
            onMouseDown={(e) => {
              e.preventDefault();
              onSelect(item);
            }}
            onMouseEnter={() => onHover(idx)}
            className={`flex w-full items-center gap-2.5 rounded-[7px] px-2.5 py-2 text-left text-[13px] transition-colors duration-120 ${
              isSelected
                ? 'bg-[var(--bg-hover)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span className="flex h-4 w-4 shrink-0 items-center justify-center">
              <FaviconIcon
                favicon={item.favicon}
                faviconUrl={item.faviconUrl}
                className="h-[14px] w-[14px]"
              />
            </span>
            <span className="min-w-0 flex-1 truncate font-medium text-[var(--text-primary)]">
              {item.title}
            </span>
            <span className="max-w-[260px] shrink-0 truncate font-mono text-[11.5px] text-[var(--text-muted)]">
              {item.subtitle}
            </span>
            {item.kind === 'tab' && (
              <span className="shrink-0 whitespace-nowrap text-[11.5px] font-medium text-[var(--accent)]">
                {t.switchToTab}
              </span>
            )}
            {item.kind === 'bookmark' && (
              <Star
                className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]"
                fill="currentColor"
                strokeWidth={1.5}
                aria-hidden="true"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

interface ChromePopoversProps {
  activePopover: ActivePopover;
  tabLayout: TabLayout;
  splitViewEnabled: boolean;
  tabs: BrowserTab[];
  activeTab: BrowserTab;
  searchEngineId: SearchEngineId;
  customSearchEngines: SearchEngineOption[];
  menuItems: MenuItemsConfig;
  locale: LocaleCode;
  openBookmarksInNewTab: boolean;
  bookmarks: BookmarkItem[];
  bookmarkFolders: BookmarkFolder[];
  history: HistoryEntry[];
  downloads: DownloadItem[];
  permissions: SitePermissionState;
  appInfo: ShellAppInfo | null;
  onClose: () => void;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onNewTab: (url?: string) => void;
  onOpenSettings: () => void;
  onNavigateActive: (url: string, title?: string) => void;
  onSelectSearchEngine: (id: SearchEngineId) => void;
  onToggleTabLayout: () => void;
  onToggleSplitView: () => void;
  onOpenCommandPalette: () => void;
  onOpenFindInPage: () => void;
  onSleepInactiveTabs: () => void;
  onReload: () => void;
  onZoomStep: (direction: 'in' | 'out' | 'reset') => void;
  onRemoveBookmark: (id: string) => void;
  onClearHistory: () => void;
  onPauseDownload: (id: string) => void;
  onResumeDownload: (id: string) => void;
  onCancelDownload: (id: string) => void;
  onOpenDownload: (id: string) => void;
  onShowDownloadInFolder: (id: string) => void;
  onRemoveDownload: (id: string) => void;
  onClearCompletedDownloads: () => void;
  onUpdatePermission: (key: PermissionKey, value: PermissionValue) => void;
  onOpenExternal: (url: string) => void;
  onOpenPopover: (popover: ActivePopover) => void;
}

export function ChromePopovers({
  activePopover,
  tabLayout,
  splitViewEnabled,
  tabs,
  activeTab,
  searchEngineId,
  customSearchEngines,
  menuItems,
  locale,
  openBookmarksInNewTab,
  bookmarks,
  bookmarkFolders,
  history,
  downloads,
  permissions,
  appInfo,
  onClose,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onOpenSettings,
  onNavigateActive,
  onSelectSearchEngine,
  onToggleTabLayout,
  onToggleSplitView,
  onOpenCommandPalette,
  onOpenFindInPage,
  onSleepInactiveTabs,
  onReload,
  onZoomStep,
  onRemoveBookmark,
  onClearHistory,
  onPauseDownload,
  onResumeDownload,
  onCancelDownload,
  onOpenDownload,
  onShowDownloadInFolder,
  onRemoveDownload,
  onClearCompletedDownloads,
  onUpdatePermission,
  onOpenExternal,
  onOpenPopover,
}: ChromePopoversProps) {
  const [tabQuery, setTabQuery] = useState('');
  const [bookmarkQuery, setBookmarkQuery] = useState('');
  const [bmContextMenu, setBmContextMenu] = useState<{
    bookmark: BookmarkItem;
    x: number;
    y: number;
  } | null>(null);

  if (!activePopover) return null;

  const t = getShellStrings(locale);
  const allEngines = getAllSearchEngines(customSearchEngines);
  const isVertical = tabLayout === 'vertical';
  const popoverTop = isVertical ? 'top-[48px]' : 'top-[88px]';
  const urlParts = parseUrlParts(activeTab.url);
  const canOpenExternal = /^https?:\/\//i.test(activeTab.url);

  if (activePopover === 'about') {
    return (
      <div
        role="dialog"
        aria-label={t.aboutEcsShell}
        className={`${POPOVER_BASE} absolute left-2.5 top-[44px] w-[312px] p-4`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-[7px] w-[7px] rounded-full bg-[var(--accent)]" aria-hidden="true" />
              <span className="text-[15px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                ECS Shell
              </span>
            </div>
            <div className="mt-1 text-[12px] text-[var(--text-muted)]">{t.electronDesktopBrowser}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="ecs-btn-anim flex h-6 w-6 items-center justify-center rounded-[6px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.6} />
          </button>
        </div>

        <div className="mt-3.5 space-y-2 border-t border-[var(--border-subtle)] pt-3 text-[12.5px]">
          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span>{t.rendererLabel}</span>
            <span className="font-mono text-[12px] text-[var(--text-primary)]">&lt;webview&gt; persist:ecs</span>
          </div>
          {appInfo ? (
            <>
              <div className="flex items-center justify-between text-[var(--text-secondary)]">
                <span>{t.appLabel}</span>
                <span className="font-mono text-[12px] tabular-nums text-[var(--text-primary)]">{appInfo.version}</span>
              </div>
              <div className="flex items-center justify-between text-[var(--text-secondary)]">
                <span>Electron</span>
                <span className="font-mono text-[12px] tabular-nums text-[var(--text-primary)]">{appInfo.electron}</span>
              </div>
              <div className="flex items-center justify-between text-[var(--text-secondary)]">
                <span>Chromium</span>
                <span className="font-mono text-[12px] tabular-nums text-[var(--text-primary)]">{appInfo.chrome}</span>
              </div>
              <div className="flex items-center justify-between text-[var(--text-secondary)]">
                <span>Node.js</span>
                <span className="font-mono text-[12px] tabular-nums text-[var(--text-primary)]">{appInfo.node}</span>
              </div>
              <div className="flex items-center justify-between text-[var(--text-secondary)]">
                <span>{t.platformLabel}</span>
                <span className="font-mono text-[12px] text-[var(--text-primary)]">
                  {appInfo.platform} / {appInfo.arch}
                </span>
              </div>
            </>
          ) : (
            <div className="text-[12px] text-[var(--text-muted)]">
              {t.runElectronHint}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (activePopover === 'tabSearch') {
    const filtered = tabs.filter(
      (item) =>
        item.title.toLowerCase().includes(tabQuery.trim().toLowerCase()) ||
        item.url.toLowerCase().includes(tabQuery.trim().toLowerCase()),
    );
    return (
      <div
        role="dialog"
        aria-label={t.searchOpenTabs}
        className={`${POPOVER_BASE} absolute right-[132px] top-[44px] w-[320px] overflow-hidden`}
      >
        <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] px-3 py-2.5">
          <Search className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
          <input
            type="text"
            autoFocus
            value={tabQuery}
            onChange={(e) => setTabQuery(e.target.value)}
            placeholder={t.filterOpenTabs}
            aria-label={t.filterOpenTabs}
            className="ecs-bare-input w-full bg-transparent text-[13px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
          />
        </div>
        <div className="ecs-scroll max-h-[280px] overflow-y-auto p-1.5">
          {filtered.length === 0 ? (
            <div className="px-3 py-6 text-center text-[12.5px] text-[var(--text-muted)]">
              {t.noMatchingTabs}
            </div>
          ) : (
            filtered.map((tab) => {
              const isActive = tab.id === activeTab.id;
              return (
                <div
                  key={tab.id}
                  className={`ecs-menu-row group flex items-center gap-2 px-2.5 py-2 text-[13px] ${
                    isActive ? 'bg-[var(--bg-hover)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTab(tab.id);
                      onClose();
                    }}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <FaviconIcon
                      favicon={tab.favicon}
                      faviconUrl={tab.faviconUrl}
                      className="h-3.5 w-3.5 shrink-0"
                    />
                    <span className="truncate font-medium text-[var(--text-primary)]">
                      {localizeTabTitle(tab, locale)}
                    </span>
                    {tab.sleeping && <Moon className="h-3 w-3 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />}
                  </button>
                  {!tab.pinned && (
                    <button
                      type="button"
                      onClick={() => onCloseTab(tab.id)}
                      aria-label={`${t.closeTab}: ${tab.title}`}
                      className="ecs-btn-anim flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                    >
                      <X className="h-3 w-3" strokeWidth={1.6} />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  if (activePopover === 'siteInfo') {
    const permOptions: { value: PermissionValue; label: string }[] = [
      { value: 'ask', label: t.permAskDeny },
      { value: 'allow', label: t.permAllow },
      { value: 'block', label: t.permBlock },
    ];
    return (
      <div
        role="dialog"
        aria-label={t.siteInfoLabel}
        className={`${POPOVER_BASE} absolute ${isVertical ? 'left-[208px]' : 'left-[112px]'} ${popoverTop} w-[332px]`}
      >
        <div className="border-b border-[var(--border-subtle)] px-4 py-3">
          <div className="flex items-center gap-2">
            {urlParts.security === 'secure' && (
              <Lock className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.6} />
            )}
            {urlParts.security === 'internal' && (
              <ShieldCheck className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.6} />
            )}
            {urlParts.security === 'insecure' && (
              <AlertTriangle className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.6} />
            )}
            <span className="truncate font-mono text-[12.5px] font-medium text-[var(--text-primary)]">
              {urlParts.host || activeTab.url}
            </span>
          </div>
          <p className="mt-1.5 text-[12px] leading-snug text-[var(--text-muted)]">
            {urlParts.security === 'secure' && t.httpsDesc}
            {urlParts.security === 'internal' && t.internalDesc}
            {urlParts.security === 'insecure' && t.insecureDesc}
          </p>
        </div>

        <div className="space-y-2.5 px-4 py-3 text-[13px]">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-[var(--text-secondary)]">
              <Camera className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
              {t.permCamera}
            </span>
            <EcsSelect
              ariaLabel={t.permCamera}
              size="sm"
              minWidthClassName="min-w-[144px]"
              value={permissions.camera}
              options={permOptions}
              onChange={(val) => onUpdatePermission('camera', val)}
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-[var(--text-secondary)]">
              <Mic className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
              {t.permMicrophone}
            </span>
            <EcsSelect
              ariaLabel={t.permMicrophone}
              size="sm"
              minWidthClassName="min-w-[144px]"
              value={permissions.microphone}
              options={permOptions}
              onChange={(val) => onUpdatePermission('microphone', val)}
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-[var(--text-secondary)]">
              <Bell className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
              {t.permNotifications}
            </span>
            <EcsSelect
              ariaLabel={t.permNotifications}
              size="sm"
              minWidthClassName="min-w-[144px]"
              value={permissions.notifications}
              options={permOptions}
              onChange={(val) => onUpdatePermission('notifications', val)}
            />
          </div>
          {canOpenExternal && (
            <button
              type="button"
              onClick={() => {
                onOpenExternal(activeTab.url);
                onClose();
              }}
              className={`mt-1 flex w-full items-center gap-2 border-t border-[var(--border-subtle)] px-2 py-2 pt-2.5 text-[13px] text-[var(--text-secondary)] ${MENU_ROW}`}
            >
              <ExternalLink className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
              <span>{t.openInSystemBrowser}</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  if (activePopover === 'searchEngine') {
    return (
      <div
        role="menu"
        aria-label={t.defaultSearchTitle}
        className={`${POPOVER_BASE} absolute ${isVertical ? 'left-[240px]' : 'left-[144px]'} ${popoverTop} w-[256px] overflow-hidden p-1.5`}
      >
        <div className={`${SECTION_LABEL} border-b border-[var(--border-subtle)] px-2.5 pb-2 pt-1`}>
          {t.defaultSearchTitle}
        </div>
        <div className="ecs-scroll max-h-[320px] overflow-y-auto overflow-x-hidden pr-0.5 pt-1">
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
                  onClose();
                }}
                className={`ecs-menu-row flex w-full items-center gap-2.5 px-2.5 py-2 text-left text-[13px] ${
                  isSelected ? 'bg-[var(--bg-hover)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
                }`}
              >
                <SearchEngineIcon engineId={engine.id} className="h-[15px] w-[15px] shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium leading-tight text-[var(--text-primary)]">
                    {engine.name}
                  </div>
                  <div className="truncate font-mono text-[11px] leading-tight text-[var(--text-muted)]">
                    {engine.domain}
                  </div>
                </div>
                {isSelected && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" strokeWidth={1.8} />
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (activePopover === 'zoom') {
    return (
      <div
        role="dialog"
        aria-label={t.zoomLevel}
        className={`${POPOVER_BASE} absolute ${isVertical ? 'right-[300px]' : 'right-[170px]'} ${popoverTop} flex items-center gap-1.5 px-2.5 py-2`}
      >
        <button
          type="button"
          onClick={() => onZoomStep('out')}
          aria-label={t.zoomOut}
          className="ecs-btn-anim flex h-7 w-7 items-center justify-center rounded-[7px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          <Minus className="h-3.5 w-3.5" strokeWidth={1.6} />
        </button>
        <span className="min-w-[48px] text-center font-mono text-[12.5px] font-medium tabular-nums text-[var(--text-primary)]">
          {activeTab.zoom}%
        </span>
        <button
          type="button"
          onClick={() => onZoomStep('in')}
          aria-label={t.zoomIn}
          className="ecs-btn-anim flex h-7 w-7 items-center justify-center rounded-[7px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
        </button>
        <button
          type="button"
          onClick={() => onZoomStep('reset')}
          className="ecs-btn-anim ml-1 rounded-[7px] bg-[var(--bg-surface)] px-2.5 py-1 text-[12px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          {t.reset}
        </button>
      </div>
    );
  }

  if (activePopover === 'bookmark') {
    const q = bookmarkQuery.trim().toLowerCase();
    const visible = bookmarks.filter(
      (b) => !q || b.title.toLowerCase().includes(q) || b.url.toLowerCase().includes(q),
    );
    return (
      <>
        <div
          role="dialog"
          aria-label={t.bookmarks}
          onClick={() => {
            if (bmContextMenu) setBmContextMenu(null);
          }}
          className={`${POPOVER_BASE} absolute ${isVertical ? 'right-[196px]' : 'right-[64px]'} ${popoverTop} w-[340px] overflow-hidden`}
        >
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3.5 py-2.5">
            <div className={`flex items-center gap-2 ${SECTION_LABEL}`}>
              <Bookmark className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={1.5} />
              <span>{t.bookmarks}</span>
            </div>
            <button
              type="button"
              onClick={() => onOpenPopover('bookmarkTree')}
              className="ecs-btn-anim flex items-center gap-1.5 rounded-[6px] px-2 py-1 text-[12px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <Folder className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>{t.foldersBtn}</span>
            </button>
          </div>
          <div className="border-b border-[var(--border-subtle)] px-3 py-2">
            <input
              type="text"
              value={bookmarkQuery}
              onChange={(e) => setBookmarkQuery(e.target.value)}
              placeholder={t.searchBookmarksPlaceholder}
              aria-label={t.searchBookmarksPlaceholder}
              className="ecs-bare-input w-full rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[13px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)]"
            />
          </div>
          <div
            data-testid="bookmarks-scroll-list"
            className="ecs-scroll max-h-[300px] overflow-y-auto p-1.5"
          >
            {bookmarkFolders.length > 0 && !q && (
              <div className="flex flex-wrap items-center gap-2.5 px-2.5 pb-1.5 pt-0.5 text-[12px] text-[var(--text-muted)]">
                {bookmarkFolders.slice(0, 6).map((folder) => (
                  <span key={folder.id} className="flex items-center gap-1">
                    <Folder className="h-3 w-3 text-[var(--text-muted)]" strokeWidth={1.5} />
                    {folder.title}
                  </span>
                ))}
              </div>
            )}
            {visible.length === 0 ? (
              <div className="px-3 py-6 text-center text-[12.5px] text-[var(--text-muted)]">
                {bookmarks.length === 0 ? t.noBookmarksHint : t.noBookmarksMatch}
              </div>
            ) : (
              visible.map((bm) => (
                <div
                  key={bm.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = 'copyMove';
                    e.dataTransfer.setData(
                      BOOKMARK_DRAG_MIME,
                      JSON.stringify({
                        bookmarkId: bm.id,
                        url: bm.url,
                        title: bm.title,
                        favicon: bm.favicon,
                        faviconUrl: bm.faviconUrl,
                      }),
                    );
                    e.dataTransfer.setData('text/plain', bm.url);
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setBmContextMenu({ bookmark: bm, x: e.clientX, y: e.clientY });
                  }}
                  className={`group flex items-center gap-2.5 px-2.5 py-2 text-[13px] ${MENU_ROW}`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (openBookmarksInNewTab) {
                        onNewTab(bm.url);
                      } else {
                        onNavigateActive(bm.url, bm.title);
                      }
                      onClose();
                    }}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <FaviconIcon favicon={bm.favicon} faviconUrl={bm.faviconUrl} className="h-3.5 w-3.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium text-[var(--text-primary)]">{bm.title}</div>
                      <div className="truncate font-mono text-[11px] text-[var(--text-muted)]">{bm.url}</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveBookmark(bm.id)}
                    aria-label={`${t.removeBookmark}: ${bm.title}`}
                    className="ecs-btn-anim flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] text-[var(--text-muted)] opacity-0 transition-opacity hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {bmContextMenu && (
          <div
            role="menu"
            aria-label={`Bookmark actions for ${bmContextMenu.bookmark.title}`}
            style={{
              left: `${Math.min(bmContextMenu.x, window.innerWidth - 220)}px`,
              top: `${Math.min(bmContextMenu.y, window.innerHeight - 160)}px`,
            }}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            className={`${POPOVER_BASE} fixed w-[212px] p-1.5 text-[13px]`}
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onNewTab(bmContextMenu.bookmark.url);
                setBmContextMenu(null);
                onClose();
              }}
              className={`flex w-full items-center gap-2.5 px-2.5 py-1.5 text-[var(--text-primary)] ${MENU_ROW}`}
            >
              <Plus className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={1.5} />
              {t.openInNewTab}
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onToggleTabLayout();
                setBmContextMenu(null);
                onClose();
              }}
              className={`flex w-full items-center gap-2.5 px-2.5 py-1.5 text-[var(--text-primary)] ${MENU_ROW}`}
            >
              {tabLayout === 'vertical' ? (
                <PanelTop className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={1.5} />
              ) : (
                <PanelLeft className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={1.5} />
              )}
              {tabLayout === 'vertical' ? t.horizontalTabs : t.verticalTabs}
            </button>
            <div className="my-1 h-px bg-[var(--border-subtle)]" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onRemoveBookmark(bmContextMenu.bookmark.id);
                setBmContextMenu(null);
              }}
              className={`flex w-full items-center gap-2.5 px-2.5 py-1.5 text-[var(--text-secondary)] hover:text-[var(--accent)] ${MENU_ROW}`}
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              {t.removeBookmark}
            </button>
          </div>
        )}
      </>
    );
  }

  if (activePopover === 'history') {
    return (
      <div
        role="dialog"
        aria-label={t.history}
        className={`${POPOVER_BASE} absolute ${isVertical ? 'right-[166px]' : 'right-[36px]'} ${popoverTop} w-[348px] overflow-hidden`}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3.5 py-2.5">
          <div className={`flex items-center gap-2 ${SECTION_LABEL}`}>
            <Clock className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={1.5} />
            <span>{t.history}</span>
          </div>
          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="ecs-btn-anim rounded-[6px] px-2 py-0.5 text-[12px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              {t.clear}
            </button>
          )}
        </div>
        <div className="ecs-scroll max-h-[300px] overflow-y-auto p-1.5">
          {history.length === 0 ? (
            <div className="px-4 py-6 text-center text-[12.5px] text-[var(--text-muted)]">
              {t.noHistory}
            </div>
          ) : (
            history.map((entry, idx) => (
              <button
                key={`${entry.url}-${idx}`}
                type="button"
                onClick={() => {
                  onNavigateActive(entry.url, entry.title);
                  onClose();
                }}
                className={`flex w-full items-center gap-2.5 px-2.5 py-2 text-left text-[13px] ${MENU_ROW}`}
              >
                <FaviconIcon
                  favicon={entry.favicon}
                  faviconUrl={entry.faviconUrl}
                  className="h-3.5 w-3.5 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-[var(--text-primary)]">{entry.title}</div>
                  <div className="truncate font-mono text-[11px] text-[var(--text-muted)]">{entry.url}</div>
                </div>
                <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                  {formatRelativeTime(entry.timestamp)}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    );
  }

  if (activePopover === 'downloads') {
    const hasCompleted = downloads.some(
      (d) => d.status === 'completed' || d.status === 'canceled' || d.status === 'interrupted',
    );
    return (
      <div
        role="dialog"
        aria-label={t.downloads}
        className={`${POPOVER_BASE} absolute ${isVertical ? 'right-[230px]' : 'right-[96px]'} ${popoverTop} w-[360px] overflow-hidden`}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3.5 py-2.5">
          <div className={`flex items-center gap-2 ${SECTION_LABEL}`}>
            <Download className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={1.5} />
            <span>{t.downloads}</span>
          </div>
          {hasCompleted && (
            <button
              type="button"
              onClick={onClearCompletedDownloads}
              className="ecs-btn-anim rounded-[6px] px-2 py-0.5 text-[12px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              {t.clearDone}
            </button>
          )}
        </div>
        <div className="ecs-scroll max-h-[300px] overflow-y-auto p-1.5">
          {downloads.length === 0 ? (
            <div className="px-4 py-6 text-center text-[12.5px] text-[var(--text-muted)]">
              {t.noDownloads}
            </div>
          ) : (
            downloads.map((dl) => (
              <div key={dl.id} className={`flex flex-col gap-1.5 px-2.5 py-2.5 ${MENU_ROW}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[13px] font-medium text-[var(--text-primary)]">
                    {dl.filename}
                  </span>
                  <div className="flex shrink-0 items-center gap-0.5">
                    {dl.status === 'downloading' && (
                      <button
                        type="button"
                        onClick={() => onPauseDownload(dl.id)}
                        aria-label={`${t.dlPause}: ${dl.filename}`}
                        title={t.dlPause}
                        className="flex h-6 w-6 items-center justify-center rounded-[5px] text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                      >
                        <Pause className="h-3 w-3" strokeWidth={1.6} />
                      </button>
                    )}
                    {dl.status === 'paused' && dl.canResume && (
                      <button
                        type="button"
                        onClick={() => onResumeDownload(dl.id)}
                        aria-label={`${t.dlResume}: ${dl.filename}`}
                        title={t.dlResume}
                        className="flex h-6 w-6 items-center justify-center rounded-[5px] text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                      >
                        <Play className="h-3 w-3" strokeWidth={1.6} />
                      </button>
                    )}
                    {(dl.status === 'downloading' || dl.status === 'paused') && (
                      <button
                        type="button"
                        onClick={() => onCancelDownload(dl.id)}
                        aria-label={`${t.dlCancel}: ${dl.filename}`}
                        title={t.dlCancel}
                        className="flex h-6 w-6 items-center justify-center rounded-[5px] text-[var(--text-muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                      >
                        <X className="h-3 w-3" strokeWidth={1.6} />
                      </button>
                    )}
                    {dl.status === 'completed' && (
                      <>
                        <button
                          type="button"
                          onClick={() => onOpenDownload(dl.id)}
                          aria-label={`${t.dlOpenFile}: ${dl.filename}`}
                          title={t.dlOpenFile}
                          className="flex h-6 w-6 items-center justify-center rounded-[5px] text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                        >
                          <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onShowDownloadInFolder(dl.id)}
                          aria-label={`${t.dlShowInFolder}: ${dl.filename}`}
                          title={t.dlShowInFolder}
                          className="flex h-6 w-6 items-center justify-center rounded-[5px] text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                        >
                          <FolderOpen className="h-3 w-3" strokeWidth={1.5} />
                        </button>
                      </>
                    )}
                    {dl.status !== 'downloading' && dl.status !== 'paused' && (
                      <button
                        type="button"
                        onClick={() => onRemoveDownload(dl.id)}
                        aria-label={`${t.dlRemove}: ${dl.filename}`}
                        title={t.dlRemove}
                        className="flex h-6 w-6 items-center justify-center rounded-[5px] text-[var(--text-muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                      >
                        <Trash2 className="h-3 w-3" strokeWidth={1.5} />
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-muted)]">
                  <span className="tabular-nums text-[var(--text-secondary)]">{dl.sizeLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{dl.origin}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {dl.status === 'paused'
                      ? t.dlPaused
                      : dl.status === 'canceled'
                        ? t.dlCanceled
                        : dl.status === 'interrupted'
                          ? t.dlInterrupted
                          : dl.timestamp}
                  </span>
                </div>
                {(dl.status === 'downloading' || dl.status === 'paused') && (
                  <div className="h-[4px] w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
                    <div
                      className={`h-full rounded-full transition-all duration-150 ${
                        dl.status === 'paused' ? 'bg-[var(--text-muted)]' : 'bg-[var(--accent)]'
                      }`}
                      style={{ width: `${Math.max(2, dl.progress)}%` }}
                    />
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (activePopover === 'mainMenu') {
    const hasTopItems =
      menuItems.newTab ||
      menuItems.reload ||
      menuItems.commandPalette ||
      menuItems.findInPage ||
      menuItems.splitView ||
      menuItems.sleepInactive ||
      menuItems.tabLayout;
    const hasLibraryItems = menuItems.bookmarks || menuItems.history || menuItems.downloads;

    return (
      <div
        role="menu"
        aria-label={t.moreActions}
        data-testid="main-menu-popover"
        className={`${POPOVER_BASE} absolute ${isVertical ? 'right-[140px]' : 'right-2.5'} ${popoverTop} w-[264px] p-1.5 text-[13px]`}
      >
        {menuItems.newTab && (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onNewTab();
              onClose();
            }}
            className={`flex w-full items-center justify-between px-2.5 py-2 text-[var(--text-primary)] ${MENU_ROW}`}
          >
            <span className="flex items-center gap-2.5">
              <Plus className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={1.6} />
              {t.newTab}
            </span>
            <span className="font-mono text-[11px] text-[var(--text-muted)]">Ctrl+T</span>
          </button>
        )}
        {menuItems.reload && (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onReload();
              onClose();
            }}
            className={`flex w-full items-center justify-between px-2.5 py-2 text-[var(--text-primary)] ${MENU_ROW}`}
          >
            <span className="flex items-center gap-2.5">
              <RotateCw className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={1.5} />
              {t.reload}
            </span>
            <span className="font-mono text-[11px] text-[var(--text-muted)]">Ctrl+R</span>
          </button>
        )}
        {menuItems.commandPalette && (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onOpenCommandPalette();
              onClose();
            }}
            className={`flex w-full items-center justify-between px-2.5 py-2 text-[var(--text-primary)] ${MENU_ROW}`}
          >
            <span className="flex items-center gap-2.5">
              <Terminal className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={1.5} />
              {t.commandPalette}
            </span>
            <span className="font-mono text-[11px] text-[var(--text-muted)]">Ctrl+K</span>
          </button>
        )}
        {menuItems.findInPage && (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onOpenFindInPage();
              onClose();
            }}
            className={`flex w-full items-center justify-between px-2.5 py-2 text-[var(--text-primary)] ${MENU_ROW}`}
          >
            <span className="flex items-center gap-2.5">
              <Search className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={1.5} />
              {t.findInPage}
            </span>
            <span className="font-mono text-[11px] text-[var(--text-muted)]">Ctrl+F</span>
          </button>
        )}
        {menuItems.splitView && (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onToggleSplitView();
              onClose();
            }}
            className={`flex w-full items-center justify-between px-2.5 py-2 text-[var(--text-primary)] ${MENU_ROW}`}
          >
            <span className="flex items-center gap-2.5">
              <Columns2 className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={1.5} />
              {splitViewEnabled ? t.exitSplitView : t.splitView}
            </span>
          </button>
        )}
        {menuItems.sleepInactive && (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onSleepInactiveTabs();
              onClose();
            }}
            className={`flex w-full items-center justify-between px-2.5 py-2 text-[var(--text-secondary)] ${MENU_ROW}`}
          >
            <span className="flex items-center gap-2.5">
              <Moon className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
              {t.sleepInactiveTabs}
            </span>
          </button>
        )}
        {menuItems.tabLayout && (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onToggleTabLayout();
              onClose();
            }}
            className={`flex w-full items-center justify-between px-2.5 py-2 text-[var(--text-primary)] ${MENU_ROW}`}
          >
            <span className="flex items-center gap-2.5">
              {tabLayout === 'vertical' ? (
                <PanelTop className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={1.5} />
              ) : (
                <PanelLeft className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={1.5} />
              )}
              {tabLayout === 'vertical' ? t.horizontalTabs : t.verticalTabs}
            </span>
          </button>
        )}

        {hasTopItems && menuItems.zoom && (
          <div className="my-1.5 h-px bg-[var(--border-subtle)]" />
        )}

        {menuItems.zoom && (
          <div className="flex items-center justify-between px-2.5 py-1.5">
            <span className={SECTION_LABEL}>
              {t.zoom.charAt(0).toUpperCase() + t.zoom.slice(1).toLowerCase()}
            </span>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => onZoomStep('out')}
                aria-label={t.zoomOut}
                className="ecs-btn-anim flex h-6 w-6 items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <Minus className="h-3 w-3" strokeWidth={1.6} />
              </button>
              <button
                type="button"
                onClick={() => onZoomStep('reset')}
                className="ecs-btn-anim min-w-[44px] rounded-[6px] px-1 py-0.5 font-mono text-[11.5px] tabular-nums text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              >
                {activeTab.zoom}%
              </button>
              <button
                type="button"
                onClick={() => onZoomStep('in')}
                aria-label={t.zoomIn}
                className="ecs-btn-anim flex h-6 w-6 items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <Plus className="h-3 w-3" strokeWidth={1.6} />
              </button>
            </div>
          </div>
        )}

        {(hasTopItems || menuItems.zoom) && hasLibraryItems && (
          <div className="my-1.5 h-px bg-[var(--border-subtle)]" />
        )}

        {menuItems.bookmarks && (
          <button
            type="button"
            role="menuitem"
            onClick={() => onOpenPopover('bookmark')}
            className={`flex w-full items-center justify-between px-2.5 py-2 text-[var(--text-secondary)] ${MENU_ROW}`}
          >
            <span className="flex items-center gap-2.5">
              <Bookmark className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
              {t.bookmarks}
            </span>
          </button>
        )}
        {menuItems.history && (
          <button
            type="button"
            role="menuitem"
            onClick={() => onOpenPopover('history')}
            className={`flex w-full items-center justify-between px-2.5 py-2 text-[var(--text-secondary)] ${MENU_ROW}`}
          >
            <span className="flex items-center gap-2.5">
              <Clock className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
              {t.history}
            </span>
          </button>
        )}
        {menuItems.downloads && (
          <button
            type="button"
            role="menuitem"
            onClick={() => onOpenPopover('downloads')}
            className={`flex w-full items-center justify-between px-2.5 py-2 text-[var(--text-secondary)] ${MENU_ROW}`}
          >
            <span className="flex items-center gap-2.5">
              <Download className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
              {t.downloads}
            </span>
          </button>
        )}

        <div className="my-1.5 h-px bg-[var(--border-subtle)]" />

        <button
          type="button"
          role="menuitem"
          data-testid="menu-settings-btn"
          onClick={() => {
            onOpenSettings();
            onClose();
          }}
          className={`flex w-full items-center justify-between px-2.5 py-2 text-[var(--text-primary)] ${MENU_ROW}`}
        >
          <span className="flex items-center gap-2.5">
            <Settings className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={1.5} />
            {t.settings}
          </span>
          <span className="font-mono text-[11px] text-[var(--text-muted)]">Ctrl+,</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => onOpenPopover('about')}
          className={`flex w-full items-center justify-between px-2.5 py-2 text-[var(--text-secondary)] ${MENU_ROW}`}
        >
          <span className="flex items-center gap-2.5">
            <ExternalLink className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
            {t.aboutEcsShell}
          </span>
          <ArrowUpRight className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
        </button>
      </div>
    );
  }

  return null;
}

interface TabContextMenuProps {
  x: number;
  y: number;
  tab: BrowserTab;
  tabLayout: TabLayout;
  locale: LocaleCode;
  totalTabs: number;
  onClose: () => void;
  onReload: (id: string) => void;
  onDuplicate: (id: string) => void;
  onTogglePin: (id: string) => void;
  onToggleMute: (id: string) => void;
  onToggleSleep: (id: string) => void;
  onOpenInSplit: (id: string) => void;
  onToggleTabLayout: () => void;
  onCloseTab: (id: string) => void;
  onCloseOthers: (id: string) => void;
}

export function TabContextMenu({
  x,
  y,
  tab,
  tabLayout,
  locale,
  totalTabs,
  onClose,
  onReload,
  onDuplicate,
  onTogglePin,
  onToggleMute,
  onToggleSleep,
  onOpenInSplit,
  onToggleTabLayout,
  onCloseTab,
  onCloseOthers,
}: TabContextMenuProps) {
  const t = getShellStrings(locale);
  const safeLeft = Math.min(x, window.innerWidth - 224);
  const safeTop = Math.min(y, tabLayout === 'vertical' ? window.innerHeight - 310 : 82);

  return (
    <div
      role="menu"
      aria-label={tab.title}
      style={{ left: `${Math.max(8, safeLeft)}px`, top: `${Math.max(38, safeTop)}px` }}
      onMouseDown={(e) => e.stopPropagation()}
      className={`${POPOVER_BASE} fixed w-[228px] p-1.5 text-[13px]`}
    >
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onReload(tab.id);
          onClose();
        }}
        className={`flex w-full items-center gap-2.5 px-2.5 py-1.5 text-[var(--text-primary)] ${MENU_ROW}`}
      >
        <RotateCw className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={1.5} />
        {t.reload}
      </button>
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onDuplicate(tab.id);
          onClose();
        }}
        className={`flex w-full items-center gap-2.5 px-2.5 py-1.5 text-[var(--text-secondary)] ${MENU_ROW}`}
      >
        <Copy className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
        {t.duplicateTab}
      </button>
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onTogglePin(tab.id);
          onClose();
        }}
        className={`flex w-full items-center gap-2.5 px-2.5 py-1.5 text-[var(--text-secondary)] ${MENU_ROW}`}
      >
        {tab.pinned ? (
          <PinOff className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
        ) : (
          <Pin className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
        )}
        {tab.pinned ? t.unpinTab : t.pinTab}
      </button>
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onToggleMute(tab.id);
          onClose();
        }}
        className={`flex w-full items-center gap-2.5 px-2.5 py-1.5 text-[var(--text-secondary)] ${MENU_ROW}`}
      >
        {tab.muted ? (
          <Volume2 className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
        ) : (
          <VolumeX className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
        )}
        {tab.muted ? t.unmuteTab : t.muteTab}
      </button>
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onToggleSleep(tab.id);
          onClose();
        }}
        className={`flex w-full items-center gap-2.5 px-2.5 py-1.5 text-[var(--text-secondary)] ${MENU_ROW}`}
      >
        {tab.sleeping ? (
          <Sun className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={1.5} />
        ) : (
          <Moon className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
        )}
        {tab.sleeping ? t.wakeTab : t.sleepTab}
      </button>
      {totalTabs > 1 && (
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onOpenInSplit(tab.id);
            onClose();
          }}
          className={`flex w-full items-center gap-2.5 px-2.5 py-1.5 text-[var(--text-secondary)] ${MENU_ROW}`}
        >
          <Columns2 className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
          {t.openInSplitView}
        </button>
      )}
      <div className="my-1 h-px bg-[var(--border-subtle)]" />
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onToggleTabLayout();
          onClose();
        }}
        className={`flex w-full items-center gap-2.5 px-2.5 py-1.5 text-[var(--text-primary)] ${MENU_ROW}`}
      >
        {tabLayout === 'vertical' ? (
          <PanelTop className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={1.5} />
        ) : (
          <PanelLeft className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={1.5} />
        )}
        {tabLayout === 'vertical' ? t.horizontalTabs : t.verticalTabs}
      </button>
      <div className="my-1 h-px bg-[var(--border-subtle)]" />
      {!tab.pinned && (
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onCloseTab(tab.id);
            onClose();
          }}
          className={`flex w-full items-center justify-between px-2.5 py-1.5 text-[var(--text-primary)] hover:text-[var(--accent)] ${MENU_ROW}`}
        >
          <span className="flex items-center gap-2.5">
            <X className="h-3.5 w-3.5" strokeWidth={1.5} />
            {t.closeTab}
          </span>
          <span className="font-mono text-[11px] text-[var(--text-muted)]">Ctrl+W</span>
        </button>
      )}
      {totalTabs > 1 && (
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onCloseOthers(tab.id);
            onClose();
          }}
          className={`flex w-full items-center gap-2.5 px-2.5 py-1.5 text-[var(--text-secondary)] ${MENU_ROW}`}
        >
          <ArrowUpRight className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
          {t.closeOtherTabs}
        </button>
      )}
    </div>
  );
}
