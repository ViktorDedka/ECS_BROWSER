export type TabLayout = 'horizontal' | 'vertical';

export type FaviconKey =
  | 'ecs'
  | 'electron'
  | 'github'
  | 'mdn'
  | 'nodejs'
  | 'figma'
  | 'wiki'
  | 'globe'
  | 'search';

export type BuiltInSearchEngineId =
  | 'duckduckgo'
  | 'google'
  | 'brave'
  | 'yandex'
  | 'kagi'
  | 'github';

export type SearchEngineId = BuiltInSearchEngineId | (string & {});

export interface SearchEngineOption {
  id: SearchEngineId;
  name: string;
  domain: string;
  searchUrlTemplate: string;
  isCustom?: boolean;
}

export type ThemePresetId = 'crimson' | 'phosphor' | 'amber' | 'ice' | 'minimal';
export type LocaleCode = 'ru' | 'en';
export type UiDensity = 'normal' | 'compact';
export type AutoSleepMinutes = 0 | 15 | 30 | 60;
export type NewTabTarget = 'ecs' | 'blank' | 'custom';
export type NewTabBackgroundMode = 'gradient' | 'solid' | 'image';
export type NewTabShortcutsSource = 'both' | 'bookmarks' | 'history';
export type NewTabShortcutsLimit = 4 | 8 | 11 | 16;

export interface ToolbarItemsConfig {
  splitView: boolean;
  commandPalette: boolean;
  downloads: boolean;
  bookmarks: boolean;
  history: boolean;
}

export interface MenuItemsConfig {
  newTab: boolean;
  reload: boolean;
  commandPalette: boolean;
  findInPage: boolean;
  splitView: boolean;
  sleepInactive: boolean;
  tabLayout: boolean;
  zoom: boolean;
  bookmarks: boolean;
  history: boolean;
  downloads: boolean;
}

export type KeybindingGroup = 'wheel' | 'tabs' | 'navigation' | 'tools';
export type KeybindingKind = 'keyboard' | 'wheel';

export type KeybindingActionId =
  | 'scrollBookmarksWheel'
  | 'zoomPageWheel'
  | 'cycleTabsWheel'
  | 'newTab'
  | 'closeTab'
  | 'duplicateTab'
  | 'nextTab'
  | 'prevTab'
  | 'togglePin'
  | 'toggleMute'
  | 'sleepActiveTab'
  | 'goBack'
  | 'goForward'
  | 'reload'
  | 'focusAddress'
  | 'zoomIn'
  | 'zoomOut'
  | 'zoomReset'
  | 'commandPalette'
  | 'findInPage'
  | 'toggleBookmark'
  | 'openBookmarks'
  | 'openBookmarkFolders'
  | 'openHistory'
  | 'openDownloads'
  | 'openSettings'
  | 'toggleSplitView'
  | 'toggleTabLayout';

export interface KeybindingEntry {
  id: KeybindingActionId;
  combo: string;
  enabled: boolean;
}

export interface BrowserSettings {
  reduceMotion: boolean;
  crtEffects: boolean;
  autoSleepMinutes: AutoSleepMinutes;
  theme: ThemePresetId;
  customAccent: string | null;
  density: UiDensity;
  defaultZoom: number;
  locale: LocaleCode;
  clockFormat: '24h' | '12h';
  newTabTarget: NewTabTarget;
  newTabCustomUrl: string;
  newTabShowClock: boolean;
  newTabShowLogo: boolean;
  newTabShowShortcuts: boolean;
  newTabShowFooter: boolean;
  newTabShortcutsLimit: NewTabShortcutsLimit;
  newTabShortcutsSource: NewTabShortcutsSource;
  newTabBackground: NewTabBackgroundMode;
  newTabBackgroundImage: string;
  toolbarItems: ToolbarItemsConfig;
  menuItems: MenuItemsConfig;
  openBookmarksInNewTab: boolean;
  confirmCloseMultipleTabs: boolean;
  autoCheckUpdates: boolean;
  customSearchEngines: SearchEngineOption[];
  keybindings: KeybindingEntry[];
  keybindingsVersion?: number;
}

export type UpdateStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'downloading'
  | 'downloaded'
  | 'up-to-date'
  | 'error'
  | 'unavailable';

export interface UpdateState {
  supported: boolean;
  status: UpdateStatus;
  currentVersion: string;
  availableVersion: string | null;
  releaseDate: string | null;
  releaseNotes: string | null;
  progress: number; // 0..100
  transferredBytes: number;
  totalBytes: number;
  bytesPerSecond: number;
  lastCheckedAt: number | null;
  autoCheck: boolean;
  error: string | null;
}

export interface HistoryEntry {
  url: string;
  title: string;
  favicon: FaviconKey;
  faviconUrl?: string;
  timestamp: number;
}

export interface TabLoadError {
  code: number;
  description: string;
  validatedURL: string;
}

export interface BrowserTab {
  id: string;
  url: string;
  title: string;
  favicon: FaviconKey;
  faviconUrl?: string;
  pinned: boolean;
  muted: boolean;
  audible: boolean;
  isLoading: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  error?: TabLoadError | null;
  sleeping?: boolean;
  lastActiveAt?: number;
  zoom: number;
  loadSeq?: number; // Monotonically increments when renderer explicitly requests loadURL
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  favicon: FaviconKey;
  faviconUrl?: string;
  folderId?: string;
}

export interface BookmarkFolder {
  id: string;
  title: string;
  parentId?: string;
}

export interface DownloadItem {
  id: string;
  filename: string;
  origin: string;
  sizeLabel: string;
  receivedBytes: number;
  totalBytes: number;
  progress: number; // 0..100
  status: 'completed' | 'downloading' | 'paused' | 'canceled' | 'interrupted';
  timestamp: string;
  savePath: string;
  canResume: boolean;
}

export interface SitePermissionState {
  camera: 'allow' | 'block' | 'ask';
  microphone: 'allow' | 'block' | 'ask';
  notifications: 'allow' | 'block' | 'ask';
}

export type ActivePopover =
  | null
  | 'tabSearch'
  | 'siteInfo'
  | 'searchEngine'
  | 'zoom'
  | 'bookmark'
  | 'bookmarkTree'
  | 'downloads'
  | 'history'
  | 'mainMenu'
  | 'about';

export interface OmniboxSuggestion {
  id: string;
  kind: 'navigate' | 'search' | 'tab' | 'bookmark' | 'history';
  title: string;
  subtitle: string;
  url: string;
  favicon: FaviconKey;
  faviconUrl?: string;
  tabId?: string;
}

export interface ParsedUrlParts {
  protocol: string;
  host: string;
  rest: string;
  security: 'secure' | 'internal' | 'insecure';
}

export interface SplitViewState {
  enabled: boolean;
  leftTabId: string;
  rightTabId: string;
  ratio: number; // 0.25 .. 0.75
  activePane: 'left' | 'right';
}

export type CommandPaletteGroup = 'Commands' | 'Open tabs' | 'Bookmarks' | 'History';

export interface CommandPaletteItem {
  id: string;
  group: CommandPaletteGroup;
  title: string;
  subtitle?: string;
  shortcut?: string;
  favicon?: FaviconKey;
  faviconUrl?: string;
  actionKind:
    | 'newTab'
    | 'openSettings'
    | 'toggleLayout'
    | 'toggleSplit'
    | 'openFind'
    | 'openFolders'
    | 'reload'
    | 'toggleBookmark'
    | 'togglePin'
    | 'toggleMute'
    | 'toggleSleep'
    | 'sleepOthers'
    | 'zoomIn'
    | 'zoomOut'
    | 'zoomReset'
    | 'selectTab'
    | 'navigate';
  tabId?: string;
  url?: string;
}
