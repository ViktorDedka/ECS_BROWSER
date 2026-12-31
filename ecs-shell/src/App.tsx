import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Copy, Minus, RotateCw, Square, X } from 'lucide-react';
import type {
  ActivePopover,
  BookmarkFolder,
  BookmarkItem,
  BrowserSettings,
  BrowserTab,
  CommandPaletteItem,
  DownloadItem,
  FaviconKey,
  HistoryEntry,
  OmniboxSuggestion,
  SearchEngineId,
  SitePermissionState,
  SplitViewState,
  TabLayout,
  TabLoadError,
  UpdateState,
} from './types/browser';
import type {
  PermissionKey,
  PermissionValue,
  ShellAppInfo,
  ShellCommandPayload,
} from './types/electron';
import {
  type BookmarkDragPayload,
  DEFAULT_PERMISSIONS,
  DEFAULT_SEARCH_ENGINE_ID,
  NEW_TAB_URL,
  SETTINGS_URL,
  addBookmarkToFolder,
  buildCommandPaletteItems,
  buildOmniboxSuggestions,
  closeTabById,
  createBookmarkFolder,
  createTab,
  deleteBookmarkFolder,
  deriveTitleFromUrl,
  getAllSearchEngines,
  getOriginKey,
  inferFavicon,
  isInternalUrl,
  isNewTabUrl,
  isSettingsUrl,
  isUrlBookmarked,
  moveBookmarkToFolder,
  moveFolderToParent,
  normalizeNavigationInput,
  recordHistoryEntry,
  renameBookmarkFolder,
  reorderTabs,
  resolveSplitStateOnClose,
  sleepInactiveTabs,
  sleepTabById,
  stepZoom,
  toggleBookmarkEntry,
  togglePinTab,
  upsertBookmarkInFolder,
  upsertDownloadItem,
  VERTICAL_TAB_RAIL_DEFAULT_WIDTH,
  resolveVerticalTabWidth,
  wakeTabById,
} from './utils/browserState';
import { getShellStrings } from './utils/i18n';
import {
  DEFAULT_BROWSER_SETTINGS,
  SETTINGS_STORAGE_KEY,
  createExportBundle,
  deriveAccentPalette,
  isSafeHttpUrl,
  parseImportBundle,
  sanitizeBrowserSettings,
} from './utils/settings';
import { createDefaultUpdateState } from './utils/updater';
import {
  eventToKeyCombo,
  eventToWheelCombo,
  findActionForCombo,
  isSingleUnmodifiedKeyCombo,
} from './utils/keybindings';
import { TabStrip } from './components/TabStrip';
import { VerticalTabRail } from './components/VerticalTabRail';
import { NavToolbar } from './components/NavToolbar';
import { BookmarkTreePopover } from './components/BookmarkTreePopover';
import { CommandPalette } from './components/CommandPalette';
import { FindInPageBar } from './components/FindInPageBar';
import { NewTabPage } from './components/NewTabPage';
import { SettingsPage, type SettingsSectionId } from './components/SettingsPage';
import { SplitViewport } from './components/SplitViewport';
import {
  WebViewHost,
  type WebViewEventCallbacks,
  type WebViewHostHandle,
} from './components/WebViewHost';
import {
  ChromePopovers,
  OmniboxSuggestions,
  TabContextMenu,
} from './components/ChromePopovers';

interface ContextMenuState {
  tabId: string;
  x: number;
  y: number;
}

function readStoredArray<T>(key: string): T[] {
  try {
    const saved = window.localStorage.getItem(key);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed as T[];
    }
  } catch {
    // Ignore storage access errors
  }
  return [];
}

function writeStoredJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage access errors
  }
}

export default function App() {
  const [settings, setSettings] = useState<BrowserSettings>(() => {
    try {
      const saved = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (saved) return sanitizeBrowserSettings(JSON.parse(saved));
    } catch {
      // Ignore storage access errors
    }
    return DEFAULT_BROWSER_SETTINGS;
  });

  const [tabs, setTabs] = useState<BrowserTab[]>(() => [
    createTab('tab-1', NEW_TAB_URL, { zoom: settings.defaultZoom }),
  ]);
  const [activeTabId, setActiveTabId] = useState<string>('tab-1');
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() =>
    readStoredArray<BookmarkItem>('ecs-shell-bookmarks'),
  );
  const [bookmarkFolders, setBookmarkFolders] = useState<BookmarkFolder[]>(() =>
    readStoredArray<BookmarkFolder>('ecs-shell-bookmark-folders'),
  );
  const [history, setHistory] = useState<HistoryEntry[]>(() =>
    readStoredArray<HistoryEntry>('ecs-shell-history'),
  );
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [permissions, setPermissions] = useState<SitePermissionState>(DEFAULT_PERMISSIONS);
  const [appInfo, setAppInfo] = useState<ShellAppInfo | null>(null);

  const [activePopover, setActivePopover] = useState<ActivePopover>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [confirmCloseOthersTabId, setConfirmCloseOthersTabId] = useState<string | null>(null);
  const [searchEngineId, setSearchEngineId] = useState<SearchEngineId>(() => {
    try {
      const saved = window.localStorage.getItem('ecs-shell-search-engine');
      if (saved && saved.trim()) {
        return saved.trim() as SearchEngineId;
      }
    } catch {
      // Ignore storage access errors
    }
    return DEFAULT_SEARCH_ENGINE_ID;
  });

  const [tabLayout, setTabLayout] = useState<TabLayout>(() => {
    try {
      const saved = window.localStorage.getItem('ecs-shell-tab-layout');
      if (saved === 'vertical' || saved === 'horizontal') {
        return saved;
      }
    } catch {
      // Ignore storage access errors
    }
    return 'horizontal';
  });

  const [verticalTabWidth, setVerticalTabWidth] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem('ecs-shell-vertical-tab-width'));
      if (Number.isFinite(saved) && saved > 0) {
        return resolveVerticalTabWidth(saved);
      }
    } catch {
      // Ignore storage access errors
    }
    return VERTICAL_TAB_RAIL_DEFAULT_WIDTH;
  });

  const handleResizeVerticalTabWidth = useCallback((rawWidth: number) => {
    const next = resolveVerticalTabWidth(rawWidth);
    setVerticalTabWidth(next);
    try {
      window.localStorage.setItem('ecs-shell-vertical-tab-width', String(next));
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const [omniboxFocused, setOmniboxFocused] = useState(false);
  const [omniboxValue, setOmniboxValue] = useState('');
  const [suggestionIndex, setSuggestionIndex] = useState(0);

  const [splitView, setSplitView] = useState<SplitViewState>({
    enabled: false,
    leftTabId: 'tab-1',
    rightTabId: 'tab-1',
    ratio: 0.5,
    activePane: 'left',
  });
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');
  const [findBarOpen, setFindBarOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [findMatchCase, setFindMatchCase] = useState(false);
  const [findResult, setFindResult] = useState<{ activeMatchOrdinal: number; matches: number }>({
    activeMatchOrdinal: 0,
    matches: 0,
  });

  const [isMaximized, setIsMaximized] = useState(true);
  const [windowState, setWindowState] = useState<'open' | 'minimized' | 'closed'>('open');
  const [updateState, setUpdateState] = useState<UpdateState>(() => createDefaultUpdateState());
  const [settingsSectionReq, setSettingsSectionReq] = useState<{
    section: SettingsSectionId;
    seq: number;
  } | null>(null);

  const omniboxInputRef = useRef<HTMLInputElement | null>(null);
  const chromeRef = useRef<HTMLDivElement | null>(null);
  const webviewHostRef = useRef<WebViewHostHandle | null>(null);
  const nextTabCounterRef = useRef<number>(2);
  const activeTabIdRef = useRef<string>(activeTabId);
  const tabsRef = useRef<BrowserTab[]>(tabs);
  const prevFindTabIdRef = useRef<string>(activeTabId);
  const wheelDeltaRef = useRef<number>(0);
  const wheelResetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    activeTabIdRef.current = activeTabId;
  }, [activeTabId]);

  useEffect(() => {
    tabsRef.current = tabs;
  }, [tabs]);

  // Persist user-owned data to localStorage
  useEffect(() => {
    writeStoredJson(SETTINGS_STORAGE_KEY, settings);
  }, [settings]);

  useEffect(() => {
    writeStoredJson('ecs-shell-bookmarks', bookmarks);
  }, [bookmarks]);

  useEffect(() => {
    writeStoredJson('ecs-shell-bookmark-folders', bookmarkFolders);
  }, [bookmarkFolders]);

  useEffect(() => {
    writeStoredJson('ecs-shell-history', history);
  }, [history]);

  // Apply live theme, accent override, reduce-motion, CRT effects, and UI density to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', settings.theme);
    const hasCustomThemeOrAccent = settings.theme !== 'crimson' || Boolean(settings.customAccent);
    if (hasCustomThemeOrAccent) {
      root.setAttribute('data-theme-active', 'true');
    } else {
      root.removeAttribute('data-theme-active');
    }
    root.setAttribute('data-reduce-motion', settings.reduceMotion ? 'true' : 'false');
    root.setAttribute('data-crt-effects', settings.crtEffects ? 'true' : 'false');
    root.setAttribute('data-density', settings.density);
    root.lang = settings.locale;

    const derived = settings.customAccent ? deriveAccentPalette(settings.customAccent) : null;
    if (derived) {
      root.style.setProperty('--blood', derived.blood);
      root.style.setProperty('--blood-hi', derived.bloodHi);
      root.style.setProperty('--blood-text', derived.bloodText);
      root.style.setProperty('--blood-lo', derived.bloodLo);
      root.style.setProperty('--menu-hover', derived.menuHover);
      root.style.setProperty('--cta-hover', derived.ctaHover);
    } else {
      root.style.removeProperty('--blood');
      root.style.removeProperty('--blood-hi');
      root.style.removeProperty('--blood-text');
      root.style.removeProperty('--blood-lo');
      root.style.removeProperty('--menu-hover');
      root.style.removeProperty('--cta-hover');
    }
  }, [
    settings.theme,
    settings.customAccent,
    settings.reduceMotion,
    settings.crtEffects,
    settings.density,
    settings.locale,
  ]);

  // Real auto-sleep timer for inactive unpinned non-audible tabs
  useEffect(() => {
    if (settings.autoSleepMinutes <= 0) return;
    const thresholdMs = settings.autoSleepMinutes * 60_000;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setTabs((prev) => {
        let changed = false;
        const next = prev.map((t) => {
          if (
            t.id === activeTabIdRef.current ||
            t.pinned ||
            t.audible ||
            t.sleeping ||
            isInternalUrl(t.url)
          ) {
            return t;
          }
          if (splitView.enabled && (t.id === splitView.leftTabId || t.id === splitView.rightTabId)) {
            return t;
          }
          if (now - (t.lastActiveAt ?? now) >= thresholdMs) {
            changed = true;
            return { ...t, sleeping: true, isLoading: false };
          }
          return t;
        });
        return changed ? next : prev;
      });
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [settings.autoSleepMinutes, splitView.enabled, splitView.leftTabId, splitView.rightTabId]);

  const handleUpdateSettings = useCallback((patch: Partial<BrowserSettings>) => {
    setSettings((prev) => sanitizeBrowserSettings({ ...prev, ...patch }));
  }, []);

  const handleResetSettings = useCallback(() => {
    setSettings(DEFAULT_BROWSER_SETTINGS);
  }, []);

  const handleSetTabLayout = useCallback((layout: TabLayout) => {
    setTabLayout(layout);
    try {
      window.localStorage.setItem('ecs-shell-tab-layout', layout);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const handleApplyZoomAllTabs = useCallback((zoom: number) => {
    setTabs((prev) => {
      for (const tab of prev) {
        webviewHostRef.current?.setZoomFactor(tab.id, zoom / 100);
      }
      return prev.map((t) => ({ ...t, zoom }));
    });
  }, []);

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) ?? tabs[0],
    [tabs, activeTabId],
  );

  const activeOrigin = useMemo(
    () => getOriginKey(activeTab?.url ?? NEW_TAB_URL),
    [activeTab?.url],
  );

  const splitTabIds = useMemo(() => {
    if (!splitView.enabled) return undefined;
    return new Set<string>([splitView.leftTabId, splitView.rightTabId]);
  }, [splitView.enabled, splitView.leftTabId, splitView.rightTabId]);

  // Sync omnibox text with active tab URL when user is not actively typing
  useEffect(() => {
    if (!omniboxFocused && activeTab) {
      setOmniboxValue(isInternalUrl(activeTab.url) ? '' : activeTab.url);
    }
  }, [activeTab?.url, activeTab?.id, omniboxFocused]);

  // Fetch real Electron runtime info & subscribe to window state and downloads
  useEffect(() => {
    const bridge = window.shell;
    if (!bridge) return;

    let cancelled = false;

    bridge
      .getAppInfo()
      .then((info) => {
        if (!cancelled) setAppInfo(info);
      })
      .catch(() => {});

    bridge.window
      .isMaximized()
      .then((maximized) => {
        if (!cancelled) setIsMaximized(maximized);
      })
      .catch(() => {});

    const unsubWindow = bridge.window.onStateChanged(({ isMaximized: nextMax }) => {
      setIsMaximized(nextMax);
    });

    const unsubDownloads = bridge.downloads.onUpdate((incoming) => {
      setDownloads((prev) => upsertDownloadItem(prev, incoming));
    });

    bridge.updater
      .getState()
      .then((nextState) => {
        if (!cancelled && nextState) setUpdateState(nextState);
      })
      .catch(() => {});

    const unsubUpdater = bridge.updater.onStateChanged((nextState) => {
      setUpdateState(nextState);
    });

    return () => {
      cancelled = true;
      unsubWindow();
      unsubDownloads();
      unsubUpdater();
    };
  }, []);

  // Load real per-origin permissions when active site origin changes
  useEffect(() => {
    const bridge = window.shell;
    if (!bridge) {
      setPermissions(DEFAULT_PERMISSIONS);
      return;
    }

    let cancelled = false;
    bridge.permissions
      .get(activeOrigin)
      .then((result) => {
        if (!cancelled && result) setPermissions(result);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [activeOrigin]);

  const handleToggleTabLayout = useCallback(() => {
    setTabLayout((prev) => {
      const next: TabLayout = prev === 'horizontal' ? 'vertical' : 'horizontal';
      try {
        window.localStorage.setItem('ecs-shell-tab-layout', next);
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  }, []);

  const handleStopLoading = useCallback((tabId: string) => {
    webviewHostRef.current?.stop(tabId);
    setTabs((prev) => prev.map((t) => (t.id === tabId ? { ...t, isLoading: false } : t)));
  }, []);

  const dismissTransientPopover = useCallback(() => {
    setActivePopover((prev) => (prev === 'bookmarkTree' ? prev : null));
  }, []);

  const resolveDefaultNewTabUrl = useCallback((): string => {
    if (settings.newTabTarget === 'blank') return 'about:blank';
    if (settings.newTabTarget === 'custom' && isSafeHttpUrl(settings.newTabCustomUrl)) {
      return settings.newTabCustomUrl;
    }
    return NEW_TAB_URL;
  }, [settings.newTabTarget, settings.newTabCustomUrl]);

  const handleNewTab = useCallback(
    (url?: string) => {
      const targetUrl = url ?? resolveDefaultNewTabUrl();
      const id = `tab-${nextTabCounterRef.current++}`;
      const newTab = createTab(id, targetUrl, { zoom: settings.defaultZoom });
      setTabs((prev) => [...prev, newTab]);
      setActiveTabId(id);
      dismissTransientPopover();
      setContextMenu(null);
      if (isInternalUrl(targetUrl)) {
        setOmniboxFocused(false);
        setOmniboxValue('');
        omniboxInputRef.current?.blur();
      }
    },
    [dismissTransientPopover, resolveDefaultNewTabUrl, settings.defaultZoom],
  );

  const handleOpenSettings = useCallback(
    (section?: SettingsSectionId) => {
      if (section) {
        setSettingsSectionReq((prev) => ({ section, seq: (prev?.seq ?? 0) + 1 }));
      }
      const existing = tabsRef.current.find((t) => isSettingsUrl(t.url));
      if (existing) {
        setActiveTabId(existing.id);
        dismissTransientPopover();
        setContextMenu(null);
        setOmniboxFocused(false);
        return;
      }
      handleNewTab(SETTINGS_URL);
    },
    [dismissTransientPopover, handleNewTab],
  );

  const handleCheckUpdates = useCallback(() => {
    const updater = window.shell?.updater;
    if (!updater) return;
    updater
      .check()
      .then((nextState) => {
        if (nextState) setUpdateState(nextState);
      })
      .catch(() => {});
  }, []);

  const handleDownloadUpdate = useCallback(() => {
    const updater = window.shell?.updater;
    if (!updater) return;
    updater.download().catch(() => {});
  }, []);

  const handleInstallUpdate = useCallback(() => {
    const updater = window.shell?.updater;
    if (!updater) return;
    updater.install().catch(() => {});
  }, []);

  const handleSetAutoCheckUpdates = useCallback((enabled: boolean) => {
    setSettings((prev) => ({ ...prev, autoCheckUpdates: enabled }));
    const updater = window.shell?.updater;
    if (!updater) return;
    updater
      .setAutoCheck(enabled)
      .then((nextState) => {
        if (nextState) setUpdateState(nextState);
      })
      .catch(() => {});
  }, []);

  const handleOpenUpdatesFromNewTab = useCallback(() => {
    handleOpenSettings('updates');
    if (updateState.status === 'available') {
      handleDownloadUpdate();
    }
  }, [handleDownloadUpdate, handleOpenSettings, updateState.status]);

  const handleExportBundle = useCallback(() => {
    const bundle = createExportBundle({
      settings,
      tabLayout,
      searchEngineId,
      bookmarks,
      bookmarkFolders,
    });
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ecs-shell-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [settings, tabLayout, searchEngineId, bookmarks, bookmarkFolders]);

  const handleImportBundle = useCallback((rawJson: string): { ok: boolean; error?: string } => {
    const res = parseImportBundle(rawJson);
    if (!res.bundle) return { ok: false, error: res.error };
    setSettings(res.bundle.settings);
    if (res.bundle.tabLayout) {
      setTabLayout(res.bundle.tabLayout);
      try {
        window.localStorage.setItem('ecs-shell-tab-layout', res.bundle.tabLayout);
      } catch {
        // Ignore storage errors
      }
    }
    if (res.bundle.searchEngineId) {
      const all = getAllSearchEngines(res.bundle.settings.customSearchEngines);
      if (all.some((e) => e.id === res.bundle!.searchEngineId)) {
        setSearchEngineId(res.bundle.searchEngineId);
        try {
          window.localStorage.setItem('ecs-shell-search-engine', res.bundle.searchEngineId);
        } catch {
          // Ignore storage errors
        }
      }
    }
    if (res.bundle.bookmarkFolders) setBookmarkFolders(res.bundle.bookmarkFolders);
    if (res.bundle.bookmarks) setBookmarks(res.bundle.bookmarks);
    return { ok: true };
  }, []);

  const handleSelectTab = useCallback((tabId: string) => {
    setTabs((prev) =>
      prev.some((t) => t.id === tabId && t.sleeping) ? wakeTabById(prev, tabId) : prev,
    );
    setActiveTabId(tabId);
    setSplitView((prev) => {
      if (!prev.enabled) return prev;
      if (prev.leftTabId === tabId) return { ...prev, activePane: 'left' };
      if (prev.rightTabId === tabId) return { ...prev, activePane: 'right' };
      return prev.activePane === 'left'
        ? { ...prev, leftTabId: tabId }
        : { ...prev, rightTabId: tabId };
    });
    dismissTransientPopover();
    setContextMenu(null);
  }, [dismissTransientPopover]);

  const handleToggleSleepTab = useCallback((tabId: string) => {
    setTabs((prev) => {
      const target = prev.find((t) => t.id === tabId);
      if (!target) return prev;
      return target.sleeping ? wakeTabById(prev, tabId) : sleepTabById(prev, tabId);
    });
  }, []);

  const handleSleepInactiveTabs = useCallback(() => {
    const protectedIds = new Set<string>([activeTab.id]);
    if (splitView.enabled) {
      protectedIds.add(splitView.leftTabId);
      protectedIds.add(splitView.rightTabId);
    }
    setTabs((prev) => sleepInactiveTabs(prev, protectedIds).tabs);
  }, [activeTab.id, splitView.enabled, splitView.leftTabId, splitView.rightTabId]);

  const handleToggleSplitView = useCallback(() => {
    if (splitView.enabled) {
      setSplitView((prev) => ({ ...prev, enabled: false }));
      return;
    }
    if (tabs.length < 2) return;
    const otherTab = tabs.find((t) => t.id !== activeTab.id) ?? tabs[0];
    setTabs((prev) => {
      let next = prev;
      if (next.some((t) => t.id === activeTab.id && t.sleeping)) {
        next = wakeTabById(next, activeTab.id);
      }
      if (next.some((t) => t.id === otherTab.id && t.sleeping)) {
        next = wakeTabById(next, otherTab.id);
      }
      return next;
    });
    setSplitView((prev) => ({
      ...prev,
      enabled: true,
      leftTabId: activeTab.id,
      rightTabId: otherTab.id,
      activePane: 'left',
    }));
  }, [activeTab.id, splitView.enabled, tabs]);

  const handleOpenTabInSplit = useCallback(
    (tabId: string) => {
      if (tabs.length < 2) return;
      const partnerId =
        tabId === activeTab.id
          ? (tabs.find((t) => t.id !== tabId)?.id ?? tabId)
          : activeTab.id;
      setTabs((prev) => {
        let next = prev;
        if (next.some((t) => t.id === tabId && t.sleeping)) {
          next = wakeTabById(next, tabId);
        }
        if (next.some((t) => t.id === partnerId && t.sleeping)) {
          next = wakeTabById(next, partnerId);
        }
        return next;
      });
      setSplitView((prev) => ({
        ...prev,
        enabled: true,
        leftTabId: partnerId,
        rightTabId: tabId,
        activePane: 'right',
      }));
      setActiveTabId(tabId);
    },
    [activeTab.id, tabs],
  );

  const handleSplitTabPair = useCallback((sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    setTabs((prev) => {
      if (!prev.some((t) => t.id === sourceId) || !prev.some((t) => t.id === targetId)) {
        return prev;
      }
      let next = prev;
      if (next.some((t) => t.id === targetId && t.sleeping)) {
        next = wakeTabById(next, targetId);
      }
      if (next.some((t) => t.id === sourceId && t.sleeping)) {
        next = wakeTabById(next, sourceId);
      }
      return next;
    });
    setSplitView((prev) => ({
      ...prev,
      enabled: true,
      leftTabId: targetId,
      rightTabId: sourceId,
      activePane: 'right',
    }));
    setActiveTabId(sourceId);
    dismissTransientPopover();
    setContextMenu(null);
  }, [dismissTransientPopover]);

  const handleSplitBookmarkOntoTab = useCallback(
    (bookmark: BookmarkDragPayload, targetId: string) => {
      const newTabId = `tab-${nextTabCounterRef.current++}`;
      const newTab = createTab(newTabId, bookmark.url, {
        title: bookmark.title,
        favicon: bookmark.favicon,
        faviconUrl: bookmark.faviconUrl,
      });
      setTabs((prev) => {
        const woke = prev.some((t) => t.id === targetId && t.sleeping)
          ? wakeTabById(prev, targetId)
          : prev;
        return [...woke, newTab];
      });
      setSplitView((prev) => ({
        ...prev,
        enabled: true,
        leftTabId: targetId,
        rightTabId: newTabId,
        activePane: 'right',
      }));
      setActiveTabId(newTabId);
      dismissTransientPopover();
      setContextMenu(null);
    },
    [dismissTransientPopover],
  );

  const handleFocusSplitPane = useCallback(
    (pane: 'left' | 'right') => {
      const targetId = pane === 'left' ? splitView.leftTabId : splitView.rightTabId;
      setSplitView((prev) => (prev.activePane === pane ? prev : { ...prev, activePane: pane }));
      setActiveTabId(targetId);
      setTabs((prev) =>
        prev.some((t) => t.id === targetId && t.sleeping) ? wakeTabById(prev, targetId) : prev,
      );
    },
    [splitView.leftTabId, splitView.rightTabId],
  );

  const handleChangeSplitPaneTab = useCallback((pane: 'left' | 'right', tabId: string) => {
    setSplitView((prev) => {
      if (pane === 'left' && tabId === prev.rightTabId) {
        return {
          ...prev,
          activePane: 'left',
          leftTabId: prev.rightTabId,
          rightTabId: prev.leftTabId,
        };
      }
      if (pane === 'right' && tabId === prev.leftTabId) {
        return {
          ...prev,
          activePane: 'right',
          leftTabId: prev.rightTabId,
          rightTabId: prev.leftTabId,
        };
      }
      return {
        ...prev,
        activePane: pane,
        leftTabId: pane === 'left' ? tabId : prev.leftTabId,
        rightTabId: pane === 'right' ? tabId : prev.rightTabId,
      };
    });
    setActiveTabId(tabId);
    setTabs((prev) =>
      prev.some((t) => t.id === tabId && t.sleeping) ? wakeTabById(prev, tabId) : prev,
    );
  }, []);

  const handleCloseTab = useCallback(
    (targetId: string) => {
      const result = closeTabById(tabs, activeTabId, targetId);
      if (result.tabs.length === 0) {
        const freshId = `tab-${nextTabCounterRef.current++}`;
        const fresh = createTab(freshId, NEW_TAB_URL);
        setTabs([fresh]);
        setActiveTabId(freshId);
        setSplitView((prev) => ({ ...prev, enabled: false, activePane: 'left' }));
        setOmniboxFocused(false);
        setOmniboxValue('');
      } else {
        setTabs(result.tabs);
        setActiveTabId(result.activeTabId);
        setSplitView((prev) => resolveSplitStateOnClose(prev, result.tabs, targetId));
      }
    },
    [activeTabId, tabs],
  );

  const handleSelectSearchEngine = useCallback((nextId: SearchEngineId) => {
    setSearchEngineId(nextId);
    try {
      window.localStorage.setItem('ecs-shell-search-engine', nextId);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const handleNavigateTab = useCallback(
    (tabId: string, rawUrl: string, title?: string) => {
      const resolvedUrl = isSettingsUrl(rawUrl)
        ? SETTINGS_URL
        : isInternalUrl(rawUrl)
          ? NEW_TAB_URL
          : rawUrl.trim();
      const goingInternal = isInternalUrl(resolvedUrl);
      setTabs((prev) =>
        prev.map((t) =>
          t.id === tabId
            ? {
                ...t,
                url: resolvedUrl,
                title: title ?? deriveTitleFromUrl(resolvedUrl),
                favicon: inferFavicon(resolvedUrl),
                faviconUrl: undefined,
                isLoading: goingInternal ? false : t.isLoading,
                error: null,
                sleeping: false,
                lastActiveAt: Date.now(),
                loadSeq: (t.loadSeq ?? 0) + 1,
              }
            : t,
        ),
      );
      if (tabId === activeTabIdRef.current) {
        setOmniboxFocused(false);
        omniboxInputRef.current?.blur();
      }
      dismissTransientPopover();
    },
    [dismissTransientPopover],
  );

  const handleNavigateActive = useCallback(
    (rawUrl: string, title?: string) => {
      if (!activeTab) return;
      handleNavigateTab(activeTab.id, rawUrl, title);
    },
    [activeTab, handleNavigateTab],
  );

  const handleOmniboxSubmit = useCallback(
    (input: string) => {
      const normalized = normalizeNavigationInput(
        input,
        searchEngineId,
        settings.customSearchEngines,
      );
      handleNavigateActive(normalized.url);
    },
    [handleNavigateActive, searchEngineId, settings.customSearchEngines],
  );

  const handleGoBack = useCallback(() => {
    if (!activeTab || !activeTab.canGoBack) return;
    webviewHostRef.current?.goBack(activeTab.id);
  }, [activeTab]);

  const handleGoForward = useCallback(() => {
    if (!activeTab || !activeTab.canGoForward) return;
    webviewHostRef.current?.goForward(activeTab.id);
  }, [activeTab]);

  const handleReloadTab = useCallback(
    (tabId: string) => {
      const target = tabs.find((t) => t.id === tabId);
      if (!target) return;
      if (target.sleeping) {
        setTabs((prev) => wakeTabById(prev, tabId));
        return;
      }
      if (isInternalUrl(target.url)) {
        setTabs((prev) =>
          prev.map((t) => (t.id === tabId ? { ...t, error: null, isLoading: false } : t)),
        );
        return;
      }
      setTabs((prev) => prev.map((t) => (t.id === tabId ? { ...t, error: null } : t)));
      if (target.error?.validatedURL) {
        webviewHostRef.current?.loadURL(tabId, target.error.validatedURL);
      } else {
        webviewHostRef.current?.reload(tabId);
      }
    },
    [tabs],
  );

  const handleReloadOrStop = useCallback(() => {
    if (!activeTab) return;
    if (activeTab.isLoading) {
      handleStopLoading(activeTab.id);
    } else {
      handleReloadTab(activeTab.id);
    }
  }, [activeTab, handleReloadTab, handleStopLoading]);

  const handleToggleMute = useCallback((id: string) => {
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const nextMuted = !t.muted;
        webviewHostRef.current?.setMuted(id, nextMuted);
        return { ...t, muted: nextMuted };
      }),
    );
  }, []);

  const handleZoomTabStep = useCallback(
    (tabId: string, direction: 'in' | 'out' | 'reset') => {
      const target = tabsRef.current.find((t) => t.id === tabId);
      if (!target) return;
      const nextZoom = stepZoom(target.zoom, direction);
      webviewHostRef.current?.setZoomFactor(tabId, nextZoom / 100);
      if (target.zoom !== nextZoom) {
        setTabs((prev) =>
          prev.map((t) => (t.id === tabId ? { ...t, zoom: nextZoom } : t)),
        );
      }
    },
    [],
  );

  const handleZoomStep = useCallback(
    (direction: 'in' | 'out' | 'reset') => {
      if (!activeTab) return;
      handleZoomTabStep(activeTab.id, direction);
    },
    [activeTab, handleZoomTabStep],
  );

  const isRecordingShortcutRef = useRef(false);
  const handleRecordingShortcutChange = useCallback((recording: boolean) => {
    isRecordingShortcutRef.current = recording;
  }, []);

  const handleDuplicateTab = useCallback((id: string) => {
    const src = tabsRef.current.find((t) => t.id === id);
    if (!src) return;
    const copyId = `tab-${nextTabCounterRef.current++}`;
    const dup = createTab(copyId, src.url, {
      title: src.title,
      favicon: src.favicon,
      faviconUrl: src.faviconUrl,
    });
    setTabs((prev) => {
      const idx = prev.findIndex((t) => t.id === id);
      const next = [...prev];
      next.splice(idx + 1, 0, dup);
      return next;
    });
    setActiveTabId(copyId);
  }, []);

  const handleCycleTab = useCallback(
    (delta: 1 | -1) => {
      const list = tabsRef.current;
      if (list.length < 2) return;
      const curIdx = list.findIndex((t) => t.id === activeTabIdRef.current);
      const baseIdx = curIdx >= 0 ? curIdx : 0;
      const nextIdx = (baseIdx + delta + list.length) % list.length;
      handleSelectTab(list[nextIdx].id);
    },
    [handleSelectTab],
  );

  // Configurable mouse wheel bindings (e.g., Alt+Wheel cycles open tabs, Ctrl+Wheel zooms, Alt+Shift+Wheel bookmarks)
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (isRecordingShortcutRef.current || e.deltaY === 0) return;
      const combo = eventToWheelCombo(e);
      if (!combo) return;
      const action = findActionForCombo(settings.keybindings, combo, 'wheel');
      if (!action) return;

      e.preventDefault();

      const scaledDelta =
        e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;

      if (action === 'scrollBookmarksWheel') {
        const treeEl = document.querySelector<HTMLElement>('[data-testid="bookmark-tree-drop-root"]');
        const listEl = document.querySelector<HTMLElement>('[data-testid="bookmarks-scroll-list"]');
        const scrollTarget = treeEl ?? listEl;
        if (scrollTarget) {
          scrollTarget.scrollTop += scaledDelta;
        } else {
          setContextMenu(null);
          setOmniboxFocused(false);
          setActivePopover('bookmark');
        }
        return;
      }

      if (
        (wheelDeltaRef.current > 0 && scaledDelta < 0) ||
        (wheelDeltaRef.current < 0 && scaledDelta > 0)
      ) {
        wheelDeltaRef.current = 0;
      }
      wheelDeltaRef.current += scaledDelta;

      if (wheelResetTimerRef.current !== null) {
        window.clearTimeout(wheelResetTimerRef.current);
      }
      wheelResetTimerRef.current = window.setTimeout(() => {
        wheelDeltaRef.current = 0;
        wheelResetTimerRef.current = null;
      }, 180);

      if (Math.abs(wheelDeltaRef.current) < 40) return;
      const scrollDown = wheelDeltaRef.current > 0;
      wheelDeltaRef.current = 0;

      if (action === 'zoomPageWheel') {
        const direction: 'in' | 'out' = scrollDown ? 'out' : 'in';
        const targetEl = e.target instanceof Element ? e.target : null;
        const paneEl = targetEl?.closest(
          '[data-testid="newtab-page"][data-tab-id], [data-testid="settings-page"][data-tab-id]',
        );
        const targetTabId = paneEl?.getAttribute('data-tab-id') || activeTabIdRef.current;
        if (targetTabId) {
          handleZoomTabStep(targetTabId, direction);
        }
      } else if (action === 'cycleTabsWheel') {
        handleCycleTab(scrollDown ? 1 : -1);
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      window.removeEventListener('wheel', handleWheel);
      if (wheelResetTimerRef.current !== null) {
        window.clearTimeout(wheelResetTimerRef.current);
        wheelResetTimerRef.current = null;
      }
    };
  }, [handleCycleTab, handleZoomTabStep, settings.keybindings]);

  const handleToggleBookmark = useCallback(() => {
    if (!activeTab || isInternalUrl(activeTab.url)) return;
    setBookmarks((prev) =>
      toggleBookmarkEntry(prev, {
        url: activeTab.url,
        title: activeTab.title,
        favicon: activeTab.favicon,
        faviconUrl: activeTab.faviconUrl,
      }),
    );
  }, [activeTab]);

  const handleCreateFolder = useCallback(
    (title: string, parentId?: string): BookmarkFolder | null => {
      const res = createBookmarkFolder(bookmarkFolders, title, parentId);
      if (res.created) {
        setBookmarkFolders(res.folders);
      }
      return res.created;
    },
    [bookmarkFolders],
  );

  const handleRenameFolder = useCallback((folderId: string, title: string) => {
    setBookmarkFolders((prev) => renameBookmarkFolder(prev, folderId, title));
  }, []);

  const handleDeleteFolder = useCallback(
    (folderId: string) => {
      const result = deleteBookmarkFolder(bookmarkFolders, bookmarks, folderId);
      setBookmarkFolders(result.folders);
      setBookmarks(result.bookmarks);
    },
    [bookmarkFolders, bookmarks],
  );

  const handleMoveFolder = useCallback((folderId: string, targetParentId?: string) => {
    setBookmarkFolders((prev) => moveFolderToParent(prev, folderId, targetParentId));
  }, []);

  const handleAddBookmarkToFolder = useCallback(
    (entry: { title: string; url: string }, folderId?: string) => {
      setBookmarks((prev) => addBookmarkToFolder(prev, entry, folderId));
    },
    [],
  );

  const handleUpsertBookmarkInFolder = useCallback(
    (
      entry: {
        bookmarkId?: string;
        url: string;
        title?: string;
        favicon?: FaviconKey;
        faviconUrl?: string;
      },
      targetFolderId?: string,
    ) => {
      setBookmarks((prev) => upsertBookmarkInFolder(prev, entry, targetFolderId));
    },
    [],
  );

  const handleMoveBookmark = useCallback((bookmarkId: string, targetFolderId?: string) => {
    setBookmarks((prev) => moveBookmarkToFolder(prev, bookmarkId, targetFolderId));
  }, []);

  const handleUpdatePermission = useCallback(
    (key: PermissionKey, value: PermissionValue) => {
      setPermissions((prev) => ({ ...prev, [key]: value }));
      if (window.shell) {
        window.shell.permissions
          .set(activeOrigin, key, value)
          .then((updated) => {
            if (updated) setPermissions(updated);
          })
          .catch(() => {});
      }
    },
    [activeOrigin],
  );

  const handleOpenExternal = useCallback((url: string) => {
    if (window.shell && /^https?:\/\//i.test(url)) {
      window.shell.openExternal(url).catch(() => {});
    }
  }, []);

  const handleMinimizeWindow = useCallback(() => {
    if (window.shell) {
      window.shell.window.minimize().catch(() => {});
    } else {
      setWindowState('minimized');
    }
  }, []);

  const handleToggleMaximizeWindow = useCallback(() => {
    if (window.shell) {
      window.shell.window
        .toggleMaximize()
        .then((nextMax) => setIsMaximized(nextMax))
        .catch(() => {});
    } else {
      setIsMaximized((prev) => !prev);
    }
  }, []);

  const handleCloseWindow = useCallback(() => {
    if (window.shell) {
      window.shell.window.close().catch(() => {});
    } else {
      setWindowState('closed');
    }
  }, []);

  // Real <webview> event callbacks
  const webviewCallbacks = useMemo<WebViewEventCallbacks>(
    () => ({
      onLoadingChange: (tabId, isLoading) => {
        setTabs((prev) =>
          prev.map((t) => (t.id === tabId && t.isLoading !== isLoading ? { ...t, isLoading } : t)),
        );
      },
      onTitleChange: (tabId, title, currentUrl) => {
        setTabs((prev) =>
          prev.map((t) => (t.id === tabId ? { ...t, title } : t)),
        );
        if (currentUrl && !isInternalUrl(currentUrl)) {
          setHistory((prev) => {
            const idx = prev.findIndex((h) => h.url === currentUrl);
            if (idx === -1 || prev[idx].title === title) return prev;
            const copy = [...prev];
            copy[idx] = { ...copy[idx], title };
            return copy;
          });
        }
      },
      onFaviconChange: (tabId, faviconUrl, currentUrl) => {
        setTabs((prev) =>
          prev.map((t) => (t.id === tabId ? { ...t, faviconUrl } : t)),
        );
        if (currentUrl && !isInternalUrl(currentUrl)) {
          setHistory((prev) => {
            const idx = prev.findIndex((h) => h.url === currentUrl);
            if (idx === -1 || prev[idx].faviconUrl === faviconUrl) return prev;
            const copy = [...prev];
            copy[idx] = { ...copy[idx], faviconUrl };
            return copy;
          });
          setBookmarks((prev) => {
            let changed = false;
            const next = prev.map((bm) => {
              if (bm.url === currentUrl && bm.faviconUrl !== faviconUrl) {
                changed = true;
                return { ...bm, faviconUrl };
              }
              return bm;
            });
            return changed ? next : prev;
          });
        }
      },
      onNavigate: (tabId, url, state) => {
        // Keep internal tabs labeled ecs://newtab / ecs://settings when the underlying <webview> reports about:blank
        const existingTab = tabsRef.current.find((t) => t.id === tabId);
        const effectiveUrl = isInternalUrl(url)
          ? existingTab && isSettingsUrl(existingTab.url)
            ? SETTINGS_URL
            : NEW_TAB_URL
          : url;
        let resolvedTitle = deriveTitleFromUrl(effectiveUrl);
        let resolvedFaviconUrl: string | undefined;
        let urlChanged = false;
        setTabs((prev) =>
          prev.map((t) => {
            if (t.id !== tabId) return t;
            urlChanged = t.url !== effectiveUrl;
            if (!urlChanged) {
              resolvedTitle = t.title;
              resolvedFaviconUrl = t.faviconUrl;
            }
            return {
              ...t,
              url: effectiveUrl,
              title: urlChanged ? deriveTitleFromUrl(effectiveUrl) : t.title,
              favicon: inferFavicon(effectiveUrl),
              faviconUrl: urlChanged ? undefined : t.faviconUrl,
              canGoBack: state.canGoBack,
              canGoForward: state.canGoForward,
              error: state.isInPage ? t.error : null,
            };
          }),
        );
        if (urlChanged && tabId === activeTabIdRef.current) {
          setFindResult({ activeMatchOrdinal: 0, matches: 0 });
        }
        if (state.recordHistory && !isInternalUrl(effectiveUrl)) {
          setHistory((prev) =>
            recordHistoryEntry(prev, {
              url: effectiveUrl,
              title: resolvedTitle,
              faviconUrl: resolvedFaviconUrl,
            }),
          );
        }
      },
      onFailLoad: (tabId, error: TabLoadError) => {
        setTabs((prev) =>
          prev.map((t) => (t.id === tabId ? { ...t, isLoading: false, error } : t)),
        );
      },
      onAudioChange: (tabId, patch) => {
        setTabs((prev) =>
          prev.map((t) =>
            t.id === tabId
              ? {
                  ...t,
                  audible: patch.audible ?? t.audible,
                  muted: patch.muted ?? t.muted,
                }
              : t,
          ),
        );
      },
      onFoundInPage: (tabId, result) => {
        if (tabId === activeTabIdRef.current) {
          setFindResult(result);
        }
      },
    }),
    [],
  );

  // Sync real Electron webview findInPage with bar state
  useEffect(() => {
    const prevTabId = prevFindTabIdRef.current;
    if (prevTabId !== activeTab.id) {
      webviewHostRef.current?.stopFindInPage(prevTabId);
      setFindResult({ activeMatchOrdinal: 0, matches: 0 });
      prevFindTabIdRef.current = activeTab.id;
    }

    if (!findBarOpen || activeTab.sleeping || isInternalUrl(activeTab.url)) {
      webviewHostRef.current?.stopFindInPage(activeTab.id);
      setFindResult({ activeMatchOrdinal: 0, matches: 0 });
      return;
    }

    if (!findQuery.trim()) {
      webviewHostRef.current?.stopFindInPage(activeTab.id);
      setFindResult({ activeMatchOrdinal: 0, matches: 0 });
      return;
    }

    webviewHostRef.current?.findInPage(activeTab.id, findQuery, {
      matchCase: findMatchCase,
    });
  }, [activeTab.id, activeTab.sleeping, activeTab.url, findBarOpen, findMatchCase, findQuery]);

  const handleFindNext = useCallback(() => {
    if (!activeTab || !findQuery.trim()) return;
    webviewHostRef.current?.findInPage(activeTab.id, findQuery, {
      forward: true,
      findNext: true,
      matchCase: findMatchCase,
    });
  }, [activeTab, findMatchCase, findQuery]);

  const handleFindPrev = useCallback(() => {
    if (!activeTab || !findQuery.trim()) return;
    webviewHostRef.current?.findInPage(activeTab.id, findQuery, {
      forward: false,
      findNext: true,
      matchCase: findMatchCase,
    });
  }, [activeTab, findMatchCase, findQuery]);

  const handleCloseFindBar = useCallback(() => {
    setFindBarOpen(false);
    if (activeTab) {
      webviewHostRef.current?.stopFindInPage(activeTab.id);
    }
    setFindResult({ activeMatchOrdinal: 0, matches: 0 });
  }, [activeTab]);

  const suggestions = useMemo(
    () =>
      omniboxFocused
        ? buildOmniboxSuggestions(
            omniboxValue,
            tabs,
            bookmarks,
            history,
            searchEngineId,
            settings.customSearchEngines,
            settings.locale,
          )
        : [],
    [
      omniboxFocused,
      omniboxValue,
      tabs,
      bookmarks,
      history,
      searchEngineId,
      settings.customSearchEngines,
      settings.locale,
    ],
  );

  useEffect(() => {
    setSuggestionIndex(0);
  }, [omniboxValue, omniboxFocused]);

  const handleSelectSuggestion = useCallback(
    (suggestion: OmniboxSuggestion) => {
      if (suggestion.kind === 'tab' && suggestion.tabId) {
        handleSelectTab(suggestion.tabId);
        setOmniboxFocused(false);
        omniboxInputRef.current?.blur();
        return;
      }
      handleNavigateActive(suggestion.url, suggestion.title);
    },
    [handleNavigateActive, handleSelectTab],
  );

  const commandPaletteItems = useMemo(
    () =>
      commandPaletteOpen
        ? buildCommandPaletteItems(commandQuery, {
            tabs,
            activeTab,
            bookmarks,
            history,
            tabLayout,
            splitEnabled: splitView.enabled,
            locale: settings.locale,
          })
        : [],
    [activeTab, bookmarks, commandPaletteOpen, commandQuery, history, settings.locale, splitView.enabled, tabLayout, tabs],
  );

  const handleOpenCommandPalette = useCallback(() => {
    dismissTransientPopover();
    setContextMenu(null);
    setOmniboxFocused(false);
    setCommandQuery('');
    setCommandPaletteOpen(true);
  }, [dismissTransientPopover]);

  const handleOpenFindInPage = useCallback(() => {
    dismissTransientPopover();
    setContextMenu(null);
    setCommandPaletteOpen(false);
    setFindBarOpen(true);
  }, [dismissTransientPopover]);

  const handleExecuteCommand = useCallback(
    (item: CommandPaletteItem) => {
      setCommandPaletteOpen(false);
      setCommandQuery('');
      switch (item.actionKind) {
        case 'newTab':
          handleNewTab();
          break;
        case 'openSettings':
          handleOpenSettings();
          break;
        case 'openFind':
          handleOpenFindInPage();
          break;
        case 'toggleSplit':
          handleToggleSplitView();
          break;
        case 'toggleLayout':
          handleToggleTabLayout();
          break;
        case 'openFolders':
          setActivePopover('bookmarkTree');
          break;
        case 'toggleSleep':
          if (item.tabId) handleToggleSleepTab(item.tabId);
          break;
        case 'sleepOthers':
          handleSleepInactiveTabs();
          break;
        case 'reload':
          handleReloadOrStop();
          break;
        case 'toggleBookmark':
          handleToggleBookmark();
          break;
        case 'togglePin':
          if (item.tabId) setTabs((prev) => togglePinTab(prev, item.tabId!));
          break;
        case 'toggleMute':
          if (item.tabId) handleToggleMute(item.tabId);
          break;
        case 'zoomIn':
          handleZoomStep('in');
          break;
        case 'zoomOut':
          handleZoomStep('out');
          break;
        case 'zoomReset':
          handleZoomStep('reset');
          break;
        case 'selectTab':
          if (item.tabId) handleSelectTab(item.tabId);
          break;
        case 'navigate':
          if (item.url) handleNavigateActive(item.url, item.title);
          break;
      }
    },
    [
      handleNavigateActive,
      handleNewTab,
      handleOpenFindInPage,
      handleOpenSettings,
      handleReloadOrStop,
      handleSelectTab,
      handleSleepInactiveTabs,
      handleToggleBookmark,
      handleToggleMute,
      handleToggleSleepTab,
      handleToggleSplitView,
      handleToggleTabLayout,
      handleZoomStep,
    ],
  );

  const handleOmniboxKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'ArrowDown' && suggestions.length > 0) {
        e.preventDefault();
        setSuggestionIndex((prev) => (prev + 1) % suggestions.length);
      } else if (e.key === 'ArrowUp' && suggestions.length > 0) {
        e.preventDefault();
        setSuggestionIndex((prev) => (prev - 1 + suggestions.length) % suggestions.length);
      } else if (e.key === 'Enter' && suggestions.length > 0 && suggestionIndex > 0) {
        e.preventDefault();
        handleSelectSuggestion(suggestions[suggestionIndex]);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setOmniboxFocused(false);
        setOmniboxValue(isInternalUrl(activeTab?.url ?? '') ? '' : activeTab?.url ?? '');
        omniboxInputRef.current?.blur();
      }
    },
    [activeTab?.url, handleSelectSuggestion, suggestionIndex, suggestions],
  );

  // Dispatch ui:command events coming from Electron main process (menu, shortcuts, webview popups)
  const commandHandlersRef = useRef({
    newTab: handleNewTab,
    closeTab: () => {
      if (activeTab && !activeTab.pinned) handleCloseTab(activeTab.id);
    },
    focusAddress: () => {
      omniboxInputRef.current?.focus();
      omniboxInputRef.current?.select();
    },
    reload: handleReloadOrStop,
    back: handleGoBack,
    forward: handleGoForward,
    findInPage: handleOpenFindInPage,
    commandPalette: () => setCommandPaletteOpen((prev) => !prev),
    bookmark: handleToggleBookmark,
    zoomIn: () => handleZoomStep('in'),
    zoomOut: () => handleZoomStep('out'),
    zoomReset: () => handleZoomStep('reset'),
  });

  useEffect(() => {
    commandHandlersRef.current = {
      newTab: handleNewTab,
      closeTab: () => {
        if (activeTab && !activeTab.pinned) handleCloseTab(activeTab.id);
      },
      focusAddress: () => {
        omniboxInputRef.current?.focus();
        omniboxInputRef.current?.select();
      },
      reload: handleReloadOrStop,
      back: handleGoBack,
      forward: handleGoForward,
      findInPage: handleOpenFindInPage,
      commandPalette: () => {
        dismissTransientPopover();
        setContextMenu(null);
        setOmniboxFocused(false);
        setCommandQuery('');
        setCommandPaletteOpen((prev) => !prev);
      },
      bookmark: handleToggleBookmark,
      zoomIn: () => handleZoomStep('in'),
      zoomOut: () => handleZoomStep('out'),
      zoomReset: () => handleZoomStep('reset'),
    };
  });

  useEffect(() => {
    const bridge = window.shell;
    if (!bridge) return;
    return bridge.onCommand(({ command, payload }: ShellCommandPayload) => {
      const handlers = commandHandlersRef.current;
      switch (command) {
        case 'new-tab':
          handlers.newTab();
          break;
        case 'open-url':
          if (payload && /^https?:\/\//i.test(payload)) {
            handlers.newTab(payload);
          }
          break;
        case 'close-tab':
          handlers.closeTab();
          break;
        case 'focus-address':
          handlers.focusAddress();
          break;
        case 'reload':
          handlers.reload();
          break;
        case 'back':
          handlers.back();
          break;
        case 'forward':
          handlers.forward();
          break;
        case 'find-in-page':
          handlers.findInPage();
          break;
        case 'command-palette':
          handlers.commandPalette();
          break;
        case 'bookmark':
          handlers.bookmark();
          break;
        case 'zoom-in':
          handlers.zoomIn();
          break;
        case 'zoom-out':
          handlers.zoomOut();
          break;
        case 'zoom-reset':
          handlers.zoomReset();
          break;
      }
    });
  }, []);

  // Close popovers and context menu when clicking outside chrome (bookmarkTree stays open until ×)
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (contextMenu) {
        setContextMenu(null);
      }
      if (
        activePopover &&
        activePopover !== 'bookmarkTree' &&
        chromeRef.current &&
        !chromeRef.current.contains(e.target as Node)
      ) {
        setActivePopover(null);
      }
    };
    window.addEventListener('mousedown', handlePointerDown);
    return () => window.removeEventListener('mousedown', handlePointerDown);
  }, [activePopover, contextMenu]);

  // Configurable global browser chrome keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isRecordingShortcutRef.current) return;

      if (e.key === 'Escape') {
        if (commandPaletteOpen) {
          setCommandPaletteOpen(false);
          return;
        }
        if (findBarOpen) {
          handleCloseFindBar();
          return;
        }
        if (activePopover && activePopover !== 'bookmarkTree') {
          setActivePopover(null);
          return;
        }
        if (contextMenu) {
          setContextMenu(null);
          return;
        }
        if (activeTab?.isLoading) handleStopLoading(activeTab.id);
        return;
      }

      const combo = eventToKeyCombo(e);
      if (!combo) return;

      const target = e.target instanceof HTMLElement ? e.target : null;
      const isEditable =
        Boolean(target) &&
        (target!.tagName === 'INPUT' ||
          target!.tagName === 'TEXTAREA' ||
          target!.tagName === 'SELECT' ||
          target!.isContentEditable);
      if (isEditable && isSingleUnmodifiedKeyCombo(combo)) return;

      const action = findActionForCombo(settings.keybindings, combo, 'keyboard');
      if (!action) return;

      e.preventDefault();
      switch (action) {
        case 'newTab':
          handleNewTab();
          break;
        case 'closeTab':
          if (activeTab && !activeTab.pinned) handleCloseTab(activeTab.id);
          break;
        case 'duplicateTab':
          if (activeTab) handleDuplicateTab(activeTab.id);
          break;
        case 'nextTab':
          handleCycleTab(1);
          break;
        case 'prevTab':
          handleCycleTab(-1);
          break;
        case 'togglePin':
          if (activeTab) setTabs((prev) => togglePinTab(prev, activeTab.id));
          break;
        case 'toggleMute':
          if (activeTab) handleToggleMute(activeTab.id);
          break;
        case 'sleepActiveTab':
          if (activeTab) handleToggleSleepTab(activeTab.id);
          break;
        case 'goBack':
          handleGoBack();
          break;
        case 'goForward':
          handleGoForward();
          break;
        case 'reload':
          handleReloadOrStop();
          break;
        case 'focusAddress':
          omniboxInputRef.current?.focus();
          omniboxInputRef.current?.select();
          break;
        case 'zoomIn':
          handleZoomStep('in');
          break;
        case 'zoomOut':
          handleZoomStep('out');
          break;
        case 'zoomReset':
          handleZoomStep('reset');
          break;
        case 'commandPalette':
          if (commandPaletteOpen) {
            setCommandPaletteOpen(false);
          } else {
            handleOpenCommandPalette();
          }
          break;
        case 'findInPage':
          handleOpenFindInPage();
          break;
        case 'toggleBookmark':
          handleToggleBookmark();
          break;
        case 'openBookmarks':
          setContextMenu(null);
          setOmniboxFocused(false);
          setActivePopover((prev) => (prev === 'bookmark' ? null : 'bookmark'));
          break;
        case 'openBookmarkFolders':
          setContextMenu(null);
          setOmniboxFocused(false);
          setActivePopover((prev) => (prev === 'bookmarkTree' ? null : 'bookmarkTree'));
          break;
        case 'openHistory':
          setContextMenu(null);
          setOmniboxFocused(false);
          setActivePopover((prev) => (prev === 'history' ? null : 'history'));
          break;
        case 'openDownloads':
          setContextMenu(null);
          setOmniboxFocused(false);
          setActivePopover((prev) => (prev === 'downloads' ? null : 'downloads'));
          break;
        case 'openSettings':
          handleOpenSettings();
          break;
        case 'toggleSplitView':
          handleToggleSplitView();
          break;
        case 'toggleTabLayout':
          handleToggleTabLayout();
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activePopover,
    activeTab,
    commandPaletteOpen,
    contextMenu,
    findBarOpen,
    handleCloseFindBar,
    handleCloseTab,
    handleCycleTab,
    handleDuplicateTab,
    handleGoBack,
    handleGoForward,
    handleNewTab,
    handleOpenCommandPalette,
    handleOpenFindInPage,
    handleOpenSettings,
    handleReloadOrStop,
    handleStopLoading,
    handleToggleBookmark,
    handleToggleMute,
    handleToggleSleepTab,
    handleToggleSplitView,
    handleToggleTabLayout,
    handleZoomStep,
    settings.keybindings,
  ]);

  const shellStrings = getShellStrings(settings.locale);

  if (windowState !== 'open') {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#070606]">
        <button
          type="button"
          onClick={() => setWindowState('open')}
          className="pixel-btn flex items-center gap-3 bg-[#F4ECDC] px-4 py-2.5 font-mono text-[13px] font-bold text-[#070606] transition-colors hover:bg-[rgb(106,21,38)] hover:text-[#F4ECDC]"
        >
          <span
            className="font-pixel text-[11px] uppercase leading-none"
            style={{ textShadow: '1.5px 1.5px 0 var(--blood)' }}
          >
            ECS
          </span>
          <span>
            {windowState === 'minimized' ? shellStrings.restoreShell : shellStrings.reopenShell}
          </span>
          <span className="flex h-[20px] w-[20px] items-center justify-center bg-[#B8D8F0] text-[#070606]">
            ↗
          </span>
        </button>
      </div>
    );
  }

  const isBookmarked = activeTab ? isUrlBookmarked(bookmarks, activeTab.url) : false;
  const hasActiveDownload = downloads.some((d) => d.status === 'downloading');
  const isSplitActive = splitView.enabled && tabs.length >= 2;
  const activeError =
    activeTab && !activeTab.sleeping && !isInternalUrl(activeTab.url) ? activeTab.error : null;

  return (
    <div
      className={`flex h-screen w-screen flex-col bg-[#070606] transition-[padding] duration-150 ${
        isMaximized ? 'p-0' : 'p-3'
      }`}
    >
      {/* Electron Window Shell Container */}
      <div
        className={`relative flex h-full w-full flex-col overflow-hidden bg-[#070606] ${
          isMaximized
            ? 'rounded-none border-0'
            : 'border border-[#2A2522] shadow-[6px_6px_0_0_#6E0102]'
        }`}
      >
        {/* Top Browser Chrome: 92px 2-row in horizontal mode, 50px single-row in vertical mode */}
        <header
          ref={chromeRef}
          data-testid="browser-chrome"
          className={`ecs-drag-region relative z-40 w-full shrink-0 bg-[#0D0708] ${
            tabLayout === 'vertical' ? 'h-[50px]' : 'h-[92px]'
          }`}
        >
          {/* Row 1: Tab Strip & Window Controls (42px, shown only in horizontal mode) */}
          {tabLayout === 'horizontal' && (
            <TabStrip
              tabs={tabs}
              activeTabId={activeTab.id}
              splitTabIds={splitTabIds}
              isMaximized={isMaximized}
              locale={settings.locale}
              activePopover={activePopover}
              onSelectTab={handleSelectTab}
              onCloseTab={handleCloseTab}
              onNewTab={() => handleNewTab()}
              onToggleMute={handleToggleMute}
              onReorderTabs={(sourceId, targetId) =>
                setTabs((prev) => reorderTabs(prev, sourceId, targetId))
              }
              onSplitTabs={handleSplitTabPair}
              onSplitBookmark={handleSplitBookmarkOntoTab}
              onTabContextMenu={(e, tabId) => {
                e.preventDefault();
                dismissTransientPopover();
                setContextMenu({ tabId, x: e.clientX, y: e.clientY });
              }}
              onTogglePopover={(p) => {
                setContextMenu(null);
                setOmniboxFocused(false);
                setActivePopover(p);
              }}
              onMinimize={handleMinimizeWindow}
              onToggleMaximize={handleToggleMaximizeWindow}
              onCloseWindow={handleCloseWindow}
            />
          )}

          {/* Row 2: Navigation Toolbar & Omnibox (50px) */}
          <NavToolbar
            activeTab={activeTab}
            searchEngineId={searchEngineId}
            customSearchEngines={settings.customSearchEngines}
            toolbarItems={settings.toolbarItems}
            locale={settings.locale}
            isBookmarked={isBookmarked}
            hasActiveDownload={hasActiveDownload}
            splitViewEnabled={splitView.enabled}
            commandPaletteOpen={commandPaletteOpen}
            activePopover={activePopover}
            omniboxFocused={omniboxFocused}
            omniboxValue={omniboxValue}
            omniboxInputRef={omniboxInputRef}
            onGoBack={handleGoBack}
            onGoForward={handleGoForward}
            onReloadOrStop={handleReloadOrStop}
            onOmniboxFocus={() => {
              dismissTransientPopover();
              setContextMenu(null);
              setOmniboxFocused(true);
              setOmniboxValue(isInternalUrl(activeTab.url) ? '' : activeTab.url);
              window.requestAnimationFrame(() => omniboxInputRef.current?.select());
            }}
            onOmniboxBlur={() => {
              setOmniboxFocused(false);
            }}
            onOmniboxChange={setOmniboxValue}
            onOmniboxSubmit={handleOmniboxSubmit}
            onOmniboxKeyDown={handleOmniboxKeyDown}
            onToggleBookmark={handleToggleBookmark}
            onToggleSplitView={handleToggleSplitView}
            onOpenCommandPalette={handleOpenCommandPalette}
            onTogglePopover={(p) => {
              setContextMenu(null);
              setOmniboxFocused(false);
              setActivePopover(p);
            }}
            onCopyUrl={() => {
              if (navigator.clipboard?.writeText) {
                navigator.clipboard.writeText(activeTab.url).catch(() => {});
              }
            }}
            leadingSlot={
              tabLayout === 'vertical' ? (
                <div className="flex shrink-0 items-center pr-1">
                  <button
                    type="button"
                    onClick={() => setActivePopover(activePopover === 'about' ? null : 'about')}
                    aria-label={shellStrings.aboutEcsShell}
                    aria-expanded={activePopover === 'about'}
                    className={`pixel-btn-sm flex h-[28px] items-center gap-1.5 px-2 transition-colors whitespace-nowrap shrink-0 ${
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
              ) : undefined
            }
            trailingSlot={
              tabLayout === 'vertical' ? (
                <div
                  className="ml-1 flex h-full shrink-0 items-center border-l border-[rgba(244,236,220,0.08)]"
                  role="group"
                  aria-label={shellStrings.windowControls}
                >
                  <button
                    type="button"
                    onClick={handleMinimizeWindow}
                    aria-label={shellStrings.minimizeWindow}
                    title={shellStrings.minimize}
                    className="ecs-btn-anim ecs-icon-pop flex h-full w-[42px] items-center justify-center text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]"
                  >
                    <Minus className="h-[13px] w-[13px]" strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleMaximizeWindow}
                    aria-label={isMaximized ? shellStrings.restoreWindow : shellStrings.maximizeWindow}
                    title={isMaximized ? shellStrings.restore : shellStrings.maximize}
                    className="ecs-btn-anim ecs-icon-pop flex h-full w-[42px] items-center justify-center text-[#CFC6B4] hover:bg-[rgb(79,18,32)] hover:text-[#F4ECDC]"
                  >
                    {isMaximized ? (
                      <Copy className="h-[11px] w-[11px] rotate-90" strokeWidth={2} />
                    ) : (
                      <Square className="h-[11px] w-[11px]" strokeWidth={2} />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleCloseWindow}
                    aria-label={shellStrings.closeWindow}
                    title={shellStrings.close}
                    className="ecs-btn-anim ecs-x-spin flex h-full w-[44px] items-center justify-center text-[#CFC6B4] hover:bg-[#B00203] hover:text-[#F4ECDC]"
                  >
                    <X className="h-[14px] w-[14px]" strokeWidth={2.1} />
                  </button>
                </div>
              ) : undefined
            }
          />

          {/* Floating Omnibox Autocomplete Dropdown */}
          {omniboxFocused && (
            <OmniboxSuggestions
              suggestions={suggestions}
              selectedIndex={suggestionIndex}
              locale={settings.locale}
              topOffset={tabLayout === 'vertical' ? 48 : 90}
              leftOffset={tabLayout === 'vertical' ? 266 : 118}
              rightOffset={tabLayout === 'vertical' ? 347 : 225}
              onSelect={handleSelectSuggestion}
              onHover={setSuggestionIndex}
            />
          )}

          {/* Floating Browser Chrome Popovers */}
          <ChromePopovers
            activePopover={activePopover}
            tabLayout={tabLayout}
            splitViewEnabled={splitView.enabled}
            tabs={tabs}
            activeTab={activeTab}
            searchEngineId={searchEngineId}
            customSearchEngines={settings.customSearchEngines}
            menuItems={settings.menuItems}
            locale={settings.locale}
            openBookmarksInNewTab={settings.openBookmarksInNewTab}
            bookmarks={bookmarks}
            bookmarkFolders={bookmarkFolders}
            history={history}
            downloads={downloads}
            permissions={permissions}
            appInfo={appInfo}
            onClose={() => setActivePopover(null)}
            onSelectTab={handleSelectTab}
            onCloseTab={handleCloseTab}
            onNewTab={handleNewTab}
            onOpenSettings={handleOpenSettings}
            onNavigateActive={handleNavigateActive}
            onSelectSearchEngine={handleSelectSearchEngine}
            onToggleTabLayout={handleToggleTabLayout}
            onToggleSplitView={handleToggleSplitView}
            onOpenCommandPalette={handleOpenCommandPalette}
            onOpenFindInPage={handleOpenFindInPage}
            onSleepInactiveTabs={handleSleepInactiveTabs}
            onReload={handleReloadOrStop}
            onZoomStep={handleZoomStep}
            onRemoveBookmark={(id) =>
              setBookmarks((prev) => prev.filter((b) => b.id !== id))
            }
            onClearHistory={() => setHistory([])}
            onPauseDownload={(id) => {
              window.shell?.downloads.pause(id).catch(() => {});
            }}
            onResumeDownload={(id) => {
              window.shell?.downloads.resume(id).catch(() => {});
            }}
            onCancelDownload={(id) => {
              window.shell?.downloads.cancel(id).catch(() => {});
            }}
            onOpenDownload={(id) => {
              window.shell?.downloads.open(id).catch(() => {});
            }}
            onShowDownloadInFolder={(id) => {
              window.shell?.downloads.showInFolder(id).catch(() => {});
            }}
            onRemoveDownload={(id) =>
              setDownloads((prev) => prev.filter((d) => d.id !== id))
            }
            onClearCompletedDownloads={() =>
              setDownloads((prev) =>
                prev.filter(
                  (d) =>
                    d.status !== 'completed' &&
                    d.status !== 'canceled' &&
                    d.status !== 'interrupted',
                ),
              )
            }
            onUpdatePermission={handleUpdatePermission}
            onOpenExternal={handleOpenExternal}
            onOpenPopover={(p) => setActivePopover(p)}
          />

          {/* Nested Bookmark Folder Tree Organizer (stays open until × is clicked) */}
          {activePopover === 'bookmarkTree' && (
            <BookmarkTreePopover
              tabLayout={tabLayout}
              verticalTabWidth={verticalTabWidth}
              locale={settings.locale}
              openBookmarksInNewTab={settings.openBookmarksInNewTab}
              activeTab={activeTab}
              bookmarks={bookmarks}
              folders={bookmarkFolders}
              onClose={() => setActivePopover(null)}
              onNavigateActive={handleNavigateActive}
              onNewTab={handleNewTab}
              onCreateFolder={handleCreateFolder}
              onRenameFolder={handleRenameFolder}
              onDeleteFolder={handleDeleteFolder}
              onMoveFolder={handleMoveFolder}
              onAddBookmark={handleAddBookmarkToFolder}
              onUpsertBookmark={handleUpsertBookmarkInFolder}
              onRemoveBookmark={(id) =>
                setBookmarks((prev) => prev.filter((b) => b.id !== id))
              }
              onMoveBookmark={handleMoveBookmark}
            />
          )}
        </header>

        {/* Body region: optional left VerticalTabRail + persistent <webview> host + Split View overlay */}
        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          {tabLayout === 'vertical' && (
            <VerticalTabRail
              tabs={tabs}
              activeTabId={activeTab.id}
              splitTabIds={splitTabIds}
              bookmarkTreeOpen={activePopover === 'bookmarkTree'}
              locale={settings.locale}
              width={verticalTabWidth}
              onResizeWidth={handleResizeVerticalTabWidth}
              onSelectTab={handleSelectTab}
              onCloseTab={handleCloseTab}
              onNewTab={() => handleNewTab()}
              onToggleBookmarkTree={() => {
                setContextMenu(null);
                setOmniboxFocused(false);
                setActivePopover((prev) => (prev === 'bookmarkTree' ? null : 'bookmarkTree'));
              }}
              onToggleMute={handleToggleMute}
              onReorderTabs={(sourceId, targetId) =>
                setTabs((prev) => reorderTabs(prev, sourceId, targetId))
              }
              onSplitTabs={handleSplitTabPair}
              onSplitBookmark={handleSplitBookmarkOntoTab}
              onTabContextMenu={(e, tabId) => {
                e.preventDefault();
                dismissTransientPopover();
                setContextMenu({ tabId, x: e.clientX, y: e.clientY });
              }}
              onSwitchToHorizontal={handleToggleTabLayout}
            />
          )}

          {/* Persistent <webview> container — never reparented on Split View toggle */}
          <main
            data-testid="webview-viewport"
            aria-label={settings.locale === 'ru' ? 'Окно браузера' : 'Webview viewport'}
            className="relative flex-1 min-w-0 bg-[#070606]"
          >
            <WebViewHost
              ref={webviewHostRef}
              tabs={tabs}
              activeTabId={activeTab.id}
              splitView={splitView}
              callbacks={webviewCallbacks}
            />

            {/* Internal ecs://settings & ecs://newtab renderer pages (single view and per-pane split view) */}
            {!isSplitActive && activeTab && isSettingsUrl(activeTab.url) && (
              <SettingsPage
                tabId={activeTab.id}
                zoom={activeTab.zoom}
                style={{ inset: 0 }}
                settings={settings}
                tabLayout={tabLayout}
                searchEngineId={searchEngineId}
                permissions={permissions}
                historyCount={history.length}
                downloadsCount={downloads.length}
                bookmarksCount={bookmarks.length}
                foldersCount={bookmarkFolders.length}
                updateState={updateState}
                requestedSection={settingsSectionReq}
                onUpdateSettings={handleUpdateSettings}
                onResetSettings={handleResetSettings}
                onSetTabLayout={handleSetTabLayout}
                onSelectSearchEngine={handleSelectSearchEngine}
                onApplyZoomAllTabs={handleApplyZoomAllTabs}
                onUpdatePermission={handleUpdatePermission}
                onClearHistory={() => setHistory([])}
                onClearDownloads={() => setDownloads([])}
                onExportBundle={handleExportBundle}
                onImportBundle={handleImportBundle}
                onCheckUpdates={handleCheckUpdates}
                onDownloadUpdate={handleDownloadUpdate}
                onInstallUpdate={handleInstallUpdate}
                onSetAutoCheckUpdates={handleSetAutoCheckUpdates}
                onRecordingShortcutChange={handleRecordingShortcutChange}
              />
            )}
            {!isSplitActive && activeTab && !isSettingsUrl(activeTab.url) && isNewTabUrl(activeTab.url) && (
              <NewTabPage
                tabId={activeTab.id}
                searchEngineId={searchEngineId}
                bookmarks={bookmarks}
                history={history}
                openTabCount={tabs.length}
                zoom={activeTab.zoom}
                settings={settings}
                updateState={updateState}
                style={{ inset: 0 }}
                onNavigate={(url, title) => handleNavigateTab(activeTab.id, url, title)}
                onOpenNewTab={(url) => handleNewTab(url)}
                onOpenUpdates={handleOpenUpdatesFromNewTab}
                onSelectSearchEngine={handleSelectSearchEngine}
                onAddBookmark={(entry) => handleAddBookmarkToFolder(entry)}
                onRemoveBookmark={(id) =>
                  setBookmarks((prev) => prev.filter((b) => b.id !== id))
                }
              />
            )}

            {/* Non-reparenting Split View chrome overlay */}
            {isSplitActive && (() => {
              const leftTab = tabs.find((t) => t.id === splitView.leftTabId) ?? activeTab;
              const rightTab =
                tabs.find((t) => t.id === splitView.rightTabId) ??
                tabs.find((t) => t.id !== leftTab.id) ??
                activeTab;
              const leftStyle: React.CSSProperties = {
                top: '28px',
                bottom: 0,
                left: 0,
                width: `calc(${splitView.ratio * 100}% - 2.5px)`,
              };
              const rightStyle: React.CSSProperties = {
                top: '28px',
                bottom: 0,
                right: 0,
                width: `calc(${(1 - splitView.ratio) * 100}% - 2.5px)`,
              };
              return (
                <>
                  {isSettingsUrl(leftTab.url) && (
                    <SettingsPage
                      tabId={leftTab.id}
                      compact
                      zoom={leftTab.zoom}
                      style={leftStyle}
                      settings={settings}
                      tabLayout={tabLayout}
                      searchEngineId={searchEngineId}
                      permissions={permissions}
                      historyCount={history.length}
                      downloadsCount={downloads.length}
                      bookmarksCount={bookmarks.length}
                      foldersCount={bookmarkFolders.length}
                      updateState={updateState}
                      requestedSection={settingsSectionReq}
                      onFocusPane={() => handleFocusSplitPane('left')}
                      onUpdateSettings={handleUpdateSettings}
                      onResetSettings={handleResetSettings}
                      onSetTabLayout={handleSetTabLayout}
                      onSelectSearchEngine={handleSelectSearchEngine}
                      onApplyZoomAllTabs={handleApplyZoomAllTabs}
                      onUpdatePermission={handleUpdatePermission}
                      onClearHistory={() => setHistory([])}
                      onClearDownloads={() => setDownloads([])}
                      onExportBundle={handleExportBundle}
                      onImportBundle={handleImportBundle}
                      onCheckUpdates={handleCheckUpdates}
                      onDownloadUpdate={handleDownloadUpdate}
                      onInstallUpdate={handleInstallUpdate}
                      onSetAutoCheckUpdates={handleSetAutoCheckUpdates}
                      onRecordingShortcutChange={handleRecordingShortcutChange}
                    />
                  )}
                  {!isSettingsUrl(leftTab.url) && isNewTabUrl(leftTab.url) && (
                    <NewTabPage
                      tabId={leftTab.id}
                      compact
                      searchEngineId={searchEngineId}
                      bookmarks={bookmarks}
                      history={history}
                      openTabCount={tabs.length}
                      zoom={leftTab.zoom}
                      settings={settings}
                      updateState={updateState}
                      style={leftStyle}
                      onFocusPane={() => handleFocusSplitPane('left')}
                      onNavigate={(url, title) => handleNavigateTab(leftTab.id, url, title)}
                      onOpenNewTab={(url) => handleNewTab(url)}
                      onOpenUpdates={handleOpenUpdatesFromNewTab}
                      onSelectSearchEngine={handleSelectSearchEngine}
                      onAddBookmark={(entry) => handleAddBookmarkToFolder(entry)}
                      onRemoveBookmark={(id) =>
                        setBookmarks((prev) => prev.filter((b) => b.id !== id))
                      }
                    />
                  )}
                  {isSettingsUrl(rightTab.url) && (
                    <SettingsPage
                      tabId={rightTab.id}
                      compact
                      zoom={rightTab.zoom}
                      style={rightStyle}
                      settings={settings}
                      tabLayout={tabLayout}
                      searchEngineId={searchEngineId}
                      permissions={permissions}
                      historyCount={history.length}
                      downloadsCount={downloads.length}
                      bookmarksCount={bookmarks.length}
                      foldersCount={bookmarkFolders.length}
                      updateState={updateState}
                      requestedSection={settingsSectionReq}
                      onFocusPane={() => handleFocusSplitPane('right')}
                      onUpdateSettings={handleUpdateSettings}
                      onResetSettings={handleResetSettings}
                      onSetTabLayout={handleSetTabLayout}
                      onSelectSearchEngine={handleSelectSearchEngine}
                      onApplyZoomAllTabs={handleApplyZoomAllTabs}
                      onUpdatePermission={handleUpdatePermission}
                      onClearHistory={() => setHistory([])}
                      onClearDownloads={() => setDownloads([])}
                      onExportBundle={handleExportBundle}
                      onImportBundle={handleImportBundle}
                      onCheckUpdates={handleCheckUpdates}
                      onDownloadUpdate={handleDownloadUpdate}
                      onInstallUpdate={handleInstallUpdate}
                      onSetAutoCheckUpdates={handleSetAutoCheckUpdates}
                      onRecordingShortcutChange={handleRecordingShortcutChange}
                    />
                  )}
                  {!isSettingsUrl(rightTab.url) && isNewTabUrl(rightTab.url) && (
                    <NewTabPage
                      tabId={rightTab.id}
                      compact
                      searchEngineId={searchEngineId}
                      bookmarks={bookmarks}
                      history={history}
                      openTabCount={tabs.length}
                      zoom={rightTab.zoom}
                      settings={settings}
                      updateState={updateState}
                      style={rightStyle}
                      onFocusPane={() => handleFocusSplitPane('right')}
                      onNavigate={(url, title) => handleNavigateTab(rightTab.id, url, title)}
                      onOpenNewTab={(url) => handleNewTab(url)}
                      onOpenUpdates={handleOpenUpdatesFromNewTab}
                      onSelectSearchEngine={handleSelectSearchEngine}
                      onAddBookmark={(entry) => handleAddBookmarkToFolder(entry)}
                      onRemoveBookmark={(id) =>
                        setBookmarks((prev) => prev.filter((b) => b.id !== id))
                      }
                    />
                  )}
                  <SplitViewport
                    leftTab={leftTab}
                    rightTab={rightTab}
                    allTabs={tabs}
                    ratio={splitView.ratio}
                    activePane={splitView.activePane}
                    locale={settings.locale}
                    onFocusPane={handleFocusSplitPane}
                    onChangePaneTab={handleChangeSplitPaneTab}
                    onSwap={() =>
                      setSplitView((prev) => ({
                        ...prev,
                        leftTabId: prev.rightTabId,
                        rightTabId: prev.leftTabId,
                        activePane: prev.activePane === 'left' ? 'right' : 'left',
                      }))
                    }
                    onCloseSplit={() => setSplitView((prev) => ({ ...prev, enabled: false }))}
                    onResize={(nextRatio) =>
                      setSplitView((prev) => ({ ...prev, ratio: nextRatio }))
                    }
                  />
                </>
              );
            })()}

            {/* Real did-fail-load error bar */}
            {activeError && (
              <div
                role="alert"
                data-testid="load-error-bar"
                className={`absolute inset-x-3 z-30 flex items-center justify-between gap-3 border border-[#B00203] bg-[#0D0708]/95 px-3 py-2 font-mono text-[12px] text-[#F4ECDC] shadow-[4px_4px_0_0_#6E0102] ${
                  isSplitActive ? 'top-[38px]' : 'top-3'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-[#FF3B2F]" strokeWidth={2.2} />
                  <span className="truncate">
                    <strong className="text-[#FF3B2F]">ERR {activeError.code}</strong>{' '}
                    {activeError.description}
                    {activeError.validatedURL ? ` — ${activeError.validatedURL}` : ''}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleReloadTab(activeTab.id)}
                    className="ecs-btn-anim pixel-btn-sm flex items-center gap-1.5 bg-[#F4ECDC] px-2.5 py-1 text-[11px] font-bold text-[#070606] hover:bg-[rgb(106,21,38)] hover:text-[#F4ECDC]"
                  >
                    <RotateCw className="h-3 w-3" />
                    {shellStrings.reload}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setTabs((prev) =>
                        prev.map((t) => (t.id === activeTab.id ? { ...t, error: null } : t)),
                      )
                    }
                    aria-label={shellStrings.dismissError}
                    className="ecs-btn-anim ecs-x-spin flex h-6 w-6 items-center justify-center text-[#8C8478] hover:bg-[#B00203] hover:text-[#F4ECDC]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </main>
        </div>

        {/* Floating Find in Page bar (Ctrl+F) */}
        <FindInPageBar
          open={findBarOpen}
          query={findQuery}
          matchCase={findMatchCase}
          activeMatchIndex={Math.max(0, findResult.activeMatchOrdinal - 1)}
          totalMatches={findResult.matches}
          tabLayout={tabLayout}
          locale={settings.locale}
          splitViewEnabled={isSplitActive}
          onQueryChange={setFindQuery}
          onToggleMatchCase={() => setFindMatchCase((prev) => !prev)}
          onPrev={handleFindPrev}
          onNext={handleFindNext}
          onClose={handleCloseFindBar}
        />

        {/* Keyboard-first Command Palette (Ctrl+K) */}
        <CommandPalette
          open={commandPaletteOpen}
          query={commandQuery}
          items={commandPaletteItems}
          locale={settings.locale}
          onQueryChange={setCommandQuery}
          onClose={() => setCommandPaletteOpen(false)}
          onExecute={handleExecuteCommand}
        />

        {/* Right-click tab context menu */}
        {contextMenu && (() => {
          const targetTab = tabs.find((t) => t.id === contextMenu.tabId);
          if (!targetTab) return null;
          return (
            <TabContextMenu
              x={contextMenu.x}
              y={contextMenu.y}
              tab={targetTab}
              tabLayout={tabLayout}
              locale={settings.locale}
              totalTabs={tabs.length}
              onClose={() => setContextMenu(null)}
              onReload={handleReloadTab}
              onDuplicate={handleDuplicateTab}
              onTogglePin={(id) => setTabs((prev) => togglePinTab(prev, id))}
              onToggleMute={handleToggleMute}
              onToggleSleep={handleToggleSleepTab}
              onOpenInSplit={handleOpenTabInSplit}
              onToggleTabLayout={handleToggleTabLayout}
              onCloseTab={handleCloseTab}
              onCloseOthers={(id) => {
                const countToClose = tabs.filter((t) => t.id !== id && !t.pinned).length;
                if (settings.confirmCloseMultipleTabs && countToClose > 1) {
                  setConfirmCloseOthersTabId(id);
                  return;
                }
                setTabs((prev) => prev.filter((t) => t.id === id || t.pinned));
                setActiveTabId(id);
                setSplitView((prev) => ({ ...prev, enabled: false, activePane: 'left' }));
              }}
            />
          );
        })()}

        {/* Confirmation modal for Close Other Tabs */}
        {confirmCloseOthersTabId && (() => {
          const t = getShellStrings(settings.locale);
          const count = tabs.filter((tab) => tab.id !== confirmCloseOthersTabId && !tab.pinned).length;
          return (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={t.confirmCloseOthersTitle}
              className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4"
              onMouseDown={() => setConfirmCloseOthersTabId(null)}
            >
              <div
                onMouseDown={(e) => e.stopPropagation()}
                className="pixel-popover ecs-popover-enter w-full max-w-[380px] p-5 font-mono text-[#F4ECDC]"
              >
                <div className="text-[14px] font-bold">{t.confirmCloseOthersTitle}</div>
                <p className="mt-2 text-[12px] text-[#CFC6B4]">{t.confirmCloseOthersDesc(count)}</p>
                <div className="mt-4 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmCloseOthersTabId(null)}
                    className="ecs-btn-anim border border-[#2A2522] bg-[#1A1715] px-3 py-1.5 text-[11.5px] text-[#CFC6B4] hover:border-[#F4ECDC] hover:text-[#F4ECDC]"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = confirmCloseOthersTabId;
                      setConfirmCloseOthersTabId(null);
                      setTabs((prev) => prev.filter((tab) => tab.id === targetId || tab.pinned));
                      setActiveTabId(targetId);
                      setSplitView((prev) => ({ ...prev, enabled: false, activePane: 'left' }));
                    }}
                    className="ecs-btn-anim pixel-btn-sm bg-[#B00203] px-3 py-1.5 text-[11.5px] font-bold text-[#F4ECDC] hover:bg-[#D10F0C]"
                  >
                    {t.confirmCloseOthersAction}
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
