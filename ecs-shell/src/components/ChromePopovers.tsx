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

const POPOVER_BASE = 'pixel-popover ecs-popover-enter z-50 text-[#F4ECDC]';
const MENU_ROW = 'ecs-menu-row';
const KICKER = 'font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#8C8478]';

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
  topOffset = 90,
  leftOffset = 118,
  rightOffset = 225,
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
            className={`flex w-full items-center gap-3 rounded-[6px] px-2.5 py-2 text-left font-mono text-[12px] transition-colors ${
              isSelected
                ? 'bg-[rgb(79,18,32)] text-[#F4ECDC]'
                : 'text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]'
            }`}
          >
            <span className="flex h-4 w-4 shrink-0 items-center justify-center">
              <FaviconIcon
                favicon={item.favicon}
                faviconUrl={item.faviconUrl}
                className="h-[14px] w-[14px]"
              />
            </span>
            <span className="min-w-0 flex-1 truncate font-bold text-[#F4ECDC]">
              {item.title}
            </span>
            <span className="max-w-[260px] shrink-0 truncate text-[11px] text-[#8C8478]">
              {item.subtitle}
            </span>
            {item.kind === 'tab' && (
              <span className="shrink-0 font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#FF3B2F] whitespace-nowrap">
                {t.switchToTab}
              </span>
            )}
            {item.kind === 'bookmark' && (
              <Star
                className="h-3 w-3 shrink-0 text-[#FF3B2F]"
                fill="#B00203"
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
  const popoverTop = isVertical ? 'top-[48px]' : 'top-[90px]';
  const urlParts = parseUrlParts(activeTab.url);
  const canOpenExternal = /^https?:\/\//i.test(activeTab.url);

  if (activePopover === 'about') {
    return (
      <div
        role="dialog"
        aria-label={t.aboutEcsShell}
        className={`${POPOVER_BASE} absolute left-2.5 top-[46px] w-[320px] p-4`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="font-pixel text-[14px] uppercase tracking-[0.04em] text-[#F4ECDC]"
                style={{ textShadow: '2px 2px 0 var(--blood)' }}
              >
                ECS
              </span>
              <span
                aria-hidden="true"
                className="inline-flex h-[11px] w-[11px] items-center justify-center rounded-full bg-[#B00203] font-mono text-[7px] font-bold leading-none text-[#F4ECDC]"
              >
                ®
              </span>
            </div>
            <div className={`${KICKER} mt-1.5`}>{t.electronDesktopBrowser}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="ecs-btn-anim ecs-x-spin flex h-6 w-6 items-center justify-center text-[#CFC6B4] hover:bg-[#B00203] hover:text-[#F4ECDC]"
          >
            <X className="h-3.5 w-3.5" strokeWidth={2.2} />
          </button>
        </div>

        <div className="mt-4 space-y-2 border-t border-[rgba(244,236,220,0.1)] pt-3 font-mono text-[12px]">
          <div className="flex items-center justify-between text-[#CFC6B4]">
            <span>{t.rendererLabel}</span>
            <span className="font-bold text-[#F4ECDC]">&lt;webview&gt; persist:ecs</span>
          </div>
          {appInfo ? (
            <>
              <div className="flex items-center justify-between text-[#CFC6B4]">
                <span>{t.appLabel}</span>
                <span className="tabular-nums font-bold text-[#F4ECDC]">{appInfo.version}</span>
              </div>
              <div className="flex items-center justify-between text-[#CFC6B4]">
                <span>Electron</span>
                <span className="tabular-nums font-bold text-[#FF3B2F]">{appInfo.electron}</span>
              </div>
              <div className="flex items-center justify-between text-[#CFC6B4]">
                <span>Chromium</span>
                <span className="tabular-nums text-[#F4ECDC]">{appInfo.chrome}</span>
              </div>
              <div className="flex items-center justify-between text-[#CFC6B4]">
                <span>Node.js</span>
                <span className="tabular-nums text-[#F4ECDC]">{appInfo.node}</span>
              </div>
              <div className="flex items-center justify-between text-[#CFC6B4]">
                <span>{t.platformLabel}</span>
                <span className="text-[#F4ECDC]">
                  {appInfo.platform} / {appInfo.arch}
                </span>
              </div>
            </>
          ) : (
            <div className="text-[11px] text-[#8C8478]">
              {t.runElectronHint}
            </div>
          )}
          <div className="flex items-center justify-between text-[#CFC6B4]">
            <span>{t.openTabsCount}</span>
            <span className="tabular-nums font-bold text-[#F4ECDC]">{tabs.length}</span>
          </div>
        </div>
      </div>
    );
  }

  if (activePopover === 'tabSearch') {
    const filtered = tabs.filter(
      (t) =>
        t.title.toLowerCase().includes(tabQuery.trim().toLowerCase()) ||
        t.url.toLowerCase().includes(tabQuery.trim().toLowerCase()),
    );
    return (
      <div
        role="dialog"
        aria-label={t.searchOpenTabs}
        className={`${POPOVER_BASE} absolute right-[136px] top-[46px] w-[328px] overflow-hidden`}
      >
        <div className="flex items-center gap-2 border-b border-[rgba(244,236,220,0.1)] px-3 py-2.5">
          <Search className="h-3.5 w-3.5 text-[#8C8478]" />
          <input
            type="text"
            autoFocus
            value={tabQuery}
            onChange={(e) => setTabQuery(e.target.value)}
            placeholder={t.filterOpenTabs}
            aria-label={t.filterOpenTabs}
            className="ecs-bare-input w-full bg-transparent font-mono text-[12px] text-[#F4ECDC] outline-none placeholder:text-[#8C8478]"
          />
        </div>
        <div className="pixel-scroll max-h-[280px] overflow-y-auto p-1.5">
          {filtered.length === 0 ? (
            <div className="px-3 py-6 text-center font-mono text-[11.5px] text-[#8C8478]">
              {t.noMatchingTabs}
            </div>
          ) : (
            filtered.map((tab) => {
              const isActive = tab.id === activeTab.id;
              return (
                <div
                  key={tab.id}
                  className={`ecs-menu-row group flex items-center gap-2 px-2.5 py-2 font-mono text-[12px] ${
                    isActive ? 'bg-[rgb(79,18,32)] text-[#F4ECDC]' : 'text-[#CFC6B4]'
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
                    <span className="truncate font-bold">{localizeTabTitle(tab, locale)}</span>
                    {tab.sleeping && <Moon className="h-3 w-3 shrink-0 text-[#8C8478]" />}
                  </button>
                  {!tab.pinned && (
                    <button
                      type="button"
                      onClick={() => onCloseTab(tab.id)}
                      aria-label={`${t.closeTab}: ${tab.title}`}
                      className="ecs-btn-anim ecs-x-spin flex h-5 w-5 shrink-0 items-center justify-center text-[#8C8478] hover:bg-[#B00203] hover:text-[#F4ECDC]"
                    >
                      <X className="h-3 w-3" />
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
        className={`${POPOVER_BASE} absolute ${isVertical ? 'left-[208px]' : 'left-[118px]'} ${popoverTop} w-[332px]`}
      >
        <div className="border-b border-[rgba(244,236,220,0.1)] px-4 py-3">
          <div className="flex items-center gap-2">
            {urlParts.security === 'secure' && (
              <Lock className="h-4 w-4 text-[#F4ECDC]" strokeWidth={2.2} />
            )}
            {urlParts.security === 'internal' && (
              <ShieldCheck className="h-4 w-4 text-[#FF3B2F]" strokeWidth={2.2} />
            )}
            {urlParts.security === 'insecure' && (
              <AlertTriangle className="h-4 w-4 text-[#FF3B2F]" strokeWidth={2.2} />
            )}
            <span className="truncate font-mono text-[12.5px] font-bold text-[#F4ECDC]">
              {urlParts.host || activeTab.url}
            </span>
          </div>
          <p className="mt-1.5 font-mono text-[11px] leading-snug text-[#8C8478]">
            {urlParts.security === 'secure' && t.httpsDesc}
            {urlParts.security === 'internal' && t.internalDesc}
            {urlParts.security === 'insecure' && t.insecureDesc}
          </p>
        </div>

        <div className="space-y-2.5 px-4 py-3 font-mono text-[12px]">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-[#CFC6B4]">
              <Camera className="h-3.5 w-3.5 text-[#8C8478]" />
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
            <span className="flex items-center gap-2 text-[#CFC6B4]">
              <Mic className="h-3.5 w-3.5 text-[#8C8478]" />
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
            <span className="flex items-center gap-2 text-[#CFC6B4]">
              <Bell className="h-3.5 w-3.5 text-[#8C8478]" />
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
              className={`ecs-mi-upright mt-1 flex w-full items-center gap-2 border-t border-[rgba(244,236,220,0.08)] pt-2.5 text-[#CFC6B4] ${MENU_ROW} px-1.5 py-1.5`}
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#FF3B2F]" />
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
        className={`${POPOVER_BASE} absolute ${isVertical ? 'left-[240px]' : 'left-[150px]'} ${popoverTop} w-[262px] overflow-hidden p-1.5`}
      >
        <div className={`${KICKER} border-b border-[rgba(244,236,220,0.1)] px-2.5 pb-2 pt-1`}>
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
                  onClose();
                }}
                className={`ecs-menu-row flex w-full items-center gap-2.5 px-2.5 py-2 text-left font-mono text-[12px] ${
                  isSelected ? 'bg-[rgb(79,18,32)] text-[#F4ECDC]' : 'text-[#CFC6B4]'
                }`}
              >
                <SearchEngineIcon engineId={engine.id} className="h-[15px] w-[15px] shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-bold leading-tight text-[#F4ECDC]">
                    {engine.name}
                  </div>
                  <div className="truncate text-[10.5px] leading-tight text-[#8C8478]">
                    {engine.domain}
                  </div>
                </div>
                {isSelected && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-[#FF3B2F]" strokeWidth={2.6} />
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
        className={`${POPOVER_BASE} absolute ${isVertical ? 'right-[300px]' : 'right-[170px]'} ${popoverTop} flex items-center gap-2 px-3 py-2.5`}
      >
        <button
          type="button"
          onClick={() => onZoomStep('out')}
          aria-label={t.zoomOut}
          className="ecs-btn-anim ecs-icon-pop pixel-btn-sm flex h-7 w-7 items-center justify-center border border-[#2A2522] bg-[#1A1715] text-[#F4ECDC] hover:bg-[#B00203]"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="min-w-[48px] text-center font-mono text-[12px] font-bold tabular-nums text-[#F4ECDC]">
          {activeTab.zoom}%
        </span>
        <button
          type="button"
          onClick={() => onZoomStep('in')}
          aria-label={t.zoomIn}
          className="ecs-btn-anim ecs-plus-spin pixel-btn-sm flex h-7 w-7 items-center justify-center border border-[#2A2522] bg-[#1A1715] text-[#F4ECDC] hover:bg-[#B00203]"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onZoomStep('reset')}
          className="ecs-btn-anim pixel-btn-sm ml-1 bg-[#F4ECDC] px-2.5 py-1 font-mono text-[11px] font-bold text-[#070606] hover:bg-[rgb(106,21,38)] hover:text-[#F4ECDC]"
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
          <div className="flex items-center justify-between border-b border-[rgba(244,236,220,0.1)] px-3.5 py-2.5">
            <div className={`flex items-center gap-2 ${KICKER}`}>
              <Bookmark className="h-3.5 w-3.5 text-[#FF3B2F]" />
              <span>{t.bookmarks}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenPopover('bookmarkTree')}
                className="ecs-btn-anim ecs-folder-nudge pixel-btn-sm flex items-center gap-1 border border-[#2A2522] bg-[#1A1715] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[#CFC6B4] hover:border-[#B00203] hover:bg-[#B00203] hover:text-[#F4ECDC]"
              >
                <Folder className="h-3 w-3" />
                <span>{t.foldersBtn}</span>
              </button>
              <span className="font-mono text-[11px] font-bold tabular-nums text-[#F4ECDC]">
                {bookmarks.length}
              </span>
            </div>
          </div>
          <div className="border-b border-[rgba(244,236,220,0.08)] px-3 py-2">
            <input
              type="text"
              value={bookmarkQuery}
              onChange={(e) => setBookmarkQuery(e.target.value)}
              placeholder={t.searchBookmarksPlaceholder}
              aria-label={t.searchBookmarksPlaceholder}
              className="ecs-bare-input w-full border border-[#2A2522] bg-[#070606] px-2.5 py-1.5 font-mono text-[12px] text-[#F4ECDC] outline-none placeholder:text-[#8C8478] focus:border-[#B00203]"
            />
          </div>
          <div
            data-testid="bookmarks-scroll-list"
            className="pixel-scroll max-h-[300px] overflow-y-auto p-1.5"
          >
            {bookmarkFolders.length > 0 && !q && (
              <div className="flex flex-wrap items-center gap-3 px-2.5 pb-1.5 pt-0.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8C8478]">
                {bookmarkFolders.slice(0, 6).map((folder) => (
                  <span key={folder.id} className="flex items-center gap-1">
                    <Folder className="h-3 w-3 text-[#FF3B2F]" />
                    {folder.title}
                  </span>
                ))}
              </div>
            )}
            {visible.length === 0 ? (
              <div className="px-3 py-6 text-center font-mono text-[12px] text-[#8C8478]">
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
                  className={`group flex items-center gap-2.5 px-2.5 py-2 font-mono text-[12px] ${MENU_ROW}`}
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
                      <div className="truncate font-bold text-[#F4ECDC]">{bm.title}</div>
                      <div className="truncate text-[10.5px] text-[#8C8478]">{bm.url}</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveBookmark(bm.id)}
                    aria-label={`${t.removeBookmark}: ${bm.title}`}
                    className="ecs-btn-anim ecs-trash-wiggle flex h-6 w-6 shrink-0 items-center justify-center text-[#8C8478] opacity-0 transition-opacity hover:bg-[#B00203] hover:text-[#F4ECDC] group-hover:opacity-100"
                  >
                    <Trash2 className="h-3 w-3" />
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
            className={`${POPOVER_BASE} fixed w-[208px] p-1.5 font-mono text-[12px]`}
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onNewTab(bmContextMenu.bookmark.url);
                setBmContextMenu(null);
                onClose();
              }}
              className={`ecs-mi-plus flex w-full items-center gap-2.5 px-2.5 py-1.5 text-[#F4ECDC] ${MENU_ROW}`}
            >
              <Plus className="h-3.5 w-3.5 text-[#FF3B2F]" />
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
              className={`ecs-mi-slide flex w-full items-center gap-2.5 px-2.5 py-1.5 text-[#F4ECDC] ${MENU_ROW}`}
            >
              {tabLayout === 'vertical' ? (
                <PanelTop className="h-3.5 w-3.5 text-[#FF3B2F]" />
              ) : (
                <PanelLeft className="h-3.5 w-3.5 text-[#FF3B2F]" />
              )}
              {tabLayout === 'vertical' ? t.horizontalTabs : t.verticalTabs}
            </button>
            <div className="my-1 h-px bg-[rgba(244,236,220,0.08)]" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onRemoveBookmark(bmContextMenu.bookmark.id);
                setBmContextMenu(null);
              }}
              className={`ecs-mi-trash flex w-full items-center gap-2.5 px-2.5 py-1.5 text-[#CFC6B4] ${MENU_ROW}`}
            >
              <Trash2 className="h-3.5 w-3.5 text-[#8C8478]" />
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
        <div className="flex items-center justify-between border-b border-[rgba(244,236,220,0.1)] px-3.5 py-2.5">
          <div className={`flex items-center gap-2 ${KICKER}`}>
            <Clock className="h-3.5 w-3.5 text-[#FF3B2F]" />
            <span>{t.history}</span>
          </div>
          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#CFC6B4] underline decoration-[#B00203] underline-offset-4 hover:text-[#F4ECDC] hover:decoration-[#F2C811]"
            >
              {t.clear}
            </button>
          )}
        </div>
        <div className="pixel-scroll max-h-[300px] overflow-y-auto p-1.5">
          {history.length === 0 ? (
            <div className="px-4 py-6 text-center font-mono text-[12px] text-[#8C8478]">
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
                className={`flex w-full items-center gap-2.5 px-2.5 py-2 text-left font-mono text-[12px] ${MENU_ROW}`}
              >
                <FaviconIcon
                  favicon={entry.favicon}
                  faviconUrl={entry.faviconUrl}
                  className="h-3.5 w-3.5 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-bold text-[#F4ECDC]">{entry.title}</div>
                  <div className="truncate text-[10.5px] text-[#8C8478]">{entry.url}</div>
                </div>
                <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#8C8478]">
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
        <div className="flex items-center justify-between border-b border-[rgba(244,236,220,0.1)] px-3.5 py-2.5">
          <div className={`flex items-center gap-2 ${KICKER}`}>
            <Download className="h-3.5 w-3.5 text-[#FF3B2F]" />
            <span>{t.downloads}</span>
          </div>
          {hasCompleted && (
            <button
              type="button"
              onClick={onClearCompletedDownloads}
              className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#CFC6B4] underline decoration-[#B00203] underline-offset-4 hover:text-[#F4ECDC] hover:decoration-[#F2C811]"
            >
              {t.clearDone}
            </button>
          )}
        </div>
        <div className="pixel-scroll max-h-[300px] overflow-y-auto p-1.5">
          {downloads.length === 0 ? (
            <div className="px-4 py-6 text-center font-mono text-[12px] text-[#8C8478]">
              {t.noDownloads}
            </div>
          ) : (
            downloads.map((dl) => (
              <div key={dl.id} className={`flex flex-col gap-1.5 px-2.5 py-2.5 ${MENU_ROW}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-mono text-[12px] font-bold text-[#F4ECDC]">
                    {dl.filename}
                  </span>
                  <div className="flex shrink-0 items-center gap-1">
                    {dl.status === 'downloading' && (
                      <button
                        type="button"
                        onClick={() => onPauseDownload(dl.id)}
                        aria-label={`${t.dlPause}: ${dl.filename}`}
                        title={t.dlPause}
                        className="flex h-6 w-6 items-center justify-center text-[#CFC6B4] hover:bg-[#B00203] hover:text-[#F4ECDC]"
                      >
                        <Pause className="h-3 w-3" />
                      </button>
                    )}
                    {dl.status === 'paused' && dl.canResume && (
                      <button
                        type="button"
                        onClick={() => onResumeDownload(dl.id)}
                        aria-label={`${t.dlResume}: ${dl.filename}`}
                        title={t.dlResume}
                        className="flex h-6 w-6 items-center justify-center text-[#CFC6B4] hover:bg-[#B00203] hover:text-[#F4ECDC]"
                      >
                        <Play className="h-3 w-3" />
                      </button>
                    )}
                    {(dl.status === 'downloading' || dl.status === 'paused') && (
                      <button
                        type="button"
                        onClick={() => onCancelDownload(dl.id)}
                        aria-label={`${t.dlCancel}: ${dl.filename}`}
                        title={t.dlCancel}
                        className="ecs-btn-anim ecs-x-spin flex h-6 w-6 items-center justify-center text-[#8C8478] hover:bg-[#B00203] hover:text-[#F4ECDC]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                    {dl.status === 'completed' && (
                      <>
                        <button
                          type="button"
                          onClick={() => onOpenDownload(dl.id)}
                          aria-label={`${t.dlOpenFile}: ${dl.filename}`}
                          title={t.dlOpenFile}
                          className="ecs-btn-anim ecs-icon-pop flex h-6 w-6 items-center justify-center text-[#CFC6B4] hover:bg-[#B00203] hover:text-[#F4ECDC]"
                        >
                          <ExternalLink className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onShowDownloadInFolder(dl.id)}
                          aria-label={`${t.dlShowInFolder}: ${dl.filename}`}
                          title={t.dlShowInFolder}
                          className="ecs-btn-anim ecs-folder-nudge flex h-6 w-6 items-center justify-center text-[#CFC6B4] hover:bg-[#B00203] hover:text-[#F4ECDC]"
                        >
                          <FolderOpen className="h-3 w-3" />
                        </button>
                      </>
                    )}
                    {dl.status !== 'downloading' && dl.status !== 'paused' && (
                      <button
                        type="button"
                        onClick={() => onRemoveDownload(dl.id)}
                        aria-label={`${t.dlRemove}: ${dl.filename}`}
                        title={t.dlRemove}
                        className="ecs-btn-anim ecs-trash-wiggle flex h-6 w-6 items-center justify-center text-[#8C8478] hover:bg-[#B00203] hover:text-[#F4ECDC]"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 font-mono text-[10.5px] text-[#8C8478]">
                  <span className="tabular-nums text-[#CFC6B4]">{dl.sizeLabel}</span>
                  <span aria-hidden="true">/</span>
                  <span className="truncate">{dl.origin}</span>
                  <span aria-hidden="true">/</span>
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
                  <div className="h-[4px] w-full overflow-hidden bg-[#1A1715]">
                    <div
                      className={`h-full origin-left transition-all duration-150 ${
                        dl.status === 'paused' ? 'bg-[#8C8478]' : 'bg-[#D10F0C]'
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
        className={`${POPOVER_BASE} absolute ${isVertical ? 'right-[140px]' : 'right-2.5'} ${popoverTop} w-[264px] p-1.5 font-mono text-[12px]`}
      >
        {menuItems.newTab && (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onNewTab();
              onClose();
            }}
            className={`ecs-mi-plus flex w-full items-center justify-between px-2.5 py-2 text-[#F4ECDC] ${MENU_ROW}`}
          >
            <span className="flex items-center gap-2.5">
              <Plus className="h-3.5 w-3.5 text-[#FF3B2F]" />
              {t.newTab}
            </span>
            <span className="text-[10.5px] text-[#8C8478]">Ctrl+T</span>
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
            className={`ecs-mi-reload flex w-full items-center justify-between px-2.5 py-2 text-[#F4ECDC] ${MENU_ROW}`}
          >
            <span className="flex items-center gap-2.5">
              <RotateCw className="h-3.5 w-3.5 text-[#FF3B2F]" />
              {t.reload}
            </span>
            <span className="text-[10.5px] text-[#8C8478]">Ctrl+R</span>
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
            className={`ecs-mi-pop flex w-full items-center justify-between px-2.5 py-2 text-[#F4ECDC] ${MENU_ROW}`}
          >
            <span className="flex items-center gap-2.5">
              <Terminal className="h-3.5 w-3.5 text-[#FF3B2F]" />
              {t.commandPalette}
            </span>
            <span className="text-[10.5px] text-[#8C8478]">Ctrl+K</span>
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
            className={`ecs-mi-pop flex w-full items-center justify-between px-2.5 py-2 text-[#F4ECDC] ${MENU_ROW}`}
          >
            <span className="flex items-center gap-2.5">
              <Search className="h-3.5 w-3.5 text-[#FF3B2F]" />
              {t.findInPage}
            </span>
            <span className="text-[10.5px] text-[#8C8478]">Ctrl+F</span>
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
            className={`ecs-mi-slide flex w-full items-center justify-between px-2.5 py-2 text-[#F4ECDC] ${MENU_ROW}`}
          >
            <span className="flex items-center gap-2.5">
              <Columns2 className="h-3.5 w-3.5 text-[#FF3B2F]" />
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
            className={`ecs-mi-pop flex w-full items-center justify-between px-2.5 py-2 text-[#CFC6B4] ${MENU_ROW}`}
          >
            <span className="flex items-center gap-2.5">
              <Moon className="h-3.5 w-3.5 text-[#8C8478]" />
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
            className={`ecs-mi-slide flex w-full items-center justify-between px-2.5 py-2 text-[#F4ECDC] ${MENU_ROW}`}
          >
            <span className="flex items-center gap-2.5">
              {tabLayout === 'vertical' ? (
                <PanelTop className="h-3.5 w-3.5 text-[#FF3B2F]" />
              ) : (
                <PanelLeft className="h-3.5 w-3.5 text-[#FF3B2F]" />
              )}
              {tabLayout === 'vertical' ? t.horizontalTabs : t.verticalTabs}
            </span>
          </button>
        )}

        {hasTopItems && menuItems.zoom && (
          <div className="my-1.5 h-px bg-[rgba(244,236,220,0.08)]" />
        )}

        {menuItems.zoom && (
          <div className="flex items-center justify-between px-2.5 py-1.5">
            <span className={KICKER}>{t.zoom}</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onZoomStep('out')}
                aria-label={t.zoomOut}
                className="ecs-btn-anim ecs-icon-pop pixel-btn-sm flex h-6 w-6 items-center justify-center border border-[#2A2522] bg-[#1A1715] text-[#F4ECDC] hover:bg-[#B00203]"
              >
                <Minus className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => onZoomStep('reset')}
                className="ecs-btn-anim min-w-[44px] px-1 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#F4ECDC] hover:bg-[rgb(79,18,32)]"
              >
                {activeTab.zoom}%
              </button>
              <button
                type="button"
                onClick={() => onZoomStep('in')}
                aria-label={t.zoomIn}
                className="ecs-btn-anim ecs-plus-spin pixel-btn-sm flex h-6 w-6 items-center justify-center border border-[#2A2522] bg-[#1A1715] text-[#F4ECDC] hover:bg-[#B00203]"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
          </div>
        )}

        {(hasTopItems || menuItems.zoom) && hasLibraryItems && (
          <div className="my-1.5 h-px bg-[rgba(244,236,220,0.08)]" />
        )}

        {menuItems.bookmarks && (
          <button
            type="button"
            role="menuitem"
            onClick={() => onOpenPopover('bookmark')}
            className={`ecs-mi-pop flex w-full items-center justify-between px-2.5 py-2 text-[#CFC6B4] ${MENU_ROW}`}
          >
            <span className="flex items-center gap-2.5">
              <Bookmark className="h-3.5 w-3.5 text-[#8C8478]" />
              {t.bookmarks}
            </span>
          </button>
        )}
        {menuItems.history && (
          <button
            type="button"
            role="menuitem"
            onClick={() => onOpenPopover('history')}
            className={`ecs-mi-pop flex w-full items-center justify-between px-2.5 py-2 text-[#CFC6B4] ${MENU_ROW}`}
          >
            <span className="flex items-center gap-2.5">
              <Clock className="h-3.5 w-3.5 text-[#8C8478]" />
              {t.history}
            </span>
          </button>
        )}
        {menuItems.downloads && (
          <button
            type="button"
            role="menuitem"
            onClick={() => onOpenPopover('downloads')}
            className={`ecs-mi-down flex w-full items-center justify-between px-2.5 py-2 text-[#CFC6B4] ${MENU_ROW}`}
          >
            <span className="flex items-center gap-2.5">
              <Download className="h-3.5 w-3.5 text-[#8C8478]" />
              {t.downloads}
            </span>
          </button>
        )}

        <div className="my-1.5 h-px bg-[rgba(244,236,220,0.08)]" />

        <button
          type="button"
          role="menuitem"
          data-testid="menu-settings-btn"
          onClick={() => {
            onOpenSettings();
            onClose();
          }}
          className={`ecs-mi-pop mb-1.5 flex w-full items-center justify-between px-2.5 py-2 text-[#F4ECDC] ${MENU_ROW}`}
        >
          <span className="flex items-center gap-2.5">
            <Settings className="h-3.5 w-3.5 text-[#FF3B2F]" />
            {t.settings}
          </span>
          <span className="text-[10.5px] text-[#8C8478]">Ctrl+,</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => onOpenPopover('about')}
          className="ecs-btn-anim group pixel-btn flex w-full items-center justify-between bg-[#F4ECDC] px-2.5 py-1.5 font-mono text-[11.5px] font-bold text-[#070606] hover:bg-[rgb(106,21,38)] hover:text-[#F4ECDC]"
        >
          <span className="flex items-center gap-2">
            <ExternalLink className="h-3.5 w-3.5 transition-transform duration-200 group-hover:scale-110" />
            {t.aboutEcsShell}
          </span>
          <span className="flex h-[18px] w-[18px] items-center justify-center bg-[#B8D8F0] text-[#070606] transition-transform duration-200 group-hover:translate-x-[1px] group-hover:-translate-y-[1px]">
            <ArrowUpRight className="h-3 w-3" strokeWidth={2.5} />
          </span>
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
      className={`${POPOVER_BASE} fixed w-[228px] p-1.5 font-mono text-[12px]`}
    >
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onReload(tab.id);
          onClose();
        }}
        className={`ecs-mi-reload flex w-full items-center gap-2.5 px-2.5 py-1.5 text-[#F4ECDC] ${MENU_ROW}`}
      >
        <RotateCw className="h-3.5 w-3.5 text-[#FF3B2F]" />
        {t.reload}
      </button>
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onDuplicate(tab.id);
          onClose();
        }}
        className={`ecs-mi-copy flex w-full items-center gap-2.5 px-2.5 py-1.5 text-[#CFC6B4] ${MENU_ROW}`}
      >
        <Copy className="h-3.5 w-3.5 text-[#8C8478]" />
        {t.duplicateTab}
      </button>
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onTogglePin(tab.id);
          onClose();
        }}
        className={`ecs-mi-pin flex w-full items-center gap-2.5 px-2.5 py-1.5 text-[#CFC6B4] ${MENU_ROW}`}
      >
        {tab.pinned ? (
          <PinOff className="h-3.5 w-3.5 text-[#8C8478]" />
        ) : (
          <Pin className="h-3.5 w-3.5 text-[#8C8478]" />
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
        className={`ecs-mi-pop flex w-full items-center gap-2.5 px-2.5 py-1.5 text-[#CFC6B4] ${MENU_ROW}`}
      >
        {tab.muted ? (
          <Volume2 className="h-3.5 w-3.5 text-[#8C8478]" />
        ) : (
          <VolumeX className="h-3.5 w-3.5 text-[#8C8478]" />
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
        className={`ecs-mi-pop flex w-full items-center gap-2.5 px-2.5 py-1.5 text-[#CFC6B4] ${MENU_ROW}`}
      >
        {tab.sleeping ? (
          <Sun className="h-3.5 w-3.5 text-[#FF3B2F]" />
        ) : (
          <Moon className="h-3.5 w-3.5 text-[#8C8478]" />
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
          className={`ecs-mi-slide flex w-full items-center gap-2.5 px-2.5 py-1.5 text-[#CFC6B4] ${MENU_ROW}`}
        >
          <Columns2 className="h-3.5 w-3.5 text-[#8C8478]" />
          {t.openInSplitView}
        </button>
      )}
      <div className="my-1 h-px bg-[rgba(244,236,220,0.08)]" />
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onToggleTabLayout();
          onClose();
        }}
        className={`ecs-mi-slide flex w-full items-center gap-2.5 px-2.5 py-1.5 text-[#F4ECDC] ${MENU_ROW}`}
      >
        {tabLayout === 'vertical' ? (
          <PanelTop className="h-3.5 w-3.5 text-[#FF3B2F]" />
        ) : (
          <PanelLeft className="h-3.5 w-3.5 text-[#FF3B2F]" />
        )}
        {tabLayout === 'vertical' ? t.horizontalTabs : t.verticalTabs}
      </button>
      <div className="my-1 h-px bg-[rgba(244,236,220,0.08)]" />
      {!tab.pinned && (
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onCloseTab(tab.id);
            onClose();
          }}
          className={`ecs-mi-x flex w-full items-center justify-between px-2.5 py-1.5 text-[#F4ECDC] ${MENU_ROW}`}
        >
          <span className="flex items-center gap-2.5">
            <X className="h-3.5 w-3.5 text-[#FF3B2F]" />
            {t.closeTab}
          </span>
          <span className="text-[10.5px] text-[#8C8478]">Ctrl+W</span>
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
          className={`ecs-mi-upright flex w-full items-center gap-2.5 px-2.5 py-1.5 text-[#CFC6B4] ${MENU_ROW}`}
        >
          <ArrowUpRight className="h-3.5 w-3.5 text-[#8C8478]" />
          {t.closeOtherTabs}
        </button>
      )}
    </div>
  );
}
