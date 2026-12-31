import type {
  AutoSleepMinutes,
  BookmarkFolder,
  BookmarkItem,
  BrowserSettings,
  NewTabBackgroundMode,
  NewTabShortcutsLimit,
  NewTabShortcutsSource,
  NewTabTarget,
  SearchEngineId,
  SearchEngineOption,
  TabLayout,
  ThemePresetId,
} from '../types/browser';
import {
  DEFAULT_KEYBINDINGS,
  KEYBINDINGS_SCHEMA_VERSION,
  sanitizeKeybindings,
} from './keybindings';

export const SETTINGS_STORAGE_KEY = 'ecs-shell-settings';
export const EXPORT_SCHEMA_VERSION = 1;

export interface ThemePresetMeta {
  id: ThemePresetId;
  nameRu: string;
  nameEn: string;
  accentHex: string;
  bgHex: string;
  surfaceHex: string;
  textHex: string;
}

export const THEME_PRESETS: readonly ThemePresetMeta[] = [
  {
    id: 'crimson',
    nameRu: 'ECS Багровый',
    nameEn: 'ECS Crimson',
    accentHex: '#B00203',
    bgHex: '#070606',
    surfaceHex: '#0D0708',
    textHex: '#F4ECDC',
  },
  {
    id: 'phosphor',
    nameRu: 'Фосфорный',
    nameEn: 'Phosphor Green',
    accentHex: '#00A84F',
    bgHex: '#040905',
    surfaceHex: '#071009',
    textHex: '#E4FBE9',
  },
  {
    id: 'amber',
    nameRu: 'Янтарный CRT',
    nameEn: 'Amber Terminal',
    accentHex: '#D97706',
    bgHex: '#0A0703',
    surfaceHex: '#130D06',
    textHex: '#FBEEDB',
  },
  {
    id: 'ice',
    nameRu: 'Ледяной шифер',
    nameEn: 'Ice Slate',
    accentHex: '#2563EB',
    bgHex: '#060A10',
    surfaceHex: '#0B121C',
    textHex: '#E6F0FA',
  },
  {
    id: 'minimal',
    nameRu: 'Минимал тёмный',
    nameEn: 'Minimal Dark',
    accentHex: '#71717A',
    bgHex: '#0B0B0C',
    surfaceHex: '#121214',
    textHex: '#F2F2F3',
  },
] as const;

export const DEFAULT_BROWSER_SETTINGS: BrowserSettings = {
  reduceMotion: false,
  crtEffects: true,
  autoSleepMinutes: 0,
  theme: 'crimson',
  customAccent: null,
  density: 'normal',
  defaultZoom: 100,
  locale: 'ru',
  clockFormat: '24h',
  newTabTarget: 'ecs',
  newTabCustomUrl: '',
  newTabShowClock: true,
  newTabShowLogo: true,
  newTabShowShortcuts: true,
  newTabShowFooter: true,
  newTabShortcutsLimit: 11,
  newTabShortcutsSource: 'both',
  newTabBackground: 'gradient',
  newTabBackgroundImage: '',
  toolbarItems: {
    splitView: true,
    commandPalette: true,
    downloads: true,
    bookmarks: true,
    history: true,
  },
  menuItems: {
    newTab: true,
    reload: true,
    commandPalette: true,
    findInPage: true,
    splitView: true,
    sleepInactive: true,
    tabLayout: true,
    zoom: true,
    bookmarks: true,
    history: true,
    downloads: true,
  },
  openBookmarksInNewTab: false,
  confirmCloseMultipleTabs: true,
  autoCheckUpdates: true,
  customSearchEngines: [],
  keybindings: DEFAULT_KEYBINDINGS,
  keybindingsVersion: KEYBINDINGS_SCHEMA_VERSION,
};

const VALID_THEMES = new Set<ThemePresetId>(['crimson', 'phosphor', 'amber', 'ice', 'minimal']);
const VALID_SLEEP = new Set<AutoSleepMinutes>([0, 15, 30, 60]);
const VALID_ZOOM = new Set<number>([50, 67, 75, 80, 90, 100, 110, 125, 150, 175, 200]);
const VALID_NEW_TAB_TARGETS = new Set<NewTabTarget>(['ecs', 'blank', 'custom']);
const VALID_SHORTCUT_LIMITS = new Set<NewTabShortcutsLimit>([4, 8, 11, 16]);
const VALID_SHORTCUT_SOURCES = new Set<NewTabShortcutsSource>(['both', 'bookmarks', 'history']);
const VALID_BG_MODES = new Set<NewTabBackgroundMode>(['gradient', 'solid', 'image']);

export function isValidHexColor(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value.trim());
}

export function isSafeImageUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (/^https:\/\//i.test(trimmed)) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed.length <= 2_200_000;
  }
  return false;
}

export function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateCustomSearchEngine(
  name: string,
  template: string,
): { option: SearchEngineOption | null; error?: string } {
  const cleanName = name.trim();
  const cleanTemplate = template.trim();
  if (!cleanName) {
    return { option: null, error: 'name_required' };
  }
  if (!cleanTemplate.includes('{q}')) {
    return { option: null, error: 'placeholder_required' };
  }
  const probe = cleanTemplate.replace('{q}', 'test');
  if (!isSafeHttpUrl(probe)) {
    return { option: null, error: 'invalid_url' };
  }
  try {
    const parsed = new URL(probe);
    const domain = parsed.hostname.replace(/^www\./, '');
    const id = `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    return {
      option: {
        id,
        name: cleanName.slice(0, 40),
        domain,
        searchUrlTemplate: cleanTemplate,
        isCustom: true,
      },
    };
  } catch {
    return { option: null, error: 'invalid_url' };
  }
}

function sanitizeCustomEngines(raw: unknown): SearchEngineOption[] {
  if (!Array.isArray(raw)) return [];
  const result: SearchEngineOption[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<SearchEngineOption>;
    if (typeof obj.id !== 'string' || !obj.id.trim()) continue;
    if (typeof obj.name !== 'string' || !obj.name.trim()) continue;
    if (typeof obj.searchUrlTemplate !== 'string' || !obj.searchUrlTemplate.includes('{q}')) continue;
    if (!isSafeHttpUrl(obj.searchUrlTemplate.replace('{q}', 'test'))) continue;
    if (seen.has(obj.id)) continue;
    seen.add(obj.id);
    let domain = typeof obj.domain === 'string' && obj.domain.trim() ? obj.domain.trim() : '';
    if (!domain) {
      try {
        domain = new URL(obj.searchUrlTemplate.replace('{q}', 'test')).hostname.replace(/^www\./, '');
      } catch {
        continue;
      }
    }
    result.push({
      id: obj.id.trim(),
      name: obj.name.trim().slice(0, 40),
      domain,
      searchUrlTemplate: obj.searchUrlTemplate.trim(),
      isCustom: true,
    });
  }
  return result.slice(0, 20);
}

export function sanitizeBrowserSettings(raw: unknown): BrowserSettings {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const toolbarSrc =
    src.toolbarItems && typeof src.toolbarItems === 'object'
      ? (src.toolbarItems as Record<string, unknown>)
      : {};
  const menuSrc =
    src.menuItems && typeof src.menuItems === 'object'
      ? (src.menuItems as Record<string, unknown>)
      : {};

  const theme = VALID_THEMES.has(src.theme as ThemePresetId)
    ? (src.theme as ThemePresetId)
    : DEFAULT_BROWSER_SETTINGS.theme;
  const customAccent =
    typeof src.customAccent === 'string' && isValidHexColor(src.customAccent)
      ? src.customAccent.trim().toUpperCase()
      : null;
  const autoSleepMinutes = VALID_SLEEP.has(src.autoSleepMinutes as AutoSleepMinutes)
    ? (src.autoSleepMinutes as AutoSleepMinutes)
    : DEFAULT_BROWSER_SETTINGS.autoSleepMinutes;
  const defaultZoom =
    typeof src.defaultZoom === 'number' && VALID_ZOOM.has(src.defaultZoom)
      ? src.defaultZoom
      : DEFAULT_BROWSER_SETTINGS.defaultZoom;
  const newTabTarget = VALID_NEW_TAB_TARGETS.has(src.newTabTarget as NewTabTarget)
    ? (src.newTabTarget as NewTabTarget)
    : DEFAULT_BROWSER_SETTINGS.newTabTarget;
  const newTabCustomUrl =
    typeof src.newTabCustomUrl === 'string' && isSafeHttpUrl(src.newTabCustomUrl)
      ? src.newTabCustomUrl.trim()
      : '';
  const newTabShortcutsLimit = VALID_SHORTCUT_LIMITS.has(
    src.newTabShortcutsLimit as NewTabShortcutsLimit,
  )
    ? (src.newTabShortcutsLimit as NewTabShortcutsLimit)
    : DEFAULT_BROWSER_SETTINGS.newTabShortcutsLimit;
  const newTabShortcutsSource = VALID_SHORTCUT_SOURCES.has(
    src.newTabShortcutsSource as NewTabShortcutsSource,
  )
    ? (src.newTabShortcutsSource as NewTabShortcutsSource)
    : DEFAULT_BROWSER_SETTINGS.newTabShortcutsSource;
  const newTabBackground = VALID_BG_MODES.has(src.newTabBackground as NewTabBackgroundMode)
    ? (src.newTabBackground as NewTabBackgroundMode)
    : DEFAULT_BROWSER_SETTINGS.newTabBackground;
  const newTabBackgroundImage =
    typeof src.newTabBackgroundImage === 'string' && isSafeImageUrl(src.newTabBackgroundImage)
      ? src.newTabBackgroundImage.trim()
      : '';

  const bool = (value: unknown, fallback: boolean): boolean =>
    typeof value === 'boolean' ? value : fallback;

  return {
    reduceMotion: bool(src.reduceMotion, DEFAULT_BROWSER_SETTINGS.reduceMotion),
    crtEffects: bool(src.crtEffects, DEFAULT_BROWSER_SETTINGS.crtEffects),
    autoSleepMinutes,
    theme,
    customAccent,
    density: src.density === 'compact' ? 'compact' : 'normal',
    defaultZoom,
    locale: src.locale === 'en' ? 'en' : 'ru',
    clockFormat: src.clockFormat === '12h' ? '12h' : '24h',
    newTabTarget,
    newTabCustomUrl,
    newTabShowClock: bool(src.newTabShowClock, DEFAULT_BROWSER_SETTINGS.newTabShowClock),
    newTabShowLogo: bool(src.newTabShowLogo, DEFAULT_BROWSER_SETTINGS.newTabShowLogo),
    newTabShowShortcuts: bool(src.newTabShowShortcuts, DEFAULT_BROWSER_SETTINGS.newTabShowShortcuts),
    newTabShowFooter: bool(src.newTabShowFooter, DEFAULT_BROWSER_SETTINGS.newTabShowFooter),
    newTabShortcutsLimit,
    newTabShortcutsSource,
    newTabBackground,
    newTabBackgroundImage,
    toolbarItems: {
      splitView: bool(toolbarSrc.splitView, true),
      commandPalette: bool(toolbarSrc.commandPalette, true),
      downloads: bool(toolbarSrc.downloads, true),
      bookmarks: bool(toolbarSrc.bookmarks, true),
      history: bool(toolbarSrc.history, true),
    },
    menuItems: {
      newTab: bool(menuSrc.newTab, true),
      reload: bool(menuSrc.reload, true),
      commandPalette: bool(menuSrc.commandPalette, true),
      findInPage: bool(menuSrc.findInPage, true),
      splitView: bool(menuSrc.splitView, true),
      sleepInactive: bool(menuSrc.sleepInactive, true),
      tabLayout: bool(menuSrc.tabLayout, true),
      zoom: bool(menuSrc.zoom, true),
      bookmarks: bool(menuSrc.bookmarks, true),
      history: bool(menuSrc.history, true),
      downloads: bool(menuSrc.downloads, true),
    },
    openBookmarksInNewTab: bool(src.openBookmarksInNewTab, false),
    confirmCloseMultipleTabs: bool(src.confirmCloseMultipleTabs, true),
    autoCheckUpdates: bool(src.autoCheckUpdates, true),
    customSearchEngines: sanitizeCustomEngines(src.customSearchEngines),
    keybindings: sanitizeKeybindings(src.keybindings, src.keybindingsVersion),
    keybindingsVersion: KEYBINDINGS_SCHEMA_VERSION,
  };
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  if (!isValidHexColor(hex)) return null;
  const clean = hex.trim().slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function toHex(r: number, g: number, b: number): string {
  const part = (v: number) => clampByte(v).toString(16).padStart(2, '0');
  return `#${part(r)}${part(g)}${part(b)}`.toUpperCase();
}

export function deriveAccentPalette(hex: string): {
  blood: string;
  bloodHi: string;
  bloodText: string;
  bloodLo: string;
  menuHover: string;
  ctaHover: string;
} | null {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  const { r, g, b } = rgb;
  return {
    blood: toHex(r, g, b),
    bloodHi: toHex(r + (255 - r) * 0.16, g + (255 - g) * 0.16, b + (255 - b) * 0.16),
    bloodText: toHex(r + (255 - r) * 0.34, g + (255 - g) * 0.34, b + (255 - b) * 0.34),
    bloodLo: toHex(r * 0.52, g * 0.52, b * 0.52),
    menuHover: `rgb(${clampByte(r * 0.34 + 14)}, ${clampByte(g * 0.34 + 10)}, ${clampByte(b * 0.34 + 12)})`,
    ctaHover: `rgb(${clampByte(r * 0.46 + 18)}, ${clampByte(g * 0.46 + 12)}, ${clampByte(b * 0.46 + 14)})`,
  };
}

export interface EcsExportBundle {
  version: number;
  exportedAt: string;
  settings: BrowserSettings;
  tabLayout: TabLayout;
  searchEngineId: SearchEngineId;
  bookmarks: BookmarkItem[];
  bookmarkFolders: BookmarkFolder[];
}

export function createExportBundle(data: Omit<EcsExportBundle, 'version' | 'exportedAt'>): EcsExportBundle {
  return {
    version: EXPORT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    ...data,
  };
}

export function parseImportBundle(rawJson: string): {
  bundle: {
    settings: BrowserSettings;
    tabLayout?: TabLayout;
    searchEngineId?: SearchEngineId;
    bookmarks?: BookmarkItem[];
    bookmarkFolders?: BookmarkFolder[];
  } | null;
  error?: string;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { bundle: null, error: 'invalid_json' };
  }
  if (!parsed || typeof parsed !== 'object') {
    return { bundle: null, error: 'invalid_format' };
  }
  const obj = parsed as Record<string, unknown>;
  const settings = sanitizeBrowserSettings(obj.settings ?? obj);

  const tabLayout: TabLayout | undefined =
    obj.tabLayout === 'vertical' || obj.tabLayout === 'horizontal' ? obj.tabLayout : undefined;
  const searchEngineId: SearchEngineId | undefined =
    typeof obj.searchEngineId === 'string' && obj.searchEngineId.trim()
      ? (obj.searchEngineId.trim() as SearchEngineId)
      : undefined;

  let bookmarkFolders: BookmarkFolder[] | undefined;
  if (Array.isArray(obj.bookmarkFolders)) {
    bookmarkFolders = obj.bookmarkFolders
      .filter(
        (f): f is BookmarkFolder =>
          Boolean(f) &&
          typeof f === 'object' &&
          typeof (f as BookmarkFolder).id === 'string' &&
          typeof (f as BookmarkFolder).title === 'string' &&
          (f as BookmarkFolder).title.trim().length > 0,
      )
      .map((f) => ({
        id: f.id.trim(),
        title: f.title.trim().slice(0, 100),
        parentId: typeof f.parentId === 'string' && f.parentId.trim() ? f.parentId.trim() : undefined,
      }));
  }

  let bookmarks: BookmarkItem[] | undefined;
  if (Array.isArray(obj.bookmarks)) {
    const validFolderIds = new Set((bookmarkFolders ?? []).map((f) => f.id));
    bookmarks = obj.bookmarks
      .filter(
        (b): b is BookmarkItem =>
          Boolean(b) &&
          typeof b === 'object' &&
          typeof (b as BookmarkItem).id === 'string' &&
          typeof (b as BookmarkItem).url === 'string' &&
          isSafeHttpUrl((b as BookmarkItem).url),
      )
      .map((b) => ({
        id: b.id.trim(),
        title: typeof b.title === 'string' && b.title.trim() ? b.title.trim().slice(0, 160) : b.url.trim(),
        url: b.url.trim(),
        favicon: b.favicon ?? 'globe',
        faviconUrl:
          typeof b.faviconUrl === 'string' && isSafeHttpUrl(b.faviconUrl)
            ? b.faviconUrl.trim()
            : undefined,
        folderId:
          typeof b.folderId === 'string' &&
          (bookmarkFolders ? validFolderIds.has(b.folderId) : b.folderId.trim().length > 0)
            ? b.folderId
            : undefined,
      }));
  }

  return {
    bundle: {
      settings,
      tabLayout,
      searchEngineId,
      bookmarks,
      bookmarkFolders,
    },
  };
}
