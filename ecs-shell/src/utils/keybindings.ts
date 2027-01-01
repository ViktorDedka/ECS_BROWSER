import type {
  KeybindingActionId,
  KeybindingEntry,
  KeybindingGroup,
  KeybindingKind,
  LocaleCode,
} from '../types/browser';

export interface KeybindingDefinition {
  id: KeybindingActionId;
  group: KeybindingGroup;
  kind: KeybindingKind;
  defaultCombo: string;
  defaultEnabled: boolean;
}

export const KEYBINDINGS_SCHEMA_VERSION = 3;

export const KEYBINDING_DEFINITIONS: readonly KeybindingDefinition[] = [
  // Wheel
  {
    id: 'cycleTabsWheel',
    group: 'wheel',
    kind: 'wheel',
    defaultCombo: 'Alt+Wheel',
    defaultEnabled: true,
  },
  {
    id: 'zoomPageWheel',
    group: 'wheel',
    kind: 'wheel',
    defaultCombo: 'Ctrl+Wheel',
    defaultEnabled: true,
  },
  {
    id: 'scrollBookmarksWheel',
    group: 'wheel',
    kind: 'wheel',
    defaultCombo: 'Alt+Shift+Wheel',
    defaultEnabled: true,
  },
  // Tabs
  {
    id: 'newTab',
    group: 'tabs',
    kind: 'keyboard',
    defaultCombo: 'Ctrl+T',
    defaultEnabled: true,
  },
  {
    id: 'closeTab',
    group: 'tabs',
    kind: 'keyboard',
    defaultCombo: 'Ctrl+W',
    defaultEnabled: true,
  },
  {
    id: 'duplicateTab',
    group: 'tabs',
    kind: 'keyboard',
    defaultCombo: 'Ctrl+Shift+D',
    defaultEnabled: true,
  },
  {
    id: 'nextTab',
    group: 'tabs',
    kind: 'keyboard',
    defaultCombo: 'Ctrl+Tab',
    defaultEnabled: true,
  },
  {
    id: 'prevTab',
    group: 'tabs',
    kind: 'keyboard',
    defaultCombo: 'Ctrl+Shift+Tab',
    defaultEnabled: true,
  },
  {
    id: 'togglePin',
    group: 'tabs',
    kind: 'keyboard',
    defaultCombo: 'Ctrl+Shift+P',
    defaultEnabled: true,
  },
  {
    id: 'toggleMute',
    group: 'tabs',
    kind: 'keyboard',
    defaultCombo: 'Ctrl+M',
    defaultEnabled: true,
  },
  {
    id: 'sleepActiveTab',
    group: 'tabs',
    kind: 'keyboard',
    defaultCombo: 'Ctrl+Shift+X',
    defaultEnabled: true,
  },
  // Navigation
  {
    id: 'goBack',
    group: 'navigation',
    kind: 'keyboard',
    defaultCombo: 'Alt+ArrowLeft',
    defaultEnabled: true,
  },
  {
    id: 'goForward',
    group: 'navigation',
    kind: 'keyboard',
    defaultCombo: 'Alt+ArrowRight',
    defaultEnabled: true,
  },
  {
    id: 'reload',
    group: 'navigation',
    kind: 'keyboard',
    defaultCombo: 'Ctrl+R',
    defaultEnabled: true,
  },
  {
    id: 'focusAddress',
    group: 'navigation',
    kind: 'keyboard',
    defaultCombo: 'Ctrl+L',
    defaultEnabled: true,
  },
  {
    id: 'zoomIn',
    group: 'navigation',
    kind: 'keyboard',
    defaultCombo: 'Ctrl+=',
    defaultEnabled: true,
  },
  {
    id: 'zoomOut',
    group: 'navigation',
    kind: 'keyboard',
    defaultCombo: 'Ctrl+-',
    defaultEnabled: true,
  },
  {
    id: 'zoomReset',
    group: 'navigation',
    kind: 'keyboard',
    defaultCombo: 'Ctrl+0',
    defaultEnabled: true,
  },
  // Tools
  {
    id: 'commandPalette',
    group: 'tools',
    kind: 'keyboard',
    defaultCombo: 'Ctrl+K',
    defaultEnabled: true,
  },
  {
    id: 'findInPage',
    group: 'tools',
    kind: 'keyboard',
    defaultCombo: 'Ctrl+F',
    defaultEnabled: true,
  },
  {
    id: 'toggleBookmark',
    group: 'tools',
    kind: 'keyboard',
    defaultCombo: 'Ctrl+D',
    defaultEnabled: true,
  },
  {
    id: 'openBookmarks',
    group: 'tools',
    kind: 'keyboard',
    defaultCombo: 'Ctrl+Shift+B',
    defaultEnabled: true,
  },
  {
    id: 'openBookmarkFolders',
    group: 'tools',
    kind: 'keyboard',
    defaultCombo: 'Ctrl+B',
    defaultEnabled: true,
  },
  {
    id: 'openHistory',
    group: 'tools',
    kind: 'keyboard',
    defaultCombo: 'Ctrl+H',
    defaultEnabled: true,
  },
  {
    id: 'openDownloads',
    group: 'tools',
    kind: 'keyboard',
    defaultCombo: 'Ctrl+J',
    defaultEnabled: true,
  },
  {
    id: 'openSettings',
    group: 'tools',
    kind: 'keyboard',
    defaultCombo: 'Ctrl+,',
    defaultEnabled: true,
  },
  {
    id: 'toggleSplitView',
    group: 'tools',
    kind: 'keyboard',
    defaultCombo: 'Ctrl+Shift+S',
    defaultEnabled: true,
  },
  {
    id: 'toggleTabLayout',
    group: 'tools',
    kind: 'keyboard',
    defaultCombo: 'Ctrl+Shift+L',
    defaultEnabled: true,
  },
] as const;

export const DEFAULT_KEYBINDINGS: KeybindingEntry[] = KEYBINDING_DEFINITIONS.map((def) => ({
  id: def.id,
  combo: def.defaultCombo,
  enabled: def.defaultEnabled,
}));

const DEF_BY_ID = new Map<KeybindingActionId, KeybindingDefinition>(
  KEYBINDING_DEFINITIONS.map((d) => [d.id, d]),
);

export function getKeybindingDefinition(id: KeybindingActionId): KeybindingDefinition | undefined {
  return DEF_BY_ID.get(id);
}

const BARE_MODIFIER_KEYS = new Set([
  'Control',
  'Alt',
  'Shift',
  'Meta',
  'AltGraph',
  'OS',
  'CapsLock',
  'NumLock',
  'ScrollLock',
]);

const CODE_KEY_MAP: Readonly<Record<string, string>> = {
  Comma: ',',
  Period: '.',
  Slash: '/',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  BracketLeft: '[',
  BracketRight: ']',
  Backquote: '`',
  Minus: '-',
  Equal: '=',
  NumpadAdd: '=',
  NumpadSubtract: '-',
  Numpad0: '0',
  Space: 'Space',
  Tab: 'Tab',
  Enter: 'Enter',
  NumpadEnter: 'Enter',
  Backspace: 'Backspace',
  Delete: 'Delete',
  Insert: 'Insert',
  Home: 'Home',
  End: 'End',
  PageUp: 'PageUp',
  PageDown: 'PageDown',
  ArrowLeft: 'ArrowLeft',
  ArrowRight: 'ArrowRight',
  ArrowUp: 'ArrowUp',
  ArrowDown: 'ArrowDown',
  Escape: 'Escape',
};

function normalizeMainKeyToken(raw: string): string {
  const token = raw.trim();
  if (!token) return '';
  const lower = token.toLowerCase();
  if (lower === 'wheel' || lower === 'mousewheel') return 'Wheel';
  if (lower === 'plus' || lower === '+') return '=';
  if (lower === '_' || lower === 'minus') return '-';
  if (lower === 'esc') return 'Escape';
  if (lower === 'space' || lower === ' ') return 'Space';
  if (lower === 'tab') return 'Tab';
  if (lower === 'enter' || lower === 'return') return 'Enter';
  if (lower === 'arrowleft' || lower === 'left') return 'ArrowLeft';
  if (lower === 'arrowright' || lower === 'right') return 'ArrowRight';
  if (lower === 'arrowup' || lower === 'up') return 'ArrowUp';
  if (lower === 'arrowdown' || lower === 'down') return 'ArrowDown';
  if (lower === 'pageup') return 'PageUp';
  if (lower === 'pagedown') return 'PageDown';
  if (lower === 'home') return 'Home';
  if (lower === 'end') return 'End';
  if (lower === 'insert') return 'Insert';
  if (lower === 'delete' || lower === 'del') return 'Delete';
  if (lower === 'backspace') return 'Backspace';
  if (/^f([1-9]|1[0-2])$/i.test(token)) return token.toUpperCase();
  if (token.length === 1) return token.toUpperCase();
  return token;
}

export function normalizeCombo(raw: string): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // Preserve trailing literal '+' token (e.g. "Ctrl++")
  const safeInput = trimmed.replace(/\+\+$/, '+=');
  const parts = safeInput
    .split('+')
    .map((p) => p.trim())
    .filter(Boolean);

  let hasCtrl = false;
  let hasAlt = false;
  let hasShift = false;
  let mainKey = '';

  for (const part of parts) {
    const lower = part.toLowerCase();
    if (lower === 'ctrl' || lower === 'control' || lower === 'cmd' || lower === 'meta' || lower === 'mod') {
      hasCtrl = true;
    } else if (lower === 'alt' || lower === 'option') {
      hasAlt = true;
    } else if (lower === 'shift') {
      hasShift = true;
    } else {
      mainKey = normalizeMainKeyToken(part);
    }
  }

  if (!mainKey) return '';
  const out: string[] = [];
  if (hasCtrl) out.push('Ctrl');
  if (hasAlt) out.push('Alt');
  if (hasShift) out.push('Shift');
  out.push(mainKey);
  return out.join('+');
}

export interface KeyEventLike {
  key: string;
  code?: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
}

export interface WheelEventLike {
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  deltaY: number;
}

function resolveKeyFromEvent(e: KeyEventLike): string {
  if (BARE_MODIFIER_KEYS.has(e.key)) return '';
  const code = e.code ?? '';
  if (/^Key[A-Z]$/.test(code)) {
    return code.slice(3);
  }
  if (/^Digit[0-9]$/.test(code)) {
    return code.slice(5);
  }
  if (/^F([1-9]|1[0-2])$/.test(code)) {
    return code;
  }
  if (code && CODE_KEY_MAP[code]) {
    return CODE_KEY_MAP[code];
  }
  if (BARE_MODIFIER_KEYS.has(e.key)) return '';
  return normalizeMainKeyToken(e.key);
}

export function eventToKeyCombo(e: KeyEventLike): string {
  const mainKey = resolveKeyFromEvent(e);
  if (!mainKey) return '';
  const out: string[] = [];
  if (e.ctrlKey || e.metaKey) out.push('Ctrl');
  if (e.altKey) out.push('Alt');
  if (e.shiftKey) out.push('Shift');
  out.push(mainKey);
  return out.join('+');
}

export function eventToWheelCombo(e: WheelEventLike): string {
  if (e.deltaY === 0) return '';
  const out: string[] = [];
  if (e.ctrlKey || e.metaKey) out.push('Ctrl');
  if (e.altKey) out.push('Alt');
  if (e.shiftKey) out.push('Shift');
  // Require at least one modifier for wheel shortcuts so normal scrolling always works
  if (out.length === 0) return '';
  out.push('Wheel');
  return out.join('+');
}

export function isWheelCombo(combo: string): boolean {
  const normalized = normalizeCombo(combo);
  return normalized.endsWith('+Wheel') || normalized === 'Wheel';
}

export function formatComboDisplay(combo: string, locale: LocaleCode): string {
  const normalized = normalizeCombo(combo);
  if (!normalized) return '';
  const parts = normalized.split('+');
  const formatted = parts.map((part) => {
    switch (part) {
      case 'Wheel':
        return locale === 'ru' ? 'Колесо' : 'Wheel';
      case 'ArrowLeft':
        return '←';
      case 'ArrowRight':
        return '→';
      case 'ArrowUp':
        return '↑';
      case 'ArrowDown':
        return '↓';
      case 'Space':
        return locale === 'ru' ? 'Пробел' : 'Space';
      case 'Delete':
        return 'Del';
      default:
        return part;
    }
  });
  return formatted.join(' + ');
}

export function sanitizeKeybindings(raw: unknown, schemaVersion?: unknown): KeybindingEntry[] {
  const rawById = new Map<string, { combo?: unknown; enabled?: unknown }>();
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as { id?: unknown; combo?: unknown; enabled?: unknown };
      if (typeof obj.id !== 'string') continue;
      if (!rawById.has(obj.id)) {
        rawById.set(obj.id, obj);
      }
    }
  }

  const result = KEYBINDING_DEFINITIONS.map((def) => {
    const saved = rawById.get(def.id);
    if (!saved) {
      return {
        id: def.id,
        combo: def.defaultCombo,
        enabled: def.defaultEnabled,
      };
    }
    const enabled = typeof saved.enabled === 'boolean' ? saved.enabled : def.defaultEnabled;
    let combo = def.defaultCombo;
    if (typeof saved.combo === 'string') {
      const trimmed = saved.combo.trim();
      if (!trimmed) {
        combo = '';
      } else {
        const normalized = normalizeCombo(trimmed);
        if (normalized) {
          // Enforce wheel kind only accepting wheel combos, keyboard only accepting keyboard combos
          const matchesKind =
            def.kind === 'wheel' ? isWheelCombo(normalized) : !isWheelCombo(normalized);
          if (matchesKind) {
            // For wheel shortcuts, require at least one modifier so normal scrolling never breaks
            combo =
              def.kind === 'wheel' && normalized === 'Wheel' ? def.defaultCombo : normalized;
          }
        }
      }
    }
    return { id: def.id, combo, enabled };
  });

  // One-time migrations for legacy untouched defaults
  const version = typeof schemaVersion === 'number' ? schemaVersion : 1;
  if (version < 2) {
    const bm = result.find((e) => e.id === 'scrollBookmarksWheel');
    const tabs = result.find((e) => e.id === 'cycleTabsWheel');
    if (
      bm &&
      tabs &&
      normalizeCombo(bm.combo) === 'Alt+Wheel' &&
      normalizeCombo(tabs.combo) === 'Alt+Shift+Wheel'
    ) {
      tabs.combo = 'Alt+Wheel';
      bm.combo = 'Alt+Shift+Wheel';
    }
  }
  if (version < 3) {
    const folders = result.find((e) => e.id === 'openBookmarkFolders');
    if (folders && normalizeCombo(folders.combo) === 'Ctrl+Shift+O') {
      folders.combo = 'Ctrl+B';
    }
  }

  return result;
}

export function getKeybindingById(
  entries: readonly KeybindingEntry[],
  id: KeybindingActionId,
): KeybindingEntry | undefined {
  return entries.find((entry) => entry.id === id);
}

export function matchesKeybinding(entry: KeybindingEntry | undefined, combo: string): boolean {
  if (!entry || !entry.enabled || !entry.combo || !combo) return false;
  return normalizeCombo(entry.combo) === normalizeCombo(combo);
}

export function findConflictingBindings(
  entries: readonly KeybindingEntry[],
  targetId: KeybindingActionId,
  combo: string,
): KeybindingEntry[] {
  const normalized = normalizeCombo(combo);
  if (!normalized) return [];
  return entries.filter(
    (entry) =>
      entry.id !== targetId &&
      entry.enabled &&
      Boolean(entry.combo) &&
      normalizeCombo(entry.combo) === normalized,
  );
}

export function findActionForCombo(
  entries: readonly KeybindingEntry[],
  combo: string,
  kind: KeybindingKind,
): KeybindingActionId | null {
  const normalized = normalizeCombo(combo);
  if (!normalized) return null;
  for (const entry of entries) {
    if (!entry.enabled || !entry.combo) continue;
    const def = DEF_BY_ID.get(entry.id);
    if (!def || def.kind !== kind) continue;
    if (normalizeCombo(entry.combo) === normalized) {
      return entry.id;
    }
  }
  return null;
}

export function isSingleUnmodifiedKeyCombo(combo: string): boolean {
  const normalized = normalizeCombo(combo);
  if (!normalized) return false;
  if (normalized.startsWith('Ctrl+') || normalized.startsWith('Alt+')) return false;
  if (normalized.startsWith('Shift+')) {
    const rest = normalized.slice(6);
    return rest.length === 1;
  }
  if (/^F([1-9]|1[0-2])$/.test(normalized)) return false;
  return true;
}
