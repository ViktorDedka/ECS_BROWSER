import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Camera,
  Check,
  Download,
  Globe,
  Keyboard,
  LayoutGrid,
  Mic,
  Palette,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Search,
  Shield,
  Sliders,
  Trash2,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import type {
  AutoSleepMinutes,
  BrowserSettings,
  KeybindingActionId,
  KeybindingGroup,
  MenuItemsConfig,
  NewTabShortcutsLimit,
  SearchEngineId,
  SitePermissionState,
  TabLayout,
  ToolbarItemsConfig,
  UpdateState,
} from '../types/browser';
import type { PermissionKey, PermissionValue } from '../types/electron';
import { SEARCH_ENGINES, ZOOM_LEVELS, getAllSearchEngines } from '../utils/browserState';
import { getShellStrings } from '../utils/i18n';
import {
  THEME_PRESETS,
  isSafeHttpUrl,
  isSafeImageUrl,
  validateCustomSearchEngine,
} from '../utils/settings';
import {
  formatBytesCompact,
  formatLastChecked,
  formatTransferSpeed,
  shouldShowUpdateCta,
} from '../utils/updater';
import {
  DEFAULT_KEYBINDINGS,
  KEYBINDING_DEFINITIONS,
  eventToKeyCombo,
  eventToWheelCombo,
  findConflictingBindings,
  formatComboDisplay,
  getKeybindingById,
  normalizeCombo,
} from '../utils/keybindings';
import { EcsSelect } from './EcsSelect';
import { SearchEngineIcon } from './FaviconIcon';

export type SettingsSectionId =
  | 'performance'
  | 'appearance'
  | 'locale'
  | 'newtab'
  | 'chrome'
  | 'privacy'
  | 'keybindings'
  | 'updates';

interface SettingsPageProps {
  tabId: string;
  compact?: boolean;
  zoom?: number;
  style?: React.CSSProperties;
  settings: BrowserSettings;
  tabLayout: TabLayout;
  searchEngineId: SearchEngineId;
  permissions: SitePermissionState;
  historyCount: number;
  downloadsCount: number;
  bookmarksCount: number;
  foldersCount: number;
  updateState: UpdateState;
  requestedSection?: { section: SettingsSectionId; seq: number } | null;
  onFocusPane?: () => void;
  onUpdateSettings: (patch: Partial<BrowserSettings>) => void;
  onResetSettings: () => void;
  onSetTabLayout: (layout: TabLayout) => void;
  onSelectSearchEngine: (id: SearchEngineId) => void;
  onApplyZoomAllTabs: (zoom: number) => void;
  onUpdatePermission: (key: PermissionKey, value: PermissionValue) => void;
  onClearHistory: () => void;
  onClearDownloads: () => void;
  onExportBundle: () => void;
  onImportBundle: (rawJson: string) => { ok: boolean; error?: string };
  onCheckUpdates: () => void;
  onDownloadUpdate: () => void;
  onInstallUpdate: () => void;
  onSetAutoCheckUpdates: (enabled: boolean) => void;
  onRecordingShortcutChange?: (recording: boolean) => void;
}

function ToggleSwitch({
  checked,
  label,
  testId,
  onChange,
}: {
  checked: boolean;
  label: string;
  testId?: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      data-testid={testId}
      onClick={() => onChange(!checked)}
      className={`relative flex h-[22px] w-[38px] shrink-0 items-center rounded-full p-[2px] transition-colors duration-150 ${
        checked
          ? 'bg-[var(--accent)]'
          : 'bg-[var(--bg-hover)] ring-1 ring-inset ring-[var(--border-subtle)]'
      }`}
    >
      <span
        className={`h-[18px] w-[18px] rounded-full bg-white shadow-sm transition-transform duration-150 ${
          checked ? 'translate-x-[16px]' : 'translate-x-0 bg-[var(--text-secondary)]'
        }`}
      />
    </button>
  );
}

function SettingRow({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] py-3.5 last:border-b-0">
      <div className="min-w-[200px] flex-1">
        <div className="text-[13px] font-medium text-[var(--text-primary)]">{title}</div>
        {description && (
          <div className="mt-0.5 text-[12px] leading-snug text-[var(--text-muted)]">
            {description}
          </div>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

function SegmentButton({
  active,
  onClick,
  testId,
  children,
}: {
  active: boolean;
  onClick: () => void;
  testId?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      data-testid={testId}
      className={`ecs-btn-anim rounded-[7px] px-3 py-1.5 text-[12px] font-medium ${
        active
          ? 'bg-[var(--bg-hover)] text-[var(--text-primary)] ring-1 ring-inset ring-[var(--border-strong)]'
          : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] ring-1 ring-inset ring-[var(--border-subtle)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
      }`}
    >
      {children}
    </button>
  );
}

export function SettingsPage({
  tabId,
  compact = false,
  zoom = 100,
  style,
  settings,
  tabLayout,
  searchEngineId,
  permissions,
  historyCount,
  downloadsCount,
  bookmarksCount,
  foldersCount,
  updateState,
  requestedSection,
  onFocusPane,
  onUpdateSettings,
  onResetSettings,
  onSetTabLayout,
  onSelectSearchEngine,
  onApplyZoomAllTabs,
  onUpdatePermission,
  onClearHistory,
  onClearDownloads,
  onExportBundle,
  onImportBundle,
  onCheckUpdates,
  onDownloadUpdate,
  onInstallUpdate,
  onSetAutoCheckUpdates,
  onRecordingShortcutChange,
}: SettingsPageProps) {
  const t = getShellStrings(settings.locale);
  const [section, setSection] = useState<SettingsSectionId>(
    requestedSection?.section ?? 'performance',
  );

  useEffect(() => {
    if (requestedSection?.section) {
      setSection(requestedSection.section);
    }
  }, [requestedSection?.seq, requestedSection?.section]);

  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [customUrlDraft, setCustomUrlDraft] = useState(settings.newTabCustomUrl);
  const [engineNameDraft, setEngineNameDraft] = useState('');
  const [engineTemplateDraft, setEngineTemplateDraft] = useState('');
  const [engineError, setEngineError] = useState<string | null>(null);
  const [bgImageUrlDraft, setBgImageUrlDraft] = useState(
    settings.newTabBackgroundImage.startsWith('https://') ? settings.newTabBackgroundImage : '',
  );
  const [kbQuery, setKbQuery] = useState('');
  const [kbGroupFilter, setKbGroupFilter] = useState<'all' | KeybindingGroup>('all');
  const [recordingId, setRecordingId] = useState<KeybindingActionId | null>(null);
  const [recordingHint, setRecordingHint] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const bgFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    onRecordingShortcutChange?.(recordingId !== null);
  }, [recordingId, onRecordingShortcutChange]);

  useEffect(() => {
    return () => {
      onRecordingShortcutChange?.(false);
    };
  }, [onRecordingShortcutChange]);

  useEffect(() => {
    if (section !== 'keybindings' && recordingId !== null) {
      setRecordingId(null);
      setRecordingHint(null);
    }
  }, [section, recordingId]);

  useEffect(() => {
    if (!recordingId) return;
    const def = KEYBINDING_DEFINITIONS.find((d) => d.id === recordingId);
    if (!def) return;

    const updateEntry = (combo: string) => {
      const next = settings.keybindings.map((entry) =>
        entry.id === recordingId ? { ...entry, combo } : entry,
      );
      onUpdateSettings({ keybindings: next });
      setRecordingId(null);
      setRecordingHint(null);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') {
        setRecordingId(null);
        setRecordingHint(null);
        return;
      }
      if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.key === 'Backspace' || e.key === 'Delete')) {
        updateEntry('');
        return;
      }
      if (def.kind === 'keyboard') {
        const combo = eventToKeyCombo(e);
        if (!combo) return;
        updateEntry(combo);
      } else {
        setRecordingHint(t.keybindingsNeedModifier);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (def.kind !== 'wheel') return;
      e.preventDefault();
      e.stopPropagation();
      const combo = eventToWheelCombo(e);
      if (!combo) {
        setRecordingHint(t.keybindingsNeedModifier);
        return;
      }
      updateEntry(combo);
    };

    window.addEventListener('keydown', onKeyDown, true);
    if (def.kind === 'wheel') {
      window.addEventListener('wheel', onWheel, { passive: false, capture: true });
    }
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      if (def.kind === 'wheel') {
        window.removeEventListener('wheel', onWheel, true);
      }
    };
  }, [recordingId, settings.keybindings, onUpdateSettings, t.keybindingsNeedModifier]);

  const showStatus = (kind: 'ok' | 'err', text: string) => {
    setStatusMsg({ kind, text });
    window.setTimeout(() => {
      setStatusMsg((prev) => (prev?.text === text ? null : prev));
    }, 3200);
  };

  const navItems: {
    id: SettingsSectionId;
    label: string;
    icon: React.ReactNode;
    badge?: boolean;
  }[] = [
    { id: 'performance', label: t.sectionPerformance, icon: <Zap className="h-4 w-4 shrink-0" strokeWidth={1.5} /> },
    { id: 'appearance', label: t.sectionAppearance, icon: <Palette className="h-4 w-4 shrink-0" strokeWidth={1.5} /> },
    { id: 'locale', label: t.sectionLocale, icon: <Globe className="h-4 w-4 shrink-0" strokeWidth={1.5} /> },
    { id: 'newtab', label: t.sectionNewTab, icon: <LayoutGrid className="h-4 w-4 shrink-0" strokeWidth={1.5} /> },
    { id: 'chrome', label: t.sectionChrome, icon: <Sliders className="h-4 w-4 shrink-0" strokeWidth={1.5} /> },
    { id: 'privacy', label: t.sectionSearchPrivacy, icon: <Shield className="h-4 w-4 shrink-0" strokeWidth={1.5} /> },
    {
      id: 'keybindings',
      label: t.sectionKeybindings,
      icon: <Keyboard className="h-4 w-4 shrink-0" strokeWidth={1.5} />,
    },
    {
      id: 'updates',
      label: t.sectionUpdates,
      icon: <RefreshCw className="h-4 w-4 shrink-0" strokeWidth={1.5} />,
      badge: shouldShowUpdateCta(updateState),
    },
  ];

  const allEngines = getAllSearchEngines(settings.customSearchEngines);

  const updateToolbarItem = (key: keyof ToolbarItemsConfig, value: boolean) => {
    onUpdateSettings({
      toolbarItems: { ...settings.toolbarItems, [key]: value },
    });
  };

  const updateMenuItem = (key: keyof MenuItemsConfig, value: boolean) => {
    onUpdateSettings({
      menuItems: { ...settings.menuItems, [key]: value },
    });
  };

  const handleAddCustomEngine = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateCustomSearchEngine(engineNameDraft, engineTemplateDraft);
    if (!res.option) {
      setEngineError(
        res.error === 'name_required'
          ? t.engineErrorName
          : res.error === 'placeholder_required'
            ? t.engineErrorPlaceholder
            : t.engineErrorUrl,
      );
      return;
    }
    onUpdateSettings({
      customSearchEngines: [...settings.customSearchEngines, res.option],
    });
    setEngineNameDraft('');
    setEngineTemplateDraft('');
    setEngineError(null);
    showStatus('ok', t.engineAdded);
  };

  const handleRemoveCustomEngine = (id: string) => {
    const next = settings.customSearchEngines.filter((e) => e.id !== id);
    onUpdateSettings({ customSearchEngines: next });
    if (searchEngineId === id) {
      onSelectSearchEngine(SEARCH_ENGINES[1].id);
    }
  };

  const handleBgFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 1_500_000) {
      showStatus('err', t.bgImageTooLarge);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (isSafeImageUrl(result)) {
        onUpdateSettings({ newTabBackground: 'image', newTabBackgroundImage: result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === 'string' ? reader.result : '';
      const res = onImportBundle(raw);
      showStatus(res.ok ? 'ok' : 'err', res.ok ? t.importSuccess : t.importError);
    };
    reader.readAsText(file);
  };

  const toolbarLabels: { key: keyof ToolbarItemsConfig; label: string }[] = [
    { key: 'splitView', label: t.splitView },
    { key: 'commandPalette', label: t.commandPalette },
    { key: 'downloads', label: t.downloads },
    { key: 'bookmarks', label: t.bookmarks },
    { key: 'history', label: t.history },
  ];

  const menuLabels: { key: keyof MenuItemsConfig; label: string }[] = [
    { key: 'newTab', label: t.newTab },
    { key: 'reload', label: t.reload },
    { key: 'commandPalette', label: t.commandPalette },
    { key: 'findInPage', label: t.findInPage },
    { key: 'splitView', label: t.splitView },
    { key: 'sleepInactive', label: t.sleepInactiveTabs },
    { key: 'tabLayout', label: `${t.horizontalTabs} / ${t.verticalTabs}` },
    { key: 'zoom', label: t.zoom },
    { key: 'bookmarks', label: t.bookmarks },
    { key: 'history', label: t.history },
    { key: 'downloads', label: t.downloads },
  ];

  const permissionRows: { key: PermissionKey; label: string; icon: React.ReactNode }[] = [
    { key: 'camera', label: t.permCamera, icon: <Camera className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} /> },
    { key: 'microphone', label: t.permMicrophone, icon: <Mic className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} /> },
    { key: 'notifications', label: t.permNotifications, icon: <Bell className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} /> },
  ];

  return (
    <section
      data-testid="settings-page"
      data-tab-id={tabId}
      aria-label={t.settingsTitle}
      style={style}
      onMouseDown={() => onFocusPane?.()}
      className="ecs-scroll absolute z-[15] flex flex-col overflow-y-auto bg-[var(--bg-canvas)] text-[var(--text-primary)]"
    >
      <div
        style={zoom !== 100 ? { zoom: zoom / 100 } : undefined}
        className={`relative z-10 mx-auto flex w-full flex-1 flex-col ${
          compact ? 'max-w-[600px] px-4 py-6' : 'max-w-[980px] px-6 py-8'
        }`}
      >
        {/* Clean minimalist header */}
        <header className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <h1 className="text-[20px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
              {t.settingsTitle}
            </h1>
            <p className="mt-1 text-[13px] text-[var(--text-muted)]">{t.settingsSubtitle}</p>
          </div>
          {statusMsg && (
            <div
              role="status"
              data-testid="settings-status"
              className={`rounded-[7px] border px-3 py-1.5 text-[12px] font-medium ${
                statusMsg.kind === 'ok'
                  ? 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  : 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              }`}
            >
              {statusMsg.text}
            </div>
          )}
        </header>

        {/* Layout */}
        <div className={`flex flex-1 items-start gap-6 ${compact ? 'flex-col' : 'flex-col md:flex-row'}`}>
          {/* Category sidebar */}
          <nav
            aria-label={t.settingsTitle}
            className={`flex shrink-0 gap-0.5 ${
              compact
                ? 'flex-wrap'
                : 'flex-wrap md:w-[216px] md:flex-col'
            }`}
          >
            {navItems.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`settings-nav-${item.id}`}
                  onClick={() => setSection(item.id)}
                  className={`ecs-btn-anim flex items-center gap-2.5 rounded-[7px] px-3 py-2 text-left text-[13px] ${
                    active
                      ? 'bg-[var(--bg-surface)] font-medium text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className={active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}>
                    {item.icon}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {item.badge && (
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Main section card */}
          <div className="min-w-0 flex-1 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            {section === 'performance' && (
              <div>
                <h2 className="mb-2 text-[14px] font-semibold text-[var(--text-primary)]">
                  {t.sectionPerformance}
                </h2>
                <SettingRow title={t.reduceMotionTitle} description={t.reduceMotionDesc}>
                  <ToggleSwitch
                    checked={settings.reduceMotion}
                    label={t.reduceMotionTitle}
                    testId="toggle-reduce-motion"
                    onChange={(next) => onUpdateSettings({ reduceMotion: next })}
                  />
                </SettingRow>
                <SettingRow title={t.crtEffectsTitle} description={t.crtEffectsDesc}>
                  <ToggleSwitch
                    checked={settings.crtEffects}
                    label={t.crtEffectsTitle}
                    testId="toggle-crt-effects"
                    onChange={(next) => onUpdateSettings({ crtEffects: next })}
                  />
                </SettingRow>
                <SettingRow title={t.autoSleepTitle} description={t.autoSleepDesc}>
                  {([0, 15, 30, 60] as AutoSleepMinutes[]).map((mins) => (
                    <SegmentButton
                      key={mins}
                      active={settings.autoSleepMinutes === mins}
                      onClick={() => onUpdateSettings({ autoSleepMinutes: mins })}
                    >
                      {mins === 0 ? t.autoSleepOff : t.autoSleepMinutes(mins)}
                    </SegmentButton>
                  ))}
                </SettingRow>
              </div>
            )}

            {section === 'appearance' && (
              <div>
                <h2 className="mb-3 text-[14px] font-semibold text-[var(--text-primary)]">
                  {t.sectionAppearance}
                </h2>

                <div className="mb-4 border-b border-[var(--border-subtle)] pb-4">
                  <div className="text-[13px] font-medium text-[var(--text-primary)]">{t.themeTitle}</div>
                  <div className="mt-0.5 text-[12px] text-[var(--text-muted)]">{t.themeDesc}</div>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {THEME_PRESETS.map((preset) => {
                      const active = settings.theme === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          data-testid={`theme-preset-${preset.id}`}
                          onClick={() =>
                            onUpdateSettings({ theme: preset.id, customAccent: null })
                          }
                          className={`ecs-btn-anim flex items-center justify-between gap-2 rounded-[8px] border p-2.5 text-left text-[13px] ${
                            active
                              ? 'border-[var(--border-strong)] bg-[var(--bg-hover)] font-medium text-[var(--text-primary)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              aria-hidden="true"
                              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] border border-[var(--border-subtle)]"
                              style={{ backgroundColor: preset.bgHex }}
                            >
                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: preset.accentHex }}
                              />
                            </span>
                            <span className="truncate">
                              {settings.locale === 'en' ? preset.nameEn : preset.nameRu}
                            </span>
                          </div>
                          {active && <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" strokeWidth={1.8} />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <SettingRow title={t.customAccentTitle} description={t.customAccentDesc}>
                  <input
                    type="color"
                    aria-label={t.customAccentTitle}
                    value={
                      settings.customAccent ??
                      THEME_PRESETS.find((p) => p.id === settings.theme)?.accentHex ??
                      '#D64545'
                    }
                    onChange={(e) => onUpdateSettings({ customAccent: e.target.value.toUpperCase() })}
                    className="h-[28px] w-[42px] cursor-pointer rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5"
                  />
                  {settings.customAccent && (
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({ customAccent: null })}
                      className="ecs-btn-anim rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[12px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                    >
                      {t.resetAccent}
                    </button>
                  )}
                </SettingRow>

                <SettingRow title={t.densityTitle} description={t.densityDesc}>
                  <SegmentButton
                    active={settings.density === 'normal'}
                    onClick={() => onUpdateSettings({ density: 'normal' })}
                  >
                    {t.densityNormal}
                  </SegmentButton>
                  <SegmentButton
                    active={settings.density === 'compact'}
                    onClick={() => onUpdateSettings({ density: 'compact' })}
                  >
                    {t.densityCompact}
                  </SegmentButton>
                </SettingRow>

                <SettingRow title={t.tabLayoutTitle} description={t.tabLayoutDesc}>
                  <SegmentButton
                    active={tabLayout === 'horizontal'}
                    onClick={() => onSetTabLayout('horizontal')}
                  >
                    {t.horizontalTabs}
                  </SegmentButton>
                  <SegmentButton
                    active={tabLayout === 'vertical'}
                    onClick={() => onSetTabLayout('vertical')}
                  >
                    {t.verticalTabs}
                  </SegmentButton>
                </SettingRow>

                <SettingRow title={t.defaultZoomTitle} description={t.defaultZoomDesc}>
                  <EcsSelect
                    ariaLabel={t.defaultZoomTitle}
                    testId="settings-default-zoom-select"
                    size="sm"
                    minWidthClassName="min-w-[96px]"
                    value={settings.defaultZoom}
                    options={ZOOM_LEVELS.map((lvl) => ({ value: lvl, label: `${lvl}%` }))}
                    onChange={(nextZoom) => onUpdateSettings({ defaultZoom: nextZoom })}
                  />
                  <button
                    type="button"
                    onClick={() => onApplyZoomAllTabs(settings.defaultZoom)}
                    className="ecs-btn-anim rounded-[7px] bg-[var(--bg-hover)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)] hover:bg-[var(--accent)] hover:text-white"
                  >
                    {t.applyZoomAllTabs}
                  </button>
                </SettingRow>
              </div>
            )}

            {section === 'locale' && (
              <div>
                <h2 className="mb-2 text-[14px] font-semibold text-[var(--text-primary)]">
                  {t.sectionLocale}
                </h2>
                <SettingRow title={t.localeTitle} description={t.localeDesc}>
                  <SegmentButton
                    active={settings.locale === 'ru'}
                    testId="locale-btn-ru"
                    onClick={() => onUpdateSettings({ locale: 'ru' })}
                  >
                    Русский (RU)
                  </SegmentButton>
                  <SegmentButton
                    active={settings.locale === 'en'}
                    testId="locale-btn-en"
                    onClick={() => onUpdateSettings({ locale: 'en' })}
                  >
                    English (EN)
                  </SegmentButton>
                </SettingRow>
                <SettingRow title={t.clockFormatTitle} description={t.clockFormatDesc}>
                  <SegmentButton
                    active={settings.clockFormat === '24h'}
                    onClick={() => onUpdateSettings({ clockFormat: '24h' })}
                  >
                    24h
                  </SegmentButton>
                  <SegmentButton
                    active={settings.clockFormat === '12h'}
                    onClick={() => onUpdateSettings({ clockFormat: '12h' })}
                  >
                    12h
                  </SegmentButton>
                </SettingRow>
              </div>
            )}

            {section === 'newtab' && (
              <div>
                <h2 className="mb-2 text-[14px] font-semibold text-[var(--text-primary)]">
                  {t.sectionNewTab}
                </h2>
                <SettingRow title={t.newTabTargetTitle} description={t.newTabTargetDesc}>
                  <SegmentButton
                    active={settings.newTabTarget === 'ecs'}
                    onClick={() => onUpdateSettings({ newTabTarget: 'ecs' })}
                  >
                    {t.newTabTargetEcs}
                  </SegmentButton>
                  <SegmentButton
                    active={settings.newTabTarget === 'blank'}
                    onClick={() => onUpdateSettings({ newTabTarget: 'blank' })}
                  >
                    {t.newTabTargetBlank}
                  </SegmentButton>
                  <SegmentButton
                    active={settings.newTabTarget === 'custom'}
                    onClick={() => onUpdateSettings({ newTabTarget: 'custom' })}
                  >
                    {t.newTabTargetCustom}
                  </SegmentButton>
                </SettingRow>

                {settings.newTabTarget === 'custom' && (
                  <div className="mb-3 flex gap-2 border-b border-[var(--border-subtle)] pb-3.5">
                    <input
                      type="text"
                      value={customUrlDraft}
                      onChange={(e) => setCustomUrlDraft(e.target.value)}
                      placeholder={t.customUrlPlaceholder}
                      aria-label={t.newTabTargetCustom}
                      className="ecs-bare-input min-w-0 flex-1 rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-[12.5px] text-[var(--text-primary)] focus:border-[var(--border-strong)]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (isSafeHttpUrl(customUrlDraft)) {
                          onUpdateSettings({ newTabCustomUrl: customUrlDraft.trim() });
                          showStatus('ok', t.save);
                        } else {
                          showStatus('err', t.engineErrorUrl);
                        }
                      }}
                      className="ecs-btn-anim rounded-[7px] bg-[var(--bg-hover)] px-3.5 py-1.5 text-[12.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--accent)] hover:text-white"
                    >
                      {t.save}
                    </button>
                  </div>
                )}

                <div className="border-b border-[var(--border-subtle)] py-3.5">
                  <div className="mb-2.5 text-[13px] font-medium text-[var(--text-primary)]">
                    {t.newTabBlocksTitle}
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="flex items-center justify-between rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-[13px]">
                      <span>{t.showClock}</span>
                      <ToggleSwitch
                        checked={settings.newTabShowClock}
                        label={t.showClock}
                        onChange={(v) => onUpdateSettings({ newTabShowClock: v })}
                      />
                    </div>
                    <div className="flex items-center justify-between rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-[13px]">
                      <span>{t.showLogo}</span>
                      <ToggleSwitch
                        checked={settings.newTabShowLogo}
                        label={t.showLogo}
                        onChange={(v) => onUpdateSettings({ newTabShowLogo: v })}
                      />
                    </div>
                    <div className="flex items-center justify-between rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-[13px]">
                      <span>{t.showShortcuts}</span>
                      <ToggleSwitch
                        checked={settings.newTabShowShortcuts}
                        label={t.showShortcuts}
                        onChange={(v) => onUpdateSettings({ newTabShowShortcuts: v })}
                      />
                    </div>
                    <div className="flex items-center justify-between rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-[13px]">
                      <span>{t.showFooter}</span>
                      <ToggleSwitch
                        checked={settings.newTabShowFooter}
                        label={t.showFooter}
                        onChange={(v) => onUpdateSettings({ newTabShowFooter: v })}
                      />
                    </div>
                  </div>
                </div>

                <SettingRow title={t.shortcutsLimitTitle}>
                  {([4, 8, 11, 16] as NewTabShortcutsLimit[]).map((n) => (
                    <SegmentButton
                      key={n}
                      active={settings.newTabShortcutsLimit === n}
                      onClick={() => onUpdateSettings({ newTabShortcutsLimit: n })}
                    >
                      {n}
                    </SegmentButton>
                  ))}
                </SettingRow>

                <SettingRow title={t.shortcutsSourceTitle}>
                  <SegmentButton
                    active={settings.newTabShortcutsSource === 'both'}
                    onClick={() => onUpdateSettings({ newTabShortcutsSource: 'both' })}
                  >
                    {t.sourceBoth}
                  </SegmentButton>
                  <SegmentButton
                    active={settings.newTabShortcutsSource === 'bookmarks'}
                    onClick={() => onUpdateSettings({ newTabShortcutsSource: 'bookmarks' })}
                  >
                    {t.sourceBookmarks}
                  </SegmentButton>
                  <SegmentButton
                    active={settings.newTabShortcutsSource === 'history'}
                    onClick={() => onUpdateSettings({ newTabShortcutsSource: 'history' })}
                  >
                    {t.sourceHistory}
                  </SegmentButton>
                </SettingRow>

                <SettingRow title={t.newTabBgTitle}>
                  <SegmentButton
                    active={settings.newTabBackground === 'gradient'}
                    onClick={() => onUpdateSettings({ newTabBackground: 'gradient' })}
                  >
                    {t.bgGradient}
                  </SegmentButton>
                  <SegmentButton
                    active={settings.newTabBackground === 'solid'}
                    onClick={() => onUpdateSettings({ newTabBackground: 'solid' })}
                  >
                    {t.bgSolid}
                  </SegmentButton>
                  <SegmentButton
                    active={settings.newTabBackground === 'image'}
                    onClick={() => onUpdateSettings({ newTabBackground: 'image' })}
                  >
                    {t.bgImage}
                  </SegmentButton>
                </SettingRow>

                {settings.newTabBackground === 'image' && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={bgImageUrlDraft}
                      onChange={(e) => setBgImageUrlDraft(e.target.value)}
                      placeholder="https://example.com/wallpaper.jpg"
                      aria-label={t.newTabBgTitle}
                      className="ecs-bare-input min-w-[200px] flex-1 rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-[12px] text-[var(--text-primary)] focus:border-[var(--border-strong)]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (isSafeImageUrl(bgImageUrlDraft)) {
                          onUpdateSettings({ newTabBackgroundImage: bgImageUrlDraft.trim() });
                        } else {
                          showStatus('err', t.engineErrorUrl);
                        }
                      }}
                      className="ecs-btn-anim rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[12px] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      {t.save}
                    </button>
                    <input
                      ref={bgFileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleBgFileUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => bgFileInputRef.current?.click()}
                      className="ecs-btn-anim flex items-center gap-1.5 rounded-[7px] bg-[var(--bg-hover)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)] hover:bg-[var(--accent)] hover:text-white"
                    >
                      <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {t.uploadBgImage}
                    </button>
                    {settings.newTabBackgroundImage && (
                      <button
                        type="button"
                        onClick={() => {
                          setBgImageUrlDraft('');
                          onUpdateSettings({
                            newTabBackground: 'gradient',
                            newTabBackgroundImage: '',
                          });
                        }}
                        className="ecs-btn-anim rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[12px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                      >
                        {t.clearBgImage}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {section === 'chrome' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
                    {t.toolbarButtonsTitle}
                  </h2>
                  <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                    {t.toolbarButtonsDesc}
                  </p>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {toolbarLabels.map((row) => (
                      <div
                        key={row.key}
                        className="flex items-center justify-between rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-[13px]"
                      >
                        <span>{row.label}</span>
                        <ToggleSwitch
                          checked={settings.toolbarItems[row.key]}
                          label={row.label}
                          testId={`toolbar-toggle-${row.key}`}
                          onChange={(v) => updateToolbarItem(row.key, v)}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
                    {t.menuItemsTitle}
                  </h2>
                  <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">{t.menuItemsDesc}</p>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {menuLabels.map((row) => (
                      <div
                        key={row.key}
                        className="flex items-center justify-between rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-[13px]"
                      >
                        <span className="truncate pr-2">{row.label}</span>
                        <ToggleSwitch
                          checked={settings.menuItems[row.key]}
                          label={row.label}
                          onChange={(v) => updateMenuItem(row.key, v)}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {section === 'privacy' && (
              <div className="space-y-6">
                <div>
                  <h2 className="mb-2 text-[14px] font-semibold text-[var(--text-primary)]">
                    {t.sectionSearchPrivacy}
                  </h2>

                  <SettingRow title={t.defaultSearchTitle}>
                    <EcsSelect
                      ariaLabel={t.defaultSearchTitle}
                      testId="settings-default-search-select"
                      minWidthClassName="min-w-[236px]"
                      value={searchEngineId}
                      options={allEngines.map((eng) => ({
                        value: eng.id,
                        label: `${eng.name} (${eng.domain})`,
                        icon: <SearchEngineIcon engineId={eng.id} className="h-3.5 w-3.5" />,
                      }))}
                      onChange={(nextId) => onSelectSearchEngine(nextId as SearchEngineId)}
                    />
                  </SettingRow>

                  {/* Custom search engines */}
                  <div className="border-b border-[var(--border-subtle)] py-3.5">
                    <div className="text-[13px] font-medium text-[var(--text-primary)]">
                      {t.customEnginesTitle}
                    </div>
                    <div className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                      {t.customEnginesDesc}
                    </div>
                    {settings.customSearchEngines.length > 0 && (
                      <div className="mt-2.5 space-y-1.5">
                        {settings.customSearchEngines.map((eng) => (
                          <div
                            key={eng.id}
                            className="flex items-center justify-between gap-2 rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-[12.5px]"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <SearchEngineIcon engineId={eng.id} className="h-3.5 w-3.5 shrink-0" />
                              <span className="font-medium text-[var(--text-primary)]">{eng.name}</span>
                              <span className="truncate font-mono text-[11.5px] text-[var(--text-muted)]">
                                {eng.searchUrlTemplate}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveCustomEngine(eng.id)}
                              aria-label={`${t.delete} ${eng.name}`}
                              className="ecs-btn-anim flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] text-[var(--text-muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <form onSubmit={handleAddCustomEngine} className="mt-2.5 flex flex-wrap gap-2">
                      <input
                        type="text"
                        value={engineNameDraft}
                        onChange={(e) => {
                          setEngineNameDraft(e.target.value);
                          setEngineError(null);
                        }}
                        placeholder={t.engineNamePlaceholder}
                        className="ecs-bare-input min-w-[150px] flex-1 rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[13px] text-[var(--text-primary)] focus:border-[var(--border-strong)]"
                      />
                      <input
                        type="text"
                        value={engineTemplateDraft}
                        onChange={(e) => {
                          setEngineTemplateDraft(e.target.value);
                          setEngineError(null);
                        }}
                        placeholder={t.engineTemplatePlaceholder}
                        className="ecs-bare-input min-w-[210px] flex-[2] rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-[12px] text-[var(--text-primary)] focus:border-[var(--border-strong)]"
                      />
                      <button
                        type="submit"
                        className="ecs-btn-anim flex items-center gap-1.5 rounded-[7px] bg-[var(--bg-hover)] px-3.5 py-1.5 text-[12.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--accent)] hover:text-white"
                      >
                        <Search className="h-3.5 w-3.5" strokeWidth={1.5} />
                        {t.add}
                      </button>
                    </form>
                    {engineError && (
                      <div role="alert" className="mt-1.5 text-[12px] text-[var(--accent)]">
                        {engineError}
                      </div>
                    )}
                  </div>

                  <SettingRow
                    title={t.openBookmarksNewTabTitle}
                    description={t.openBookmarksNewTabDesc}
                  >
                    <ToggleSwitch
                      checked={settings.openBookmarksInNewTab}
                      label={t.openBookmarksNewTabTitle}
                      onChange={(v) => onUpdateSettings({ openBookmarksInNewTab: v })}
                    />
                  </SettingRow>

                  <SettingRow
                    title={t.confirmCloseMultipleTitle}
                    description={t.confirmCloseMultipleDesc}
                  >
                    <ToggleSwitch
                      checked={settings.confirmCloseMultipleTabs}
                      label={t.confirmCloseMultipleTitle}
                      onChange={(v) => onUpdateSettings({ confirmCloseMultipleTabs: v })}
                    />
                  </SettingRow>
                </div>

                {/* Site permissions */}
                <div>
                  <h3 className="text-[13px] font-semibold text-[var(--text-primary)]">
                    {t.permissionsTitle}
                  </h3>
                  <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">{t.permissionsDesc}</p>
                  <div className="mt-2.5 space-y-2">
                    {permissionRows.map((row) => (
                      <div
                        key={row.key}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-[13px]"
                      >
                        <span className="flex items-center gap-2 text-[var(--text-primary)]">
                          {row.icon}
                          {row.label}
                        </span>
                        <div className="flex gap-1.5">
                          {(['allow', 'ask', 'block'] as PermissionValue[]).map((val) => (
                            <SegmentButton
                              key={val}
                              active={permissions[row.key] === val}
                              onClick={() => onUpdatePermission(row.key, val)}
                            >
                              {val === 'allow'
                                ? t.permAllow
                                : val === 'ask'
                                  ? t.permAsk
                                  : t.permBlock}
                            </SegmentButton>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Data, backup & reset */}
                <div className="border-t border-[var(--border-subtle)] pt-4">
                  <h3 className="text-[13px] font-semibold text-[var(--text-primary)]">
                    {t.dataTitle}
                  </h3>
                  <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                    {t.dataDesc} ({bookmarksCount} / {foldersCount} / {historyCount})
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onExportBundle();
                        showStatus('ok', t.exportDone);
                      }}
                      className="ecs-btn-anim flex items-center gap-1.5 rounded-[7px] bg-[var(--bg-hover)] px-3 py-1.5 text-[12.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--accent)] hover:text-white"
                    >
                      <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {t.exportJson}
                    </button>
                    <input
                      ref={importInputRef}
                      type="file"
                      accept=".json,application/json"
                      onChange={handleImportFile}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => importInputRef.current?.click()}
                      className="ecs-btn-anim flex items-center gap-1.5 rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[12.5px] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {t.importJson}
                    </button>
                    <button
                      type="button"
                      disabled={historyCount === 0}
                      onClick={onClearHistory}
                      className="ecs-btn-anim flex items-center gap-1.5 rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[12.5px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {t.clearHistory} ({historyCount})
                    </button>
                    <button
                      type="button"
                      disabled={downloadsCount === 0}
                      onClick={onClearDownloads}
                      className="ecs-btn-anim flex items-center gap-1.5 rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[12.5px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {t.clearDownloads} ({downloadsCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onResetSettings();
                        showStatus('ok', t.reset);
                      }}
                      className="ecs-btn-anim flex items-center gap-1.5 rounded-[7px] border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-1.5 text-[12.5px] font-medium text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {t.resetAllSettings}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {section === 'keybindings' && (() => {
              const q = kbQuery.trim().toLowerCase();
              const groupOrder: KeybindingGroup[] = ['wheel', 'tabs', 'navigation', 'tools'];

              const toggleKeybinding = (id: KeybindingActionId, enabled: boolean) => {
                onUpdateSettings({
                  keybindings: settings.keybindings.map((entry) =>
                    entry.id === id ? { ...entry, enabled } : entry,
                  ),
                });
              };

              const clearKeybinding = (id: KeybindingActionId) => {
                if (recordingId === id) {
                  setRecordingId(null);
                  setRecordingHint(null);
                }
                onUpdateSettings({
                  keybindings: settings.keybindings.map((entry) =>
                    entry.id === id ? { ...entry, combo: '' } : entry,
                  ),
                });
              };

              const resetOneKeybinding = (id: KeybindingActionId) => {
                const def = KEYBINDING_DEFINITIONS.find((d) => d.id === id);
                if (!def) return;
                if (recordingId === id) {
                  setRecordingId(null);
                  setRecordingHint(null);
                }
                onUpdateSettings({
                  keybindings: settings.keybindings.map((entry) =>
                    entry.id === id
                      ? { ...entry, combo: def.defaultCombo, enabled: def.defaultEnabled }
                      : entry,
                  ),
                });
              };

              const handleResetAllKeybindings = () => {
                setRecordingId(null);
                setRecordingHint(null);
                onUpdateSettings({
                  keybindings: DEFAULT_KEYBINDINGS.map((b) => ({ ...b })),
                });
                showStatus('ok', t.reset);
              };

              const visibleGroups = groupOrder
                .filter((grp) => kbGroupFilter === 'all' || kbGroupFilter === grp)
                .map((grp) => {
                  const defs = KEYBINDING_DEFINITIONS.filter((def) => {
                    if (def.group !== grp) return false;
                    if (!q) return true;
                    const entry = getKeybindingById(settings.keybindings, def.id);
                    const meta = t.keybindingActions[def.id];
                    const comboText = entry?.combo
                      ? `${entry.combo} ${formatComboDisplay(entry.combo, settings.locale)}`
                      : '';
                    return (
                      meta.title.toLowerCase().includes(q) ||
                      meta.desc.toLowerCase().includes(q) ||
                      comboText.toLowerCase().includes(q)
                    );
                  });
                  return { group: grp, defs };
                })
                .filter((item) => item.defs.length > 0);

              const hasAnyChange = KEYBINDING_DEFINITIONS.some((def) => {
                const entry = getKeybindingById(settings.keybindings, def.id);
                if (!entry) return false;
                return (
                  normalizeCombo(entry.combo) !== normalizeCombo(def.defaultCombo) ||
                  entry.enabled !== def.defaultEnabled
                );
              });

              return (
                <div data-testid="settings-keybindings-section">
                  <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-[200px] flex-1">
                      <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
                        {t.sectionKeybindings}
                      </h2>
                      <p className="mt-0.5 text-[12px] leading-snug text-[var(--text-muted)]">
                        {t.keybindingsDesc}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="keybindings-reset-all"
                      disabled={!hasAnyChange}
                      onClick={handleResetAllKeybindings}
                      className="ecs-btn-anim flex shrink-0 items-center gap-1.5 rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {t.keybindingsResetAll}
                    </button>
                  </div>

                  {/* Search & category filters */}
                  <div className="mb-4 flex flex-col gap-2.5 border-b border-[var(--border-subtle)] pb-3.5">
                    <div className="flex items-center gap-2 rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 focus-within:border-[var(--border-strong)]">
                      <Search className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                      <input
                        type="text"
                        value={kbQuery}
                        onChange={(e) => setKbQuery(e.target.value)}
                        placeholder={t.keybindingsSearchPlaceholder}
                        aria-label={t.keybindingsSearchPlaceholder}
                        data-testid="keybindings-search-input"
                        className="ecs-bare-input min-w-0 flex-1 bg-transparent text-[13px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
                      />
                      {kbQuery && (
                        <button
                          type="button"
                          onClick={() => setKbQuery('')}
                          aria-label={t.clear}
                          className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          <X className="h-3.5 w-3.5" strokeWidth={1.6} />
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <SegmentButton
                        active={kbGroupFilter === 'all'}
                        testId="keybindings-filter-all"
                        onClick={() => setKbGroupFilter('all')}
                      >
                        {t.keybindingsFilterAll}
                      </SegmentButton>
                      {groupOrder.map((grp) => (
                        <SegmentButton
                          key={grp}
                          active={kbGroupFilter === grp}
                          testId={`keybindings-filter-${grp}`}
                          onClick={() => setKbGroupFilter(grp)}
                        >
                          {t.keybindingsGroups[grp]}
                        </SegmentButton>
                      ))}
                    </div>

                    <p className="text-[12px] leading-snug text-[var(--text-muted)]">
                      {t.keybindingsWheelHint}
                    </p>
                  </div>

                  {/* Grouped shortcut rows */}
                  {visibleGroups.length === 0 ? (
                    <div className="py-8 text-center text-[13px] text-[var(--text-muted)]">
                      {t.keybindingsNoMatches}
                    </div>
                  ) : (
                    <div className="space-y-5">
                      {visibleGroups.map(({ group, defs }) => (
                        <div key={group}>
                          <h3 className="mb-2 text-[12px] font-medium text-[var(--text-secondary)]">
                            {t.keybindingsGroups[group]}
                          </h3>
                          <div className="overflow-hidden rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                            {defs.map((def) => {
                              const entry = getKeybindingById(settings.keybindings, def.id) ?? {
                                id: def.id,
                                combo: def.defaultCombo,
                                enabled: def.defaultEnabled,
                              };
                              const meta = t.keybindingActions[def.id];
                              const isRecording = recordingId === def.id;
                              const isModified =
                                normalizeCombo(entry.combo) !== normalizeCombo(def.defaultCombo) ||
                                entry.enabled !== def.defaultEnabled;
                              const conflicts = entry.enabled
                                ? findConflictingBindings(settings.keybindings, def.id, entry.combo)
                                : [];
                              const formattedCombo = formatComboDisplay(entry.combo, settings.locale);

                              return (
                                <div
                                  key={def.id}
                                  data-testid={`keybinding-row-${def.id}`}
                                  data-enabled={entry.enabled ? 'true' : 'false'}
                                  className={`flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border-subtle)] px-3.5 py-2.5 last:border-b-0 ${
                                    !entry.enabled ? 'opacity-55' : ''
                                  }`}
                                >
                                  <div className="min-w-[180px] flex-1">
                                    <div className="text-[13px] font-medium text-[var(--text-primary)]">
                                      {meta.title}
                                    </div>
                                    <div className="mt-0.5 text-[12px] leading-snug text-[var(--text-muted)]">
                                      {meta.desc}
                                    </div>
                                    {isRecording && (
                                      <div className="mt-1 text-[12px] text-[var(--accent)]">
                                        {recordingHint ?? t.keybindingsCancelHint}
                                      </div>
                                    )}
                                    {!isRecording && conflicts.length > 0 && (
                                      <div
                                        role="alert"
                                        data-testid={`keybinding-conflict-${def.id}`}
                                        className="mt-1 flex items-center gap-1.5 text-[12px] text-[var(--accent)]"
                                      >
                                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
                                        <span>
                                          {t.keybindingsConflictWith(
                                            conflicts
                                              .map((c) => t.keybindingActions[c.id].title)
                                              .join(', '),
                                          )}
                                        </span>
                                      </div>
                                    )}
                                  </div>

                                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                                    <button
                                      type="button"
                                      data-testid={`keybinding-record-${def.id}`}
                                      aria-pressed={isRecording}
                                      aria-label={`${meta.title}: ${
                                        isRecording
                                          ? def.kind === 'wheel'
                                            ? t.keybindingsRecordWheelPrompt
                                            : t.keybindingsRecordPrompt
                                          : formattedCombo || t.keybindingsUnbound
                                      }`}
                                      onClick={() => {
                                        if (isRecording) {
                                          setRecordingId(null);
                                          setRecordingHint(null);
                                        } else {
                                          setRecordingId(def.id);
                                          setRecordingHint(null);
                                        }
                                      }}
                                      className={`ecs-btn-anim min-w-[116px] rounded-[6px] border px-2.5 py-1 text-center font-mono text-[11.5px] font-medium ${
                                        isRecording
                                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                                          : entry.combo
                                            ? 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                                      }`}
                                    >
                                      {isRecording
                                        ? def.kind === 'wheel'
                                          ? t.keybindingsRecordWheelPrompt
                                          : t.keybindingsRecordPrompt
                                        : formattedCombo || t.keybindingsUnbound}
                                    </button>

                                    {entry.combo && (
                                      <button
                                        type="button"
                                        data-testid={`keybinding-clear-${def.id}`}
                                        onClick={() => clearKeybinding(def.id)}
                                        aria-label={`${t.keybindingsClearBtn} ${meta.title}`}
                                        title={t.keybindingsClearBtn}
                                        className="ecs-btn-anim flex h-[26px] w-[26px] items-center justify-center rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                                      >
                                        <X className="h-3.5 w-3.5" strokeWidth={1.6} />
                                      </button>
                                    )}

                                    {isModified && (
                                      <button
                                        type="button"
                                        data-testid={`keybinding-reset-${def.id}`}
                                        onClick={() => resetOneKeybinding(def.id)}
                                        aria-label={`${t.reset} ${meta.title}`}
                                        title={t.reset}
                                        className="ecs-btn-anim flex h-[26px] w-[26px] items-center justify-center rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                                      >
                                        <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                                      </button>
                                    )}

                                    <ToggleSwitch
                                      checked={entry.enabled}
                                      label={meta.title}
                                      testId={`keybinding-toggle-${def.id}`}
                                      onChange={(next) => toggleKeybinding(def.id, next)}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            {section === 'updates' && (() => {
              const lastCheckedText = formatLastChecked(updateState.lastCheckedAt, settings.locale);
              const speedText = formatTransferSpeed(updateState.bytesPerSecond);
              const isBusy =
                updateState.status === 'checking' || updateState.status === 'downloading';
              const showProgress =
                updateState.status === 'downloading' || updateState.status === 'downloaded';

              const statusText = (() => {
                switch (updateState.status) {
                  case 'checking':
                    return t.updateStatusChecking;
                  case 'available':
                    return t.updateStatusAvailable(updateState.availableVersion ?? '');
                  case 'downloading':
                    return t.updateStatusDownloading(updateState.progress);
                  case 'downloaded':
                    return t.updateStatusDownloaded(updateState.availableVersion ?? '');
                  case 'up-to-date':
                    return t.updateStatusUpToDate;
                  case 'error':
                    return updateState.error
                      ? `${t.updateStatusError}: ${updateState.error}`
                      : t.updateStatusError;
                  case 'unavailable':
                    return t.updateStatusUnavailable;
                  default:
                    return t.updateStatusIdle;
                }
              })();

              return (
                <div data-testid="settings-updates-section">
                  <h2 className="mb-3 text-[14px] font-semibold text-[var(--text-primary)]">
                    {t.sectionUpdates}
                  </h2>

                  {/* Status + progress card */}
                  <div className="mb-4 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-[220px] flex-1 items-start gap-2.5">
                        {updateState.status === 'error' ? (
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.6} />
                        ) : updateState.status === 'downloaded' ||
                          updateState.status === 'up-to-date' ? (
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.8} />
                        ) : (
                          <RefreshCw
                            className={`mt-0.5 h-4 w-4 shrink-0 text-[var(--text-secondary)] ${
                              updateState.status === 'checking' ? 'animate-spin' : ''
                            }`}
                            strokeWidth={1.5}
                          />
                        )}
                        <div className="min-w-0">
                          <div
                            data-testid="update-status-text"
                            className="text-[13px] font-medium text-[var(--text-primary)]"
                          >
                            {statusText}
                          </div>
                          {updateState.status === 'unavailable' && (
                            <p className="mt-1 text-[12px] leading-snug text-[var(--text-muted)]">
                              {t.updateDevHint}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {updateState.status === 'available' && updateState.availableVersion && (
                          <button
                            type="button"
                            data-testid="update-download-btn"
                            onClick={onDownloadUpdate}
                            className="ecs-btn-anim flex items-center gap-1.5 rounded-[7px] bg-[var(--accent)] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:opacity-90"
                          >
                            <Download className="h-3.5 w-3.5" strokeWidth={1.6} />
                            {t.updateDownloadAndInstall(updateState.availableVersion)}
                          </button>
                        )}
                        {updateState.status === 'downloaded' && (
                          <button
                            type="button"
                            data-testid="update-install-btn"
                            onClick={onInstallUpdate}
                            className="ecs-btn-anim flex items-center gap-1.5 rounded-[7px] bg-[var(--accent)] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:opacity-90"
                          >
                            <RotateCw className="h-3.5 w-3.5" strokeWidth={1.6} />
                            {t.updateRestartAndInstall}
                          </button>
                        )}
                        <button
                          type="button"
                          data-testid="update-check-btn"
                          disabled={!updateState.supported || isBusy}
                          onClick={onCheckUpdates}
                          className="ecs-btn-anim flex items-center gap-1.5 rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[12.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <RefreshCw
                            className={`h-3.5 w-3.5 ${
                              updateState.status === 'checking' ? 'animate-spin' : ''
                            }`}
                            strokeWidth={1.5}
                          />
                          {t.updateCheckNow}
                        </button>
                      </div>
                    </div>

                    {showProgress && (
                      <div className="mt-4">
                        <div className="mb-1.5 flex items-center justify-between gap-2 font-mono text-[11.5px] tabular-nums">
                          <span className="font-medium text-[var(--text-primary)]">{updateState.progress}%</span>
                          <span className="text-[var(--text-muted)]">
                            {updateState.totalBytes > 0
                              ? `${formatBytesCompact(updateState.transferredBytes)} / ${formatBytesCompact(updateState.totalBytes)}`
                              : formatBytesCompact(updateState.transferredBytes)}
                            {speedText ? ` · ${speedText}` : ''}
                          </span>
                        </div>
                        <div
                          role="progressbar"
                          aria-label={t.sectionUpdates}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={updateState.progress}
                          data-testid="update-progress-bar"
                          className="h-[6px] w-full overflow-hidden rounded-full bg-[var(--bg-hover)]"
                        >
                          <div
                            className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-200"
                            style={{ width: `${Math.max(0, Math.min(100, updateState.progress))}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Version & cadence rows */}
                  <SettingRow title={t.updateCurrentVersion}>
                    <span className="font-mono text-[12.5px] tabular-nums text-[var(--text-primary)]">
                      {updateState.currentVersion ? `v${updateState.currentVersion}` : '—'}
                    </span>
                  </SettingRow>

                  {updateState.availableVersion && (
                    <SettingRow title={t.updateAvailableVersion}>
                      <span className="font-mono text-[12.5px] font-medium tabular-nums text-[var(--accent)]">
                        v{updateState.availableVersion}
                      </span>
                    </SettingRow>
                  )}

                  <SettingRow title={t.updateIntervalLabel}>
                    <span className="text-[12.5px] text-[var(--text-secondary)]">
                      {t.updateIntervalValue}
                    </span>
                  </SettingRow>

                  <SettingRow title={t.updateLastChecked}>
                    <span className="font-mono text-[12px] tabular-nums text-[var(--text-secondary)]">
                      {lastCheckedText ?? t.updateNeverChecked}
                    </span>
                  </SettingRow>

                  <SettingRow title={t.updateAutoCheckTitle} description={t.updateAutoCheckDesc}>
                    <ToggleSwitch
                      checked={updateState.supported ? updateState.autoCheck : settings.autoCheckUpdates}
                      label={t.updateAutoCheckTitle}
                      testId="toggle-auto-check-updates"
                      onChange={onSetAutoCheckUpdates}
                    />
                  </SettingRow>

                  {updateState.releaseNotes && (
                    <div className="mt-4 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                      <div className="mb-1.5 text-[12px] font-medium text-[var(--text-secondary)]">
                        {t.updateReleaseNotes}
                      </div>
                      <pre className="whitespace-pre-wrap break-words font-mono text-[12px] leading-relaxed text-[var(--text-secondary)]">
                        {updateState.releaseNotes}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      </div>
    </section>
  );
}
