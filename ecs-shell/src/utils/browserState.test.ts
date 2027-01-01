import test from 'node:test';
import assert from 'node:assert/strict';
import type { BookmarkFolder, BookmarkItem, DownloadItem, HistoryEntry } from '../types/browser';
import {
  NEW_TAB_URL,
  addBookmarkToFolder,
  buildCommandPaletteItems,
  buildNewTabShortcuts,
  buildOmniboxSuggestions,
  clampSplitRatio,
  closeTabById,
  countItemsInFolderSubtree,
  createBookmarkFolder,
  createTab,
  deleteBookmarkFolder,
  formatRelativeTime,
  isUrlBookmarked,
  moveBookmarkToFolder,
  moveFolderToParent,
  normalizeNavigationInput,
  parseBookmarkDragPayload,
  parseTabDragPayload,
  parseUrlParts,
  recordHistoryEntry,
  renameBookmarkFolder,
  reorderTabs,
  resolveSplitStateOnClose,
  resolveTabDropMode,
  sleepInactiveTabs,
  sleepTabById,
  stepZoom,
  toggleBookmarkEntry,
  togglePinTab,
  upsertBookmarkInFolder,
  upsertDownloadItem,
  BOOKMARK_PANEL_DEFAULT_WIDTH,
  BOOKMARK_PANEL_MAX_WIDTH,
  BOOKMARK_PANEL_MIN_WIDTH,
  VERTICAL_TAB_RAIL_COLLAPSED_WIDTH,
  VERTICAL_TAB_RAIL_DEFAULT_WIDTH,
  VERTICAL_TAB_RAIL_MAX_WIDTH,
  VERTICAL_TAB_RAIL_MIN_EXPANDED_WIDTH,
  isVerticalTabRailCollapsed,
  resolveBookmarkPanelWidth,
  resolveVerticalTabWidth,
  wakeTabById,
} from './browserState';

test('normalizeNavigationInput handles urls, domains, localhost, and search queries', () => {
  assert.deepEqual(normalizeNavigationInput(''), { url: NEW_TAB_URL, isSearch: false });
  assert.deepEqual(normalizeNavigationInput('https://electronjs.org/docs'), {
    url: 'https://electronjs.org/docs',
    isSearch: false,
  });
  assert.deepEqual(normalizeNavigationInput('localhost:5173/app'), {
    url: 'http://localhost:5173/app',
    isSearch: false,
  });
  assert.deepEqual(normalizeNavigationInput('github.com/electron/electron'), {
    url: 'https://github.com/electron/electron',
    isSearch: false,
  });
  const search = normalizeNavigationInput('electron webview');
  assert.equal(search.isSearch, true);
  assert.match(search.url, /google\.com\/search\?q=electron%20webview/);
});

test('parseUrlParts extracts protocol, host, rest, and security tier', () => {
  assert.deepEqual(parseUrlParts('https://www.electronjs.org/docs/latest'), {
    protocol: 'https://',
    host: 'www.electronjs.org',
    rest: '/docs/latest',
    security: 'secure',
  });
  assert.deepEqual(parseUrlParts('http://localhost:3000/'), {
    protocol: 'http://',
    host: 'localhost:3000',
    rest: '',
    security: 'insecure',
  });
  assert.deepEqual(parseUrlParts('ecs://newtab'), {
    protocol: 'ecs://',
    host: 'newtab',
    rest: '',
    security: 'internal',
  });
  assert.deepEqual(parseUrlParts('about:blank'), {
    protocol: '',
    host: 'about:blank',
    rest: '',
    security: 'internal',
  });
});

test('closeTabById selects smart neighbor when closing active tab', () => {
  const tabs = [
    createTab('a', 'about:blank'),
    createTab('b', 'https://b.dev'),
    createTab('c', 'https://c.dev'),
  ];
  const res = closeTabById(tabs, 'b', 'b');
  assert.equal(res.closedTab?.id, 'b');
  assert.equal(res.tabs.length, 2);
  assert.equal(res.activeTabId, 'c');

  const closeLast = closeTabById(res.tabs, 'c', 'c');
  assert.equal(closeLast.activeTabId, 'a');
});

test('togglePinTab groups pinned tabs on the left and reorderTabs respects pin boundary', () => {
  const tabs = [
    createTab('a', 'https://a.dev'),
    createTab('b', 'https://b.dev'),
    createTab('c', 'https://c.dev'),
  ];
  const pinned = togglePinTab(tabs, 'c');
  assert.equal(pinned[0].id, 'c');
  assert.equal(pinned[0].pinned, true);

  const unchanged = reorderTabs(pinned, 'a', 'c');
  assert.equal(unchanged[0].id, 'c');

  const swapped = reorderTabs(pinned, 'b', 'a');
  assert.deepEqual(swapped.map((t) => t.id), ['c', 'b', 'a']);
});

test('stepZoom steps and clamps across standard browser zoom levels', () => {
  assert.equal(stepZoom(100, 'in'), 110);
  assert.equal(stepZoom(100, 'out'), 90);
  assert.equal(stepZoom(150, 'reset'), 100);
  assert.equal(stepZoom(200, 'in'), 200);
  assert.equal(stepZoom(50, 'out'), 50);
});

test('recordHistoryEntry ignores internal URLs, dedupes by URL, and sorts newest first', () => {
  let history: HistoryEntry[] = [];
  history = recordHistoryEntry(history, { url: 'ecs://newtab', title: 'New Tab', timestamp: 1 });
  history = recordHistoryEntry(history, { url: 'about:blank', title: 'New Tab', timestamp: 2 });
  assert.equal(history.length, 0);

  history = recordHistoryEntry(history, {
    url: 'https://electronjs.org',
    title: 'Electron',
    timestamp: 100,
  });
  history = recordHistoryEntry(history, {
    url: 'https://nodejs.org',
    title: 'Node.js',
    timestamp: 200,
  });
  history = recordHistoryEntry(history, {
    url: 'https://electronjs.org',
    title: 'Electron Docs',
    timestamp: 300,
  });

  assert.equal(history.length, 2);
  assert.equal(history[0].url, 'https://electronjs.org');
  assert.equal(history[0].title, 'Electron Docs');
});

test('upsertDownloadItem inserts new real downloads and updates progress in place', () => {
  const initial: DownloadItem = {
    id: 'dl-1',
    filename: 'archive.zip',
    origin: 'example.com',
    sizeLabel: '1 MB / 10 MB',
    receivedBytes: 1_000_000,
    totalBytes: 10_000_000,
    progress: 10,
    status: 'downloading',
    timestamp: 'In progress',
    savePath: '/tmp/archive.zip',
    canResume: true,
  };
  let list = upsertDownloadItem([], initial);
  assert.equal(list.length, 1);

  list = upsertDownloadItem(list, {
    ...initial,
    receivedBytes: 10_000_000,
    progress: 100,
    status: 'completed',
    sizeLabel: '10 MB / 10 MB',
    timestamp: '12:00',
  });
  assert.equal(list.length, 1);
  assert.equal(list[0].status, 'completed');
  assert.equal(list[0].progress, 100);
});

test('buildOmniboxSuggestions ranks direct navigation, open tabs, bookmarks, and history', () => {
  const tabs = [createTab('t1', 'https://electronjs.org/docs', { title: 'Electron Docs' })];
  const bookmarks: BookmarkItem[] = [
    { id: 'b1', title: 'Electron Releases', url: 'https://github.com/electron/electron', favicon: 'github' },
  ];
  const history: HistoryEntry[] = [
    { url: 'https://en.wikipedia.org/wiki/Electron', title: 'Electron — Wikipedia', favicon: 'wiki', timestamp: 10 },
  ];

  const res = buildOmniboxSuggestions('electron', tabs, bookmarks, history);
  assert.ok(res.length > 0);
  assert.equal(res[0].kind, 'search');
  assert.ok(res.some((s) => s.kind === 'tab'));
  assert.ok(res.some((s) => s.kind === 'bookmark'));
  assert.ok(res.some((s) => s.kind === 'history'));

  const direct = buildOmniboxSuggestions('vite.dev', tabs, bookmarks, history);
  assert.equal(direct[0].kind, 'navigate');
  assert.equal(direct[0].url, 'https://vite.dev');
});

test('toggleBookmarkEntry and isUrlBookmarked add and remove urls cleanly', () => {
  const targetUrl = 'https://vite.dev/guide/';
  assert.equal(isUrlBookmarked([], targetUrl), false);

  const added = toggleBookmarkEntry([], { url: targetUrl, title: 'Vite Guide' });
  assert.equal(isUrlBookmarked(added, targetUrl), true);

  const removed = toggleBookmarkEntry(added, { url: targetUrl, title: 'Vite Guide' });
  assert.equal(isUrlBookmarked(removed, targetUrl), false);
});

test('formatRelativeTime formats seconds, minutes, hours, and days', () => {
  const now = 1_700_000_000_000;
  assert.equal(formatRelativeTime(now - 20_000, now), 'Just now');
  assert.equal(formatRelativeTime(now - 300_000, now), '5m ago');
  assert.equal(formatRelativeTime(now - 7_200_000, now), '2h ago');
  assert.equal(formatRelativeTime(now - 90_000_000, now), 'Yesterday');
  assert.equal(formatRelativeTime(now - 260_000_000, now), '3d ago');
});

test('nested bookmark folders support create, rename, move, cycle protection, and safe delete', () => {
  const rootFolders: BookmarkFolder[] = [
    { id: 'folder-docs', title: 'Docs' },
    { id: 'folder-sub', title: 'API', parentId: 'folder-docs' },
  ];
  const initialBm: BookmarkItem[] = [
    { id: 'bm-1', title: 'Main', url: 'https://electronjs.org', favicon: 'electron', folderId: 'folder-sub' },
  ];

  assert.equal(countItemsInFolderSubtree(rootFolders, initialBm, 'folder-docs'), 1);

  const created = createBookmarkFolder(rootFolders, '  Windows  ', 'folder-sub');
  assert.ok(created.created);
  const renamed = renameBookmarkFolder(created.folders, created.created.id, 'Views');
  assert.equal(renamed.find((f) => f.id === created.created!.id)?.title, 'Views');

  const blocked = moveFolderToParent(renamed, 'folder-docs', created.created.id);
  assert.equal(blocked.find((f) => f.id === 'folder-docs')?.parentId, undefined);

  const withBm = addBookmarkToFolder(initialBm, { title: 'Guide', url: 'vite.dev' }, created.created.id);
  const movedRoot = moveBookmarkToFolder(withBm, withBm[withBm.length - 1].id, undefined);
  assert.equal(movedRoot[movedRoot.length - 1].folderId, undefined);

  const afterDelete = deleteBookmarkFolder(renamed, withBm, 'folder-sub');
  assert.equal(afterDelete.folders.some((f) => f.id === 'folder-sub'), false);
  assert.equal(afterDelete.bookmarks.find((b) => b.id === 'bm-1')?.folderId, 'folder-docs');
});

test('tab sleep helpers toggle single tab and protect active, split, pinned, and audible tabs', () => {
  const tabs = [
    createTab('t1', 'https://a.dev', { pinned: true }),
    createTab('t2', 'https://b.dev'),
    createTab('t3', 'https://c.dev'),
    createTab('t4', 'https://d.dev', { audible: true }),
  ];

  const slept = sleepTabById(tabs, 't2');
  assert.equal(slept.find((t) => t.id === 't2')?.sleeping, true);

  const woken = wakeTabById(slept, 't2', 12345);
  assert.equal(woken.find((t) => t.id === 't2')?.sleeping, false);
  assert.equal(woken.find((t) => t.id === 't2')?.lastActiveAt, 12345);

  const batch = sleepInactiveTabs(tabs, ['t2']);
  assert.equal(batch.sleptCount, 1);
  assert.equal(batch.tabs.find((t) => t.id === 't3')?.sleeping, true);
  assert.equal(batch.tabs.find((t) => t.id === 't1')?.sleeping, undefined);
  assert.equal(batch.tabs.find((t) => t.id === 't4')?.sleeping, undefined);
});

test('split view ratio clamping and close resolution stay valid', () => {
  assert.equal(clampSplitRatio(0.1), 0.25);
  assert.equal(clampSplitRatio(0.95), 0.75);
  assert.equal(clampSplitRatio(Number.NaN), 0.5);

  const tabs = [
    createTab('a', 'https://a.dev'),
    createTab('b', 'https://b.dev'),
    createTab('c', 'https://c.dev'),
  ];
  const split = {
    enabled: true,
    leftTabId: 'a',
    rightTabId: 'b',
    ratio: 0.5,
    activePane: 'right' as const,
  };
  const afterCloseB = resolveSplitStateOnClose(
    split,
    tabs.filter((t) => t.id !== 'b'),
    'b',
  );
  assert.equal(afterCloseB.enabled, true);
  assert.equal(afterCloseB.rightTabId, 'c');

  const afterCloseC = resolveSplitStateOnClose(afterCloseB, [tabs[0]], 'c');
  assert.equal(afterCloseC.enabled, false);
});

test('buildCommandPaletteItems returns real commands and filters across tabs, bookmarks, and history', () => {
  const tabs = [createTab('t1', 'https://example.com', { title: 'Example', sleeping: true })];
  const bookmarks: BookmarkItem[] = [
    { id: 'b1', title: 'Docs', url: 'https://electronjs.org', favicon: 'electron' },
  ];
  const history: HistoryEntry[] = [
    { url: 'https://en.wikipedia.org', title: 'Wikipedia', favicon: 'wiki', timestamp: 1 },
  ];
  const ctx = {
    tabs,
    activeTab: tabs[0],
    bookmarks,
    history,
    tabLayout: 'horizontal' as const,
    splitEnabled: false,
  };
  assert.ok(buildCommandPaletteItems('', ctx).some((i) => i.group === 'Commands'));
  assert.ok(buildCommandPaletteItems('sleep', ctx).some((i) => i.actionKind === 'sleepOthers'));
  assert.ok(buildCommandPaletteItems('wikipedia', ctx).some((i) => i.group === 'History'));
});

test('resolveTabDropMode distinguishes edge reorder vs center split pairing and bookmark drops', () => {
  assert.equal(resolveTabDropMode(10, 100), 'before');
  assert.equal(resolveTabDropMode(50, 100), 'split');
  assert.equal(resolveTabDropMode(90, 100), 'after');
  assert.equal(resolveTabDropMode(5, 100, true), 'split');
  assert.equal(resolveTabDropMode(95, 100, true), 'split');
});

test('parseBookmarkDragPayload validates safe http/https URLs and rejects invalid payloads', () => {
  assert.equal(parseBookmarkDragPayload(''), null);
  assert.equal(parseBookmarkDragPayload('not-json'), null);
  assert.equal(parseBookmarkDragPayload(JSON.stringify({ url: 'javascript:alert(1)' })), null);

  const valid = parseBookmarkDragPayload(
    JSON.stringify({
      url: 'https://electronjs.org/docs',
      title: 'Electron Docs',
      favicon: 'electron',
      faviconUrl: 'https://electronjs.org/favicon.ico',
    }),
  );
  assert.deepEqual(valid, {
    url: 'https://electronjs.org/docs',
    title: 'Electron Docs',
    favicon: 'electron',
    faviconUrl: 'https://electronjs.org/favicon.ico',
  });
});

test('buildNewTabShortcuts prioritizes bookmarks, dedupes history, skips internal URLs, and respects limit', () => {
  const bookmarks: BookmarkItem[] = [
    { id: 'b1', title: 'ECS Docs', url: 'https://www.electronjs.org/docs', favicon: 'electron' },
    { id: 'b-int', title: 'New Tab', url: 'ecs://newtab', favicon: 'ecs' },
  ];
  const history: HistoryEntry[] = [
    { url: 'https://www.electronjs.org/docs', title: 'Electron Duplicate', favicon: 'electron', timestamp: 100 },
    { url: 'about:blank', title: 'Blank', favicon: 'ecs', timestamp: 90 },
    { url: 'https://github.com/electron/electron', title: 'GitHub', favicon: 'github', timestamp: 80 },
    { url: 'https://nodejs.org/en', title: 'Node.js', favicon: 'nodejs', timestamp: 70 },
  ];

  const shortcuts = buildNewTabShortcuts(bookmarks, history, 2);
  assert.equal(shortcuts.length, 2);
  assert.equal(shortcuts[0].kind, 'bookmark');
  assert.equal(shortcuts[0].bookmarkId, 'b1');
  assert.equal(shortcuts[0].host, 'electronjs.org');
  assert.equal(shortcuts[1].kind, 'history');
  assert.equal(shortcuts[1].url, 'https://github.com/electron/electron');
  assert.equal(shortcuts[1].host, 'github.com');
});

test('upsertBookmarkInFolder moves existing bookmarks by id or url and creates new ones safely', () => {
  const initial: BookmarkItem[] = [
    { id: 'bm-1', title: 'GitHub', url: 'https://github.com', favicon: 'github' },
  ];

  // Move existing by bookmarkId
  const movedById = upsertBookmarkInFolder(
    initial,
    { bookmarkId: 'bm-1', url: 'https://github.com', title: 'GitHub' },
    'folder-dev',
  );
  assert.equal(movedById.length, 1);
  assert.equal(movedById[0].folderId, 'folder-dev');

  // Move existing by URL without duplicating
  const movedByUrl = upsertBookmarkInFolder(
    movedById,
    { url: 'https://github.com', title: 'GitHub Mirror' },
    undefined,
  );
  assert.equal(movedByUrl.length, 1);
  assert.equal(movedByUrl[0].folderId, undefined);

  // Create new from dropped external/history/tab URL
  const added = upsertBookmarkInFolder(
    movedByUrl,
    { url: 'https://electronjs.org/docs', title: 'Electron Docs' },
    'folder-docs',
  );
  assert.equal(added.length, 2);
  assert.equal(added[1].url, 'https://electronjs.org/docs');
  assert.equal(added[1].folderId, 'folder-docs');

  // Reject unsafe/internal URLs
  const rejected = upsertBookmarkInFolder(
    added,
    { url: 'ecs://newtab', title: 'New Tab' },
    'folder-docs',
  );
  assert.equal(rejected.length, 2);

  assert.equal(parseTabDragPayload(JSON.stringify({ tabId: 't1', url: 'ecs://newtab' })), null);
  assert.deepEqual(
    parseTabDragPayload(
      JSON.stringify({ tabId: 't1', url: 'https://vite.dev', title: 'Vite' }),
    ),
    { tabId: 't1', url: 'https://vite.dev', title: 'Vite', favicon: undefined, faviconUrl: undefined },
  );
});

test('vertical tab rail width clamps expanded range and snaps cleanly to icon-only mode', () => {
  assert.equal(resolveVerticalTabWidth(Number.NaN), VERTICAL_TAB_RAIL_DEFAULT_WIDTH);
  assert.equal(resolveVerticalTabWidth(40), VERTICAL_TAB_RAIL_COLLAPSED_WIDTH);
  assert.equal(resolveVerticalTabWidth(111), VERTICAL_TAB_RAIL_COLLAPSED_WIDTH);
  assert.equal(resolveVerticalTabWidth(112), VERTICAL_TAB_RAIL_MIN_EXPANDED_WIDTH);
  assert.equal(resolveVerticalTabWidth(130), VERTICAL_TAB_RAIL_MIN_EXPANDED_WIDTH);
  assert.equal(resolveVerticalTabWidth(240.6), 241);
  assert.equal(resolveVerticalTabWidth(900), VERTICAL_TAB_RAIL_MAX_WIDTH);

  assert.equal(isVerticalTabRailCollapsed(VERTICAL_TAB_RAIL_COLLAPSED_WIDTH), true);
  assert.equal(isVerticalTabRailCollapsed(VERTICAL_TAB_RAIL_MIN_EXPANDED_WIDTH), false);
});

test('bookmark folders panel width clamps safely within bounds', () => {
  assert.equal(resolveBookmarkPanelWidth(Number.NaN), BOOKMARK_PANEL_DEFAULT_WIDTH);
  assert.equal(resolveBookmarkPanelWidth(100), BOOKMARK_PANEL_MIN_WIDTH);
  assert.equal(resolveBookmarkPanelWidth(333.4), 333);
  assert.equal(resolveBookmarkPanelWidth(900), BOOKMARK_PANEL_MAX_WIDTH);
});

