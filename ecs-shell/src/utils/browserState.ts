import type {
  BookmarkFolder,
  BookmarkItem,
  BrowserTab,
  CommandPaletteItem,
  DownloadItem,
  FaviconKey,
  HistoryEntry,
  LocaleCode,
  OmniboxSuggestion,
  ParsedUrlParts,
  SearchEngineId,
  SearchEngineOption,
  SitePermissionState,
  SplitViewState,
} from '../types/browser';
import { getShellStrings, localizeTabTitle } from './i18n';

export const ZOOM_LEVELS = [50, 67, 75, 80, 90, 100, 110, 125, 150, 175, 200] as const;

export const NEW_TAB_URL = 'ecs://newtab';
export const SETTINGS_URL = 'ecs://settings';

export function isSettingsUrl(url: string): boolean {
  return url.trim().toLowerCase() === SETTINGS_URL;
}

export function isNewTabUrl(url: string): boolean {
  const lower = url.trim().toLowerCase();
  return !lower || lower === NEW_TAB_URL || lower === 'about:blank';
}

export function isInternalUrl(url: string): boolean {
  const lower = url.trim().toLowerCase();
  return !lower || lower === NEW_TAB_URL || lower === SETTINGS_URL || lower === 'about:blank';
}

export const DEFAULT_PERMISSIONS: SitePermissionState = {
  camera: 'ask',
  microphone: 'ask',
  notifications: 'ask',
};

export const SEARCH_ENGINES: readonly SearchEngineOption[] = [
  {
    id: 'duckduckgo',
    name: 'DuckDuckGo',
    domain: 'duckduckgo.com',
    searchUrlTemplate: 'https://duckduckgo.com/?q={q}',
  },
  {
    id: 'google',
    name: 'Google',
    domain: 'google.com',
    searchUrlTemplate: 'https://www.google.com/search?q={q}',
  },
  {
    id: 'brave',
    name: 'Brave Search',
    domain: 'search.brave.com',
    searchUrlTemplate: 'https://search.brave.com/search?q={q}',
  },
  {
    id: 'yandex',
    name: 'Yandex',
    domain: 'ya.ru',
    searchUrlTemplate: 'https://ya.ru/search/?text={q}',
  },
  {
    id: 'kagi',
    name: 'Kagi',
    domain: 'kagi.com',
    searchUrlTemplate: 'https://kagi.com/search?q={q}',
  },
  {
    id: 'github',
    name: 'GitHub',
    domain: 'github.com',
    searchUrlTemplate: 'https://github.com/search?q={q}',
  },
] as const;

export const DEFAULT_SEARCH_ENGINE_ID: SearchEngineId = 'google';

export function getAllSearchEngines(
  customEngines: readonly SearchEngineOption[] = [],
): SearchEngineOption[] {
  return [...SEARCH_ENGINES, ...customEngines];
}

export function getSearchEngine(
  id: SearchEngineId,
  customEngines: readonly SearchEngineOption[] = [],
): SearchEngineOption {
  const all = getAllSearchEngines(customEngines);
  return all.find((engine) => engine.id === id) ?? SEARCH_ENGINES[1];
}

export function buildSearchUrl(
  query: string,
  engineId: SearchEngineId = DEFAULT_SEARCH_ENGINE_ID,
  customEngines: readonly SearchEngineOption[] = [],
): string {
  const engine = getSearchEngine(engineId, customEngines);
  return engine.searchUrlTemplate.replace('{q}', encodeURIComponent(query.trim()));
}

export function inferFavicon(url: string): FaviconKey {
  const lower = url.toLowerCase();
  if (!lower || lower === 'about:blank' || lower === NEW_TAB_URL || lower === SETTINGS_URL) return 'ecs';
  if (lower.includes('electronjs.org')) return 'electron';
  if (lower.includes('github.com')) return 'github';
  if (lower.includes('developer.mozilla.org')) return 'mdn';
  if (lower.includes('nodejs.org')) return 'nodejs';
  if (lower.includes('figma.com')) return 'figma';
  if (lower.includes('wikipedia.org')) return 'wiki';
  if (
    lower.includes('duckduckgo.com/?q=') ||
    lower.includes('google.com/search') ||
    lower.includes('search.brave.com') ||
    lower.includes('ya.ru/search') ||
    lower.includes('kagi.com/search') ||
    lower.includes('search?q=')
  ) {
    return 'search';
  }
  return 'globe';
}

export function deriveTitleFromUrl(url: string): string {
  if (isSettingsUrl(url)) return 'Settings';
  if (!url || isInternalUrl(url)) return 'New Tab';
  try {
    const parsed = new URL(url);
    const searchQuery = parsed.searchParams.get('q') || parsed.searchParams.get('text');
    if (searchQuery) return `${searchQuery} — Search`;
    const host = parsed.hostname.replace(/^www\./, '');
    const pathTail = parsed.pathname.split('/').filter(Boolean).pop();
    if (pathTail && pathTail.length <= 28) {
      return `${host} — ${pathTail}`;
    }
    return host || url;
  } catch {
    return url;
  }
}

export function parseUrlParts(rawUrl: string): ParsedUrlParts {
  const trimmed = rawUrl.trim();
  if (isSettingsUrl(trimmed)) {
    return {
      protocol: 'ecs://',
      host: 'settings',
      rest: '',
      security: 'internal',
    };
  }
  if (!trimmed || trimmed === NEW_TAB_URL) {
    return {
      protocol: 'ecs://',
      host: 'newtab',
      rest: '',
      security: 'internal',
    };
  }
  if (trimmed === 'about:blank') {
    return {
      protocol: '',
      host: 'about:blank',
      rest: '',
      security: 'internal',
    };
  }
  try {
    const parsed = new URL(trimmed);
    const isSecure = parsed.protocol === 'https:';
    const isInternal = parsed.protocol === 'about:';
    const rest = `${parsed.pathname === '/' && !parsed.search && !parsed.hash ? '' : parsed.pathname}${parsed.search}${parsed.hash}`;
    return {
      protocol: isInternal ? '' : `${parsed.protocol}//`,
      host: isInternal ? trimmed : parsed.host,
      rest: isInternal ? '' : rest,
      security: isInternal ? 'internal' : isSecure ? 'secure' : 'insecure',
    };
  } catch {
    return {
      protocol: '',
      host: trimmed,
      rest: '',
      security: 'insecure',
    };
  }
}

export function getOriginKey(url: string): string {
  if (!url || isInternalUrl(url)) return 'default';
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.origin;
    }
    return 'default';
  } catch {
    return 'default';
  }
}

export function normalizeNavigationInput(
  rawInput: string,
  searchEngineId: SearchEngineId = DEFAULT_SEARCH_ENGINE_ID,
  customEngines: readonly SearchEngineOption[] = [],
): {
  url: string;
  isSearch: boolean;
} {
  const input = rawInput.trim();
  if (isSettingsUrl(input)) return { url: SETTINGS_URL, isSearch: false };
  if (!input || isInternalUrl(input)) return { url: NEW_TAB_URL, isSearch: false };

  if (/^https?:\/\//i.test(input)) {
    return { url: input, isSearch: false };
  }

  if (/^localhost(:\d+)?(\/.*)?$/i.test(input) || /^\d{1,3}(\.\d{1,3}){3}(:\d+)?(\/.*)?$/.test(input)) {
    return { url: `http://${input}`, isSearch: false };
  }

  const looksLikeDomain = !/\s/.test(input) && /^[a-z0-9-]+(\.[a-z0-9-]+)+([/:?#].*)?$/i.test(input);
  if (looksLikeDomain) {
    return { url: `https://${input}`, isSearch: false };
  }

  return {
    url: buildSearchUrl(input, searchEngineId, customEngines),
    isSearch: true,
  };
}

export function createTab(
  id: string,
  url: string = NEW_TAB_URL,
  overrides: Partial<BrowserTab> = {},
): BrowserTab {
  const resolvedUrl = url.trim() || NEW_TAB_URL;
  const title = overrides.title ?? deriveTitleFromUrl(resolvedUrl);
  const favicon = overrides.favicon ?? inferFavicon(resolvedUrl);
  return {
    id,
    url: resolvedUrl,
    title,
    favicon,
    pinned: false,
    muted: false,
    audible: false,
    isLoading: false,
    canGoBack: false,
    canGoForward: false,
    error: null,
    zoom: 100,
    loadSeq: 0,
    lastActiveAt: Date.now(),
    ...overrides,
  };
}

export function closeTabById(
  tabs: BrowserTab[],
  activeTabId: string,
  targetId: string,
): { tabs: BrowserTab[]; activeTabId: string; closedTab: BrowserTab | null } {
  const idx = tabs.findIndex((t) => t.id === targetId);
  if (idx === -1) return { tabs, activeTabId, closedTab: null };
  const closedTab = tabs[idx];
  const remaining = tabs.filter((t) => t.id !== targetId);

  if (remaining.length === 0) {
    return { tabs: [], activeTabId: '', closedTab };
  }

  let nextActiveId = activeTabId;
  if (activeTabId === targetId) {
    const neighbor = remaining[Math.min(idx, remaining.length - 1)];
    nextActiveId = neighbor.id;
  }
  return { tabs: remaining, activeTabId: nextActiveId, closedTab };
}

export function togglePinTab(tabs: BrowserTab[], targetId: string): BrowserTab[] {
  const updated = tabs.map((t) => (t.id === targetId ? { ...t, pinned: !t.pinned } : t));
  const pinned = updated.filter((t) => t.pinned);
  const unpinned = updated.filter((t) => !t.pinned);
  return [...pinned, ...unpinned];
}

export function reorderTabs(
  tabs: BrowserTab[],
  sourceId: string,
  targetId: string,
): BrowserTab[] {
  if (sourceId === targetId) return tabs;
  const sourceIdx = tabs.findIndex((t) => t.id === sourceId);
  const targetIdx = tabs.findIndex((t) => t.id === targetId);
  if (sourceIdx === -1 || targetIdx === -1) return tabs;
  if (tabs[sourceIdx].pinned !== tabs[targetIdx].pinned) return tabs;

  const copy = [...tabs];
  const [moved] = copy.splice(sourceIdx, 1);
  copy.splice(targetIdx, 0, moved);
  return copy;
}

export const BOOKMARK_DRAG_MIME = 'application/x-ecs-bookmark';
export const TAB_DRAG_MIME = 'application/x-ecs-tab';

export type TabDropMode = 'before' | 'after' | 'split';

export interface BookmarkDragPayload {
  bookmarkId?: string;
  url: string;
  title: string;
  favicon?: FaviconKey;
  faviconUrl?: string;
}

export interface TabDragPayload {
  tabId: string;
  url: string;
  title: string;
  favicon?: FaviconKey;
  faviconUrl?: string;
}

export function resolveTabDropMode(
  offset: number,
  size: number,
  isBookmarkDrag: boolean = false,
): TabDropMode {
  if (isBookmarkDrag) return 'split';
  if (!Number.isFinite(size) || size <= 0) return 'split';
  const ratio = offset / size;
  if (ratio < 0.26) return 'before';
  if (ratio > 0.74) return 'after';
  return 'split';
}

export function parseBookmarkDragPayload(raw: string): BookmarkDragPayload | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = JSON.parse(raw) as Partial<BookmarkDragPayload>;
    if (typeof parsed?.url !== 'string' || !parsed.url.trim()) return null;
    if (!/^https?:\/\//i.test(parsed.url.trim())) return null;
    const result: BookmarkDragPayload = {
      url: parsed.url.trim(),
      title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim() : deriveTitleFromUrl(parsed.url),
      favicon: parsed.favicon,
      faviconUrl: typeof parsed.faviconUrl === 'string' && /^https?:\/\//i.test(parsed.faviconUrl)
        ? parsed.faviconUrl
        : undefined,
    };
    if (typeof parsed.bookmarkId === 'string' && parsed.bookmarkId.trim()) {
      result.bookmarkId = parsed.bookmarkId.trim();
    }
    return result;
  } catch {
    return null;
  }
}

export function parseTabDragPayload(raw: string): TabDragPayload | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = JSON.parse(raw) as Partial<TabDragPayload>;
    if (typeof parsed?.tabId !== 'string' || !parsed.tabId.trim()) return null;
    if (typeof parsed?.url !== 'string' || !parsed.url.trim()) return null;
    if (!/^https?:\/\//i.test(parsed.url.trim())) return null;
    return {
      tabId: parsed.tabId.trim(),
      url: parsed.url.trim(),
      title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim() : deriveTitleFromUrl(parsed.url),
      favicon: parsed.favicon,
      faviconUrl: typeof parsed.faviconUrl === 'string' && /^https?:\/\//i.test(parsed.faviconUrl)
        ? parsed.faviconUrl
        : undefined,
    };
  } catch {
    return null;
  }
}

export function upsertBookmarkInFolder(
  bookmarks: BookmarkItem[],
  entry: {
    bookmarkId?: string;
    url: string;
    title?: string;
    favicon?: FaviconKey;
    faviconUrl?: string;
  },
  targetFolderId?: string,
): BookmarkItem[] {
  if (entry.bookmarkId) {
    const existingById = bookmarks.find((bm) => bm.id === entry.bookmarkId);
    if (existingById) {
      return bookmarks.map((bm) =>
        bm.id === entry.bookmarkId ? { ...bm, folderId: targetFolderId } : bm,
      );
    }
  }

  const cleanUrl = entry.url.trim();
  if (!cleanUrl || isInternalUrl(cleanUrl)) return bookmarks;
  if (!/^https?:\/\//i.test(cleanUrl)) return bookmarks;

  const existingByUrl = bookmarks.find((bm) => bm.url === cleanUrl);
  if (existingByUrl) {
    return bookmarks.map((bm) =>
      bm.id === existingByUrl.id
        ? {
            ...bm,
            folderId: targetFolderId,
            faviconUrl: bm.faviconUrl ?? entry.faviconUrl,
          }
        : bm,
    );
  }

  const newItem: BookmarkItem = {
    id: `bm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    title: (entry.title?.trim() || deriveTitleFromUrl(cleanUrl)),
    url: cleanUrl,
    favicon: entry.favicon ?? inferFavicon(cleanUrl),
    faviconUrl: entry.faviconUrl,
    folderId: targetFolderId,
  };
  return [...bookmarks, newItem];
}

export function stepZoom(current: number, direction: 'in' | 'out' | 'reset'): number {
  if (direction === 'reset') return 100;
  if (direction === 'in') {
    const next = ZOOM_LEVELS.find((lvl) => lvl > current);
    return next ?? ZOOM_LEVELS[ZOOM_LEVELS.length - 1];
  }
  const prev = [...ZOOM_LEVELS].reverse().find((lvl) => lvl < current);
  return prev ?? ZOOM_LEVELS[0];
}

export function recordHistoryEntry(
  history: HistoryEntry[],
  entry: Omit<HistoryEntry, 'timestamp' | 'favicon'> & {
    timestamp?: number;
    favicon?: FaviconKey;
  },
  limit: number = 200,
): HistoryEntry[] {
  const url = entry.url.trim();
  if (!url || isInternalUrl(url)) return history;
  const normalized: HistoryEntry = {
    url,
    title: entry.title.trim() || deriveTitleFromUrl(url),
    favicon: entry.favicon ?? inferFavicon(url),
    faviconUrl: entry.faviconUrl,
    timestamp: entry.timestamp ?? Date.now(),
  };
  return [normalized, ...history.filter((h) => h.url !== url)].slice(0, limit);
}

export function upsertDownloadItem(
  downloads: DownloadItem[],
  incoming: DownloadItem,
): DownloadItem[] {
  const idx = downloads.findIndex((d) => d.id === incoming.id);
  if (idx === -1) {
    return [incoming, ...downloads];
  }
  const copy = [...downloads];
  copy[idx] = incoming;
  return copy;
}

export function buildOmniboxSuggestions(
  query: string,
  tabs: BrowserTab[],
  bookmarks: BookmarkItem[],
  globalHistory: HistoryEntry[],
  searchEngineId: SearchEngineId = DEFAULT_SEARCH_ENGINE_ID,
  customEngines: readonly SearchEngineOption[] = [],
  locale: LocaleCode = 'en',
): OmniboxSuggestion[] {
  const trimmed = query.trim();
  const q = trimmed.toLowerCase();
  const suggestions: OmniboxSuggestion[] = [];
  const seenUrls = new Set<string>();
  const activeEngine = getSearchEngine(searchEngineId, customEngines);
  const t = getShellStrings(locale);

  if (trimmed) {
    const normalized = normalizeNavigationInput(trimmed, searchEngineId, customEngines);
    if (!normalized.isSearch && normalized.url !== NEW_TAB_URL) {
      suggestions.push({
        id: 'primary-nav',
        kind: 'navigate',
        title: isSettingsUrl(normalized.url)
          ? 'ecs://settings'
          : normalized.url.replace(/^https?:\/\//, ''),
        subtitle: isSettingsUrl(normalized.url) ? t.settingsTitle : t.navigateToUrl,
        url: normalized.url,
        favicon: inferFavicon(normalized.url),
      });
      seenUrls.add(normalized.url);
    } else if (normalized.isSearch) {
      suggestions.push({
        id: 'primary-search',
        kind: 'search',
        title: trimmed,
        subtitle: t.searchWithEngine(activeEngine.name),
        url: normalized.url,
        favicon: 'search',
      });
    }
  }

  for (const tab of tabs) {
    if (isInternalUrl(tab.url)) continue;
    if (q && !tab.title.toLowerCase().includes(q) && !tab.url.toLowerCase().includes(q)) {
      continue;
    }
    suggestions.push({
      id: `tab-${tab.id}`,
      kind: 'tab',
      title: tab.title,
      subtitle: tab.url,
      url: tab.url,
      favicon: tab.favicon,
      faviconUrl: tab.faviconUrl,
      tabId: tab.id,
    });
    seenUrls.add(tab.url);
  }

  for (const bm of bookmarks) {
    if (seenUrls.has(bm.url)) continue;
    if (q && !bm.title.toLowerCase().includes(q) && !bm.url.toLowerCase().includes(q)) {
      continue;
    }
    suggestions.push({
      id: `bm-${bm.id}`,
      kind: 'bookmark',
      title: bm.title,
      subtitle: bm.url,
      url: bm.url,
      favicon: bm.favicon,
      faviconUrl: bm.faviconUrl,
    });
    seenUrls.add(bm.url);
  }

  for (const entry of globalHistory) {
    if (seenUrls.has(entry.url)) continue;
    if (q && !entry.title.toLowerCase().includes(q) && !entry.url.toLowerCase().includes(q)) {
      continue;
    }
    suggestions.push({
      id: `hist-${entry.url}`,
      kind: 'history',
      title: entry.title,
      subtitle: entry.url,
      url: entry.url,
      favicon: entry.favicon,
      faviconUrl: entry.faviconUrl,
    });
    seenUrls.add(entry.url);
  }

  return suggestions.slice(0, 7);
}

export function isUrlBookmarked(bookmarks: BookmarkItem[], url: string): boolean {
  return bookmarks.some((item) => item.url === url);
}

export function toggleBookmarkEntry(
  bookmarks: BookmarkItem[],
  entry: { url: string; title: string; favicon?: FaviconKey; faviconUrl?: string; folderId?: string },
): BookmarkItem[] {
  if (!entry.url || isInternalUrl(entry.url)) return bookmarks;
  if (isUrlBookmarked(bookmarks, entry.url)) {
    return bookmarks.filter((item) => item.url !== entry.url);
  }
  const newItem: BookmarkItem = {
    id: `bm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    title: entry.title || deriveTitleFromUrl(entry.url),
    url: entry.url,
    favicon: entry.favicon ?? inferFavicon(entry.url),
    faviconUrl: entry.faviconUrl,
    folderId: entry.folderId,
  };
  return [newItem, ...bookmarks];
}

export function addBookmarkToFolder(
  bookmarks: BookmarkItem[],
  entry: { url: string; title: string; favicon?: FaviconKey },
  folderId?: string,
): BookmarkItem[] {
  const cleanUrl = entry.url.trim();
  if (!cleanUrl || isInternalUrl(cleanUrl)) return bookmarks;
  const resolvedUrl = normalizeNavigationInput(cleanUrl).url;
  if (isInternalUrl(resolvedUrl)) return bookmarks;
  const newItem: BookmarkItem = {
    id: `bm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    title: entry.title.trim() || deriveTitleFromUrl(resolvedUrl),
    url: resolvedUrl,
    favicon: entry.favicon ?? inferFavicon(resolvedUrl),
    folderId,
  };
  return [...bookmarks, newItem];
}

export interface NewTabShortcut {
  id: string;
  title: string;
  url: string;
  host: string;
  favicon: FaviconKey;
  faviconUrl?: string;
  kind: 'bookmark' | 'history';
  bookmarkId?: string;
}

export function buildNewTabShortcuts(
  bookmarks: BookmarkItem[],
  history: HistoryEntry[],
  limit: number = 11,
  source: 'both' | 'bookmarks' | 'history' = 'both',
): NewTabShortcut[] {
  const seen = new Set<string>();
  const shortcuts: NewTabShortcut[] = [];

  const extractHost = (url: string): string => {
    try {
      return new URL(url).hostname.replace(/^www\./, '') || url;
    } catch {
      return url;
    }
  };

  if (source === 'both' || source === 'bookmarks') {
    for (const bm of bookmarks) {
      if (shortcuts.length >= limit) break;
      if (isInternalUrl(bm.url) || seen.has(bm.url)) continue;
      seen.add(bm.url);
      shortcuts.push({
        id: `bm-${bm.id}`,
        title: bm.title.trim() || extractHost(bm.url),
        url: bm.url,
        host: extractHost(bm.url),
        favicon: bm.favicon,
        faviconUrl: bm.faviconUrl,
        kind: 'bookmark',
        bookmarkId: bm.id,
      });
    }
  }

  if (source === 'both' || source === 'history') {
    for (const entry of history) {
      if (shortcuts.length >= limit) break;
      if (isInternalUrl(entry.url) || seen.has(entry.url)) continue;
      seen.add(entry.url);
      shortcuts.push({
        id: `hist-${entry.url}`,
        title: entry.title.trim() || extractHost(entry.url),
        url: entry.url,
        host: extractHost(entry.url),
        favicon: entry.favicon,
        faviconUrl: entry.faviconUrl,
        kind: 'history',
      });
    }
  }

  return shortcuts;
}

export function createBookmarkFolder(
  folders: BookmarkFolder[],
  title: string,
  parentId?: string,
): { folders: BookmarkFolder[]; created: BookmarkFolder | null } {
  const clean = title.trim();
  if (!clean) return { folders, created: null };
  const validParent = parentId && folders.some((f) => f.id === parentId) ? parentId : undefined;
  const created: BookmarkFolder = {
    id: `folder-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    title: clean,
    parentId: validParent,
  };
  return { folders: [...folders, created], created };
}

export function renameBookmarkFolder(
  folders: BookmarkFolder[],
  folderId: string,
  nextTitle: string,
): BookmarkFolder[] {
  const clean = nextTitle.trim();
  if (!clean) return folders;
  return folders.map((f) => (f.id === folderId ? { ...f, title: clean } : f));
}

export function collectDescendantFolderIds(
  folders: BookmarkFolder[],
  rootFolderId: string,
): Set<string> {
  const collected = new Set<string>([rootFolderId]);
  const stack = [rootFolderId];
  while (stack.length > 0) {
    const current = stack.pop()!;
    for (const folder of folders) {
      if (folder.parentId === current && !collected.has(folder.id)) {
        collected.add(folder.id);
        stack.push(folder.id);
      }
    }
  }
  return collected;
}

export function deleteBookmarkFolder(
  folders: BookmarkFolder[],
  bookmarks: BookmarkItem[],
  folderId: string,
): { folders: BookmarkFolder[]; bookmarks: BookmarkItem[] } {
  const target = folders.find((f) => f.id === folderId);
  if (!target) return { folders, bookmarks };
  const removedIds = collectDescendantFolderIds(folders, folderId);
  const nextFolders = folders.filter((f) => !removedIds.has(f.id));
  const fallbackParentId =
    target.parentId && !removedIds.has(target.parentId) ? target.parentId : undefined;
  const nextBookmarks = bookmarks.map((bm) =>
    bm.folderId && removedIds.has(bm.folderId) ? { ...bm, folderId: fallbackParentId } : bm,
  );
  return { folders: nextFolders, bookmarks: nextBookmarks };
}

export function moveBookmarkToFolder(
  bookmarks: BookmarkItem[],
  bookmarkId: string,
  targetFolderId?: string,
): BookmarkItem[] {
  return bookmarks.map((bm) =>
    bm.id === bookmarkId ? { ...bm, folderId: targetFolderId } : bm,
  );
}

export function moveFolderToParent(
  folders: BookmarkFolder[],
  folderId: string,
  targetParentId?: string,
): BookmarkFolder[] {
  const folder = folders.find((f) => f.id === folderId);
  if (!folder) return folders;
  if (targetParentId === folderId) return folders;
  if (targetParentId) {
    const descendants = collectDescendantFolderIds(folders, folderId);
    if (descendants.has(targetParentId)) return folders;
    if (!folders.some((f) => f.id === targetParentId)) return folders;
  }
  return folders.map((f) =>
    f.id === folderId ? { ...f, parentId: targetParentId } : f,
  );
}

export function countItemsInFolderSubtree(
  folders: BookmarkFolder[],
  bookmarks: BookmarkItem[],
  folderId: string,
): number {
  const subtree = collectDescendantFolderIds(folders, folderId);
  return bookmarks.filter((bm) => bm.folderId && subtree.has(bm.folderId)).length;
}

export function formatRelativeTime(timestamp: number, now: number = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  return `${diffDays}d ago`;
}

export function sleepTabById(tabs: BrowserTab[], targetId: string): BrowserTab[] {
  return tabs.map((t) =>
    t.id === targetId ? { ...t, sleeping: true, isLoading: false } : t,
  );
}

export function wakeTabById(
  tabs: BrowserTab[],
  targetId: string,
  now: number = Date.now(),
): BrowserTab[] {
  return tabs.map((t) =>
    t.id === targetId ? { ...t, sleeping: false, lastActiveAt: now } : t,
  );
}

export function sleepInactiveTabs(
  tabs: BrowserTab[],
  protectedTabIds: Iterable<string>,
): { tabs: BrowserTab[]; sleptCount: number } {
  const protectedSet = new Set(protectedTabIds);
  let sleptCount = 0;
  const next = tabs.map((t) => {
    if (protectedSet.has(t.id) || t.pinned || t.audible || t.sleeping) {
      return t;
    }
    sleptCount++;
    return { ...t, sleeping: true, isLoading: false };
  });
  return { tabs: next, sleptCount };
}

export function clampSplitRatio(ratio: number): number {
  if (!Number.isFinite(ratio)) return 0.5;
  return Math.min(0.75, Math.max(0.25, Math.round(ratio * 1000) / 1000));
}

export function resolveSplitStateOnClose(
  split: SplitViewState,
  remainingTabs: BrowserTab[],
  closedTabId: string,
): SplitViewState {
  if (!split.enabled) return split;
  const isLeftClosed = split.leftTabId === closedTabId;
  const isRightClosed = split.rightTabId === closedTabId;
  if (!isLeftClosed && !isRightClosed) return split;
  if (remainingTabs.length < 2) {
    return { ...split, enabled: false, activePane: 'left' };
  }
  const survivingId = isLeftClosed ? split.rightTabId : split.leftTabId;
  const replacement = remainingTabs.find((t) => t.id !== survivingId);
  if (!replacement) {
    return { ...split, enabled: false, activePane: 'left' };
  }
  return {
    ...split,
    leftTabId: isLeftClosed ? replacement.id : split.leftTabId,
    rightTabId: isRightClosed ? replacement.id : split.rightTabId,
  };
}

export function buildCommandPaletteItems(
  query: string,
  context: {
    tabs: BrowserTab[];
    activeTab: BrowserTab;
    bookmarks: BookmarkItem[];
    history: HistoryEntry[];
    tabLayout: 'horizontal' | 'vertical';
    splitEnabled: boolean;
    locale?: LocaleCode;
  },
): CommandPaletteItem[] {
  const q = query.trim().toLowerCase();
  const t = getShellStrings(context.locale ?? 'en');
  const commands: CommandPaletteItem[] = [
    {
      id: 'cmd-new-tab',
      group: 'Commands',
      title: t.newTab,
      subtitle: t.cmdOpenNewTabSub,
      shortcut: 'Ctrl+T',
      actionKind: 'newTab',
    },
    {
      id: 'cmd-settings',
      group: 'Commands',
      title: t.settings,
      subtitle: t.cmdOpenSettingsSub,
      shortcut: 'Ctrl+,',
      actionKind: 'openSettings',
    },
    {
      id: 'cmd-find',
      group: 'Commands',
      title: t.findInPage,
      subtitle: t.cmdFindSub,
      shortcut: 'Ctrl+F',
      actionKind: 'openFind',
    },
    {
      id: 'cmd-split',
      group: 'Commands',
      title: context.splitEnabled ? t.exitSplitView : t.cmdOpenSplit,
      subtitle: context.splitEnabled ? t.cmdExitSplitSub : t.cmdOpenSplitSub,
      actionKind: 'toggleSplit',
    },
    {
      id: 'cmd-layout',
      group: 'Commands',
      title: context.tabLayout === 'vertical' ? t.cmdSwitchHorizontal : t.cmdSwitchVertical,
      subtitle: t.cmdLayoutSub,
      actionKind: 'toggleLayout',
    },
    {
      id: 'cmd-folders',
      group: 'Commands',
      title: t.cmdOpenFolders,
      subtitle: t.cmdOpenFoldersSub,
      actionKind: 'openFolders',
    },
    {
      id: 'cmd-sleep-active',
      group: 'Commands',
      title: context.activeTab.sleeping ? t.cmdWakeActive : t.cmdSleepActive,
      subtitle: context.activeTab.sleeping ? t.cmdWakeActiveSub : t.cmdSleepActiveSub,
      actionKind: 'toggleSleep',
      tabId: context.activeTab.id,
    },
    {
      id: 'cmd-sleep-others',
      group: 'Commands',
      title: t.sleepInactiveTabs,
      subtitle: t.cmdSleepOthersSub,
      actionKind: 'sleepOthers',
    },
    {
      id: 'cmd-reload',
      group: 'Commands',
      title: t.cmdReloadActive,
      shortcut: 'Ctrl+R',
      actionKind: 'reload',
    },
    {
      id: 'cmd-bookmark',
      group: 'Commands',
      title: t.cmdBookmarkActive,
      shortcut: 'Ctrl+D',
      actionKind: 'toggleBookmark',
    },
    {
      id: 'cmd-pin',
      group: 'Commands',
      title: context.activeTab.pinned ? t.cmdUnpinActive : t.cmdPinActive,
      actionKind: 'togglePin',
      tabId: context.activeTab.id,
    },
    {
      id: 'cmd-mute',
      group: 'Commands',
      title: context.activeTab.muted ? t.cmdUnmuteActive : t.cmdMuteActive,
      actionKind: 'toggleMute',
      tabId: context.activeTab.id,
    },
    {
      id: 'cmd-zoom-in',
      group: 'Commands',
      title: t.zoomIn,
      subtitle: t.cmdCurrentZoom(context.activeTab.zoom),
      actionKind: 'zoomIn',
    },
    {
      id: 'cmd-zoom-out',
      group: 'Commands',
      title: t.zoomOut,
      subtitle: t.cmdCurrentZoom(context.activeTab.zoom),
      actionKind: 'zoomOut',
    },
    {
      id: 'cmd-zoom-reset',
      group: 'Commands',
      title: t.cmdResetZoom100,
      actionKind: 'zoomReset',
    },
  ];

  const tabItems: CommandPaletteItem[] = context.tabs.map((tab) => ({
    id: `tab-${tab.id}`,
    group: 'Open tabs',
    title: localizeTabTitle(tab, context.locale ?? 'en'),
    subtitle: tab.sleeping ? `${t.sleepingLabel} · ${tab.url}` : tab.url,
    favicon: tab.favicon,
    faviconUrl: tab.faviconUrl,
    actionKind: 'selectTab',
    tabId: tab.id,
  }));

  const bookmarkItems: CommandPaletteItem[] = context.bookmarks.map((bm) => ({
    id: `bm-${bm.id}`,
    group: 'Bookmarks',
    title: bm.title,
    subtitle: bm.url,
    favicon: bm.favicon,
    faviconUrl: bm.faviconUrl,
    actionKind: 'navigate',
    url: bm.url,
  }));

  const historyItems: CommandPaletteItem[] = context.history.map((entry, idx) => ({
    id: `hist-${idx}-${entry.url}`,
    group: 'History',
    title: entry.title,
    subtitle: entry.url,
    favicon: entry.favicon,
    faviconUrl: entry.faviconUrl,
    actionKind: 'navigate',
    url: entry.url,
  }));

  const matchItem = (item: CommandPaletteItem) =>
    !q ||
    item.title.toLowerCase().includes(q) ||
    (item.subtitle?.toLowerCase().includes(q) ?? false) ||
    item.group.toLowerCase().includes(q);

  if (!q) {
    return [
      ...commands.slice(0, 7),
      ...tabItems,
      ...bookmarkItems.slice(0, 4),
    ];
  }

  return [
    ...commands.filter(matchItem),
    ...tabItems.filter(matchItem),
    ...bookmarkItems.filter(matchItem),
    ...historyItems.filter(matchItem),
  ].slice(0, 18);
}

export const VERTICAL_TAB_RAIL_COLLAPSED_WIDTH = 56;
export const VERTICAL_TAB_RAIL_COMPACT_THRESHOLD = 112;
export const VERTICAL_TAB_RAIL_MIN_EXPANDED_WIDTH = 148;
export const VERTICAL_TAB_RAIL_DEFAULT_WIDTH = 258;
export const VERTICAL_TAB_RAIL_MAX_WIDTH = 440;

export function resolveVerticalTabWidth(rawWidth: number): number {
  if (!Number.isFinite(rawWidth)) {
    return VERTICAL_TAB_RAIL_DEFAULT_WIDTH;
  }
  if (rawWidth < VERTICAL_TAB_RAIL_COMPACT_THRESHOLD) {
    return VERTICAL_TAB_RAIL_COLLAPSED_WIDTH;
  }
  return Math.round(
    Math.min(
      VERTICAL_TAB_RAIL_MAX_WIDTH,
      Math.max(VERTICAL_TAB_RAIL_MIN_EXPANDED_WIDTH, rawWidth),
    ),
  );
}

export function isVerticalTabRailCollapsed(width: number): boolean {
  return Number.isFinite(width) && width < VERTICAL_TAB_RAIL_COMPACT_THRESHOLD;
}

export const BOOKMARK_PANEL_MIN_WIDTH = 220;
export const BOOKMARK_PANEL_DEFAULT_WIDTH = 320;
export const BOOKMARK_PANEL_MAX_WIDTH = 560;

export function resolveBookmarkPanelWidth(rawWidth: number): number {
  if (!Number.isFinite(rawWidth)) {
    return BOOKMARK_PANEL_DEFAULT_WIDTH;
  }
  return Math.round(
    Math.min(BOOKMARK_PANEL_MAX_WIDTH, Math.max(BOOKMARK_PANEL_MIN_WIDTH, rawWidth)),
  );
}


