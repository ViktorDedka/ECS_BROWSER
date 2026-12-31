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
      className={`ecs-btn-anim relative flex h-[24px] w-[44px] shrink-0 items-center border p-[2px] ${
        checked
          ? 'justify-end border-[#B00203] bg-[#B00203]'
          : 'justify-start border-[#2A2522] bg-[#070606]'
      }`}
    >
      <span
        className={`h-[18px] w-[18px] transition-transform ${
          checked ? 'bg-[#F4ECDC]' : 'bg-[#8C8478]'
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
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(244,236,220,0.08)] py-3 last:border-b-0">
      <div className="min-w-[200px] flex-1">
        <div className="font-mono text-[12.5px] font-bold text-[#F4ECDC]">{title}</div>
        {description && (
          <div className="mt-0.5 font-mono text-[11px] leading-snug text-[#8C8478]">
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
      className={`ecs-btn-anim pixel-btn-sm border px-2.5 py-1 font-mono text-[11px] font-bold ${
        active
          ? 'border-[#B00203] bg-[#B00203] text-[#F4ECDC]'
          : 'border-[#2A2522] bg-[#070606] text-[#CFC6B4] hover:border-[#B00203] hover:text-[#F4ECDC]'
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
    { id: 'performance', label: t.sectionPerformance, icon: <Zap className="h-3.5 w-3.5 shrink-0" /> },
    { id: 'appearance', label: t.sectionAppearance, icon: <Palette className="h-3.5 w-3.5 shrink-0" /> },
    { id: 'locale', label: t.sectionLocale, icon: <Globe className="h-3.5 w-3.5 shrink-0" /> },
    { id: 'newtab', label: t.sectionNewTab, icon: <LayoutGrid className="h-3.5 w-3.5 shrink-0" /> },
    { id: 'chrome', label: t.sectionChrome, icon: <Sliders className="h-3.5 w-3.5 shrink-0" /> },
    { id: 'privacy', label: t.sectionSearchPrivacy, icon: <Shield className="h-3.5 w-3.5 shrink-0" /> },
    {
      id: 'keybindings',
      label: t.sectionKeybindings,
      icon: <Keyboard className="h-3.5 w-3.5 shrink-0" />,
    },
    {
      id: 'updates',
      label: t.sectionUpdates,
      icon: <RefreshCw className="h-3.5 w-3.5 shrink-0" />,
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
    { key: 'camera', label: t.permCamera, icon: <Camera className="h-3.5 w-3.5 text-[#8C8478]" /> },
    { key: 'microphone', label: t.permMicrophone, icon: <Mic className="h-3.5 w-3.5 text-[#8C8478]" /> },
    { key: 'notifications', label: t.permNotifications, icon: <Bell className="h-3.5 w-3.5 text-[#8C8478]" /> },
  ];

  return (
    <section
      data-testid="settings-page"
      data-tab-id={tabId}
      aria-label={t.settingsTitle}
      style={style}
      onMouseDown={() => onFocusPane?.()}
      className="crt-scanlines pixel-scroll absolute z-[15] flex flex-col overflow-y-auto bg-[#070606] text-[#F4ECDC]"
    >
      <div
        aria-hidden="true"
        data-testid="ecs-ambient-backdrop"
        className="pointer-events-none fixed inset-0"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 64% 48% at 50% 10%, color-mix(in srgb, var(--blood) 16%, transparent) 0%, transparent 72%)',
        }}
      />

      <div
        style={zoom !== 100 ? { zoom: zoom / 100 } : undefined}
        className={`relative z-10 mx-auto flex w-full flex-1 flex-col ${
          compact ? 'max-w-[600px] px-4 py-5' : 'max-w-[1040px] px-6 py-7'
        }`}
      >
        {/* Header */}
        <header className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-[rgba(244,236,220,0.12)] pb-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span
                className="font-pixel text-[14px] uppercase text-[#F4ECDC]"
                style={{ textShadow: '2px 2px 0 var(--blood)' }}
              >
                ECS
              </span>
              <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#8C8478]">
                ecs://settings
              </span>
            </div>
            <h1 className="mt-2 font-mono text-[20px] font-bold text-[#F4ECDC]">
              {t.settingsTitle}
            </h1>
            <p className="mt-0.5 font-mono text-[11.5px] text-[#8C8478]">{t.settingsSubtitle}</p>
          </div>
          {statusMsg && (
            <div
              role="status"
              data-testid="settings-status"
              className={`border px-3 py-1.5 font-mono text-[11px] font-bold ${
                statusMsg.kind === 'ok'
                  ? 'border-[#B00203] bg-[#0D0708] text-[#F4ECDC]'
                  : 'border-[#B00203] bg-[#B00203] text-[#F4ECDC]'
              }`}
            >
              {statusMsg.text}
            </div>
          )}
        </header>

        {/* Layout */}
        <div className={`flex flex-1 items-start gap-5 ${compact ? 'flex-col' : 'flex-col md:flex-row'}`}>
          {/* Category sidebar */}
          <nav
            aria-label={t.settingsTitle}
            className={`flex shrink-0 gap-1 ${
              compact
                ? 'flex-wrap'
                : 'flex-wrap md:w-[228px] md:flex-col'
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
                  className={`ecs-btn-anim flex items-center gap-2.5 border px-3 py-2 text-left font-mono text-[11.5px] ${
                    active
                      ? 'border-[#B00203] bg-[#B00203] font-bold text-[#F4ECDC]'
                      : 'border-[#2A2522] bg-[#0D0708] text-[#CFC6B4] hover:border-[#B00203] hover:text-[#F4ECDC]'
                  }`}
                >
                  {item.icon}
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {item.badge && (
                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 shrink-0 ${active ? 'bg-[#F4ECDC]' : 'bg-[#FF3B2F]'}`}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Main section card */}
          <div className="ecs-settings-card min-w-0 flex-1 border border-[#2A2522] bg-[#0D0708] p-5 shadow-[6px_6px_0_0_#6E0102]">
            {section === 'performance' && (
              <div>
                <h2 className="mb-2 font-mono text-[13px] font-bold uppercase tracking-[0.08em] text-[#FF3B2F]">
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
                <h2 className="mb-3 font-mono text-[13px] font-bold uppercase tracking-[0.08em] text-[#FF3B2F]">
                  {t.sectionAppearance}
                </h2>

                <div className="mb-4">
                  <div className="font-mono text-[12.5px] font-bold text-[#F4ECDC]">{t.themeTitle}</div>
                  <div className="mt-0.5 font-mono text-[11px] text-[#8C8478]">{t.themeDesc}</div>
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
                          className={`ecs-btn-anim flex items-center justify-between gap-2 border p-2.5 text-left font-mono text-[11.5px] ${
                            active
                              ? 'border-[#B00203] bg-[#1A1715] font-bold text-[#F4ECDC]'
                              : 'border-[#2A2522] bg-[#070606] text-[#CFC6B4] hover:border-[#B00203]'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              aria-hidden="true"
                              className="flex h-6 w-6 shrink-0 items-center justify-center border border-[rgba(244,236,220,0.2)]"
                              style={{ backgroundColor: preset.bgHex }}
                            >
                              <span
                                className="h-3 w-3"
                                style={{ backgroundColor: preset.accentHex }}
                              />
                            </span>
                            <span className="truncate">
                              {settings.locale === 'en' ? preset.nameEn : preset.nameRu}
                            </span>
                          </div>
                          {active && <Check className="h-3.5 w-3.5 shrink-0 text-[#FF3B2F]" />}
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
                      '#B00203'
                    }
                    onChange={(e) => onUpdateSettings({ customAccent: e.target.value.toUpperCase() })}
                    className="h-[28px] w-[42px] cursor-pointer border border-[#2A2522] bg-[#070606] p-0.5"
                  />
                  {settings.customAccent && (
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({ customAccent: null })}
                      className="ecs-btn-anim border border-[#2A2522] bg-[#070606] px-2.5 py-1 font-mono text-[11px] text-[#CFC6B4] hover:border-[#B00203] hover:text-[#F4ECDC]"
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
                    className="ecs-btn-anim pixel-btn-sm bg-[#F4ECDC] px-2.5 py-1 font-mono text-[11px] font-bold text-[#070606] hover:bg-[rgb(106,21,38)] hover:text-[#F4ECDC]"
                  >
                    {t.applyZoomAllTabs}
                  </button>
                </SettingRow>
              </div>
            )}

            {section === 'locale' && (
              <div>
                <h2 className="mb-2 font-mono text-[13px] font-bold uppercase tracking-[0.08em] text-[#FF3B2F]">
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
                <h2 className="mb-2 font-mono text-[13px] font-bold uppercase tracking-[0.08em] text-[#FF3B2F]">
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
                  <div className="mb-3 flex gap-2 border-b border-[rgba(244,236,220,0.08)] pb-3">
                    <input
                      type="text"
                      value={customUrlDraft}
                      onChange={(e) => setCustomUrlDraft(e.target.value)}
                      placeholder={t.customUrlPlaceholder}
                      aria-label={t.newTabTargetCustom}
                      className="ecs-bare-input min-w-0 flex-1 border border-[#2A2522] bg-[#070606] px-2.5 py-1.5 font-mono text-[12px] text-[#F4ECDC] focus:border-[#B00203]"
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
                      className="ecs-btn-anim pixel-btn-sm bg-[#F4ECDC] px-3 py-1.5 font-mono text-[11px] font-bold text-[#070606] hover:bg-[rgb(106,21,38)] hover:text-[#F4ECDC]"
                    >
                      {t.save}
                    </button>
                  </div>
                )}

                <div className="border-b border-[rgba(244,236,220,0.08)] py-3">
                  <div className="mb-2 font-mono text-[12.5px] font-bold text-[#F4ECDC]">
                    {t.newTabBlocksTitle}
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="flex items-center justify-between border border-[#2A2522] bg-[#070606] px-3 py-2 font-mono text-[11.5px]">
                      <span>{t.showClock}</span>
                      <ToggleSwitch
                        checked={settings.newTabShowClock}
                        label={t.showClock}
                        onChange={(v) => onUpdateSettings({ newTabShowClock: v })}
                      />
                    </div>
                    <div className="flex items-center justify-between border border-[#2A2522] bg-[#070606] px-3 py-2 font-mono text-[11.5px]">
                      <span>{t.showLogo}</span>
                      <ToggleSwitch
                        checked={settings.newTabShowLogo}
                        label={t.showLogo}
                        onChange={(v) => onUpdateSettings({ newTabShowLogo: v })}
                      />
                    </div>
                    <div className="flex items-center justify-between border border-[#2A2522] bg-[#070606] px-3 py-2 font-mono text-[11.5px]">
                      <span>{t.showShortcuts}</span>
                      <ToggleSwitch
                        checked={settings.newTabShowShortcuts}
                        label={t.showShortcuts}
                        onChange={(v) => onUpdateSettings({ newTabShowShortcuts: v })}
                      />
                    </div>
                    <div className="flex items-center justify-between border border-[#2A2522] bg-[#070606] px-3 py-2 font-mono text-[11.5px]">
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
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={bgImageUrlDraft}
                      onChange={(e) => setBgImageUrlDraft(e.target.value)}
                      placeholder="https://example.com/wallpaper.jpg"
                      aria-label={t.newTabBgTitle}
                      className="ecs-bare-input min-w-[200px] flex-1 border border-[#2A2522] bg-[#070606] px-2.5 py-1.5 font-mono text-[11.5px] text-[#F4ECDC] focus:border-[#B00203]"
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
                      className="ecs-btn-anim border border-[#2A2522] bg-[#1A1715] px-2.5 py-1.5 font-mono text-[11px] text-[#F4ECDC] hover:border-[#B00203]"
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
                      className="ecs-btn-anim pixel-btn-sm flex items-center gap-1.5 bg-[#F4ECDC] px-2.5 py-1.5 font-mono text-[11px] font-bold text-[#070606] hover:bg-[rgb(106,21,38)] hover:text-[#F4ECDC]"
                    >
                      <Upload className="h-3 w-3" />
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
                        className="ecs-btn-anim border border-[#2A2522] bg-[#070606] px-2.5 py-1.5 font-mono text-[11px] text-[#CFC6B4] hover:border-[#B00203]"
                      >
                        {t.clearBgImage}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {section === 'chrome' && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-mono text-[13px] font-bold uppercase tracking-[0.08em] text-[#FF3B2F]">
                    {t.toolbarButtonsTitle}
                  </h2>
                  <p className="mt-0.5 font-mono text-[11px] text-[#8C8478]">
                    {t.toolbarButtonsDesc}
                  </p>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {toolbarLabels.map((row) => (
                      <div
                        key={row.key}
                        className="flex items-center justify-between border border-[#2A2522] bg-[#070606] px-3 py-2 font-mono text-[11.5px]"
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
                  <h2 className="font-mono text-[13px] font-bold uppercase tracking-[0.08em] text-[#FF3B2F]">
                    {t.menuItemsTitle}
                  </h2>
                  <p className="mt-0.5 font-mono text-[11px] text-[#8C8478]">{t.menuItemsDesc}</p>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {menuLabels.map((row) => (
                      <div
                        key={row.key}
                        className="flex items-center justify-between border border-[#2A2522] bg-[#070606] px-3 py-2 font-mono text-[11.5px]"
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
              <div className="space-y-5">
                <div>
                  <h2 className="mb-2 font-mono text-[13px] font-bold uppercase tracking-[0.08em] text-[#FF3B2F]">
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
                  <div className="border-b border-[rgba(244,236,220,0.08)] py-3">
                    <div className="font-mono text-[12.5px] font-bold text-[#F4ECDC]">
                      {t.customEnginesTitle}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-[#8C8478]">
                      {t.customEnginesDesc}
                    </div>
                    {settings.customSearchEngines.length > 0 && (
                      <div className="mt-2 space-y-1.5">
                        {settings.customSearchEngines.map((eng) => (
                          <div
                            key={eng.id}
                            className="flex items-center justify-between gap-2 border border-[#2A2522] bg-[#070606] px-2.5 py-1.5 font-mono text-[11.5px]"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <SearchEngineIcon engineId={eng.id} className="h-3.5 w-3.5 shrink-0" />
                              <span className="font-bold text-[#F4ECDC]">{eng.name}</span>
                              <span className="truncate text-[10.5px] text-[#8C8478]">
                                {eng.searchUrlTemplate}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveCustomEngine(eng.id)}
                              aria-label={`${t.delete} ${eng.name}`}
                              className="ecs-btn-anim ecs-trash-wiggle flex h-6 w-6 shrink-0 items-center justify-center text-[#8C8478] hover:bg-[#B00203] hover:text-[#F4ECDC]"
                            >
                              <Trash2 className="h-3 w-3" />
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
                        className="ecs-bare-input min-w-[150px] flex-1 border border-[#2A2522] bg-[#070606] px-2.5 py-1.5 font-mono text-[11.5px] text-[#F4ECDC] focus:border-[#B00203]"
                      />
                      <input
                        type="text"
                        value={engineTemplateDraft}
                        onChange={(e) => {
                          setEngineTemplateDraft(e.target.value);
                          setEngineError(null);
                        }}
                        placeholder={t.engineTemplatePlaceholder}
                        className="ecs-bare-input min-w-[210px] flex-[2] border border-[#2A2522] bg-[#070606] px-2.5 py-1.5 font-mono text-[11.5px] text-[#F4ECDC] focus:border-[#B00203]"
                      />
                      <button
                        type="submit"
                        className="ecs-btn-anim pixel-btn-sm flex items-center gap-1.5 bg-[#F4ECDC] px-3 py-1.5 font-mono text-[11px] font-bold text-[#070606] hover:bg-[rgb(106,21,38)] hover:text-[#F4ECDC]"
                      >
                        <Search className="h-3 w-3" />
                        {t.add}
                      </button>
                    </form>
                    {engineError && (
                      <div role="alert" className="mt-1.5 font-mono text-[11px] text-[#FF3B2F]">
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
                  <h3 className="font-mono text-[12px] font-bold uppercase tracking-[0.08em] text-[#F4ECDC]">
                    {t.permissionsTitle}
                  </h3>
                  <p className="mt-0.5 font-mono text-[11px] text-[#8C8478]">{t.permissionsDesc}</p>
                  <div className="mt-2 space-y-1.5">
                    {permissionRows.map((row) => (
                      <div
                        key={row.key}
                        className="flex flex-wrap items-center justify-between gap-2 border border-[#2A2522] bg-[#070606] px-3 py-2 font-mono text-[11.5px]"
                      >
                        <span className="flex items-center gap-2 text-[#F4ECDC]">
                          {row.icon}
                          {row.label}
                        </span>
                        <div className="flex gap-1">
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
                <div className="border-t border-[rgba(244,236,220,0.08)] pt-4">
                  <h3 className="font-mono text-[12px] font-bold uppercase tracking-[0.08em] text-[#F4ECDC]">
                    {t.dataTitle}
                  </h3>
                  <p className="mt-0.5 font-mono text-[11px] text-[#8C8478]">
                    {t.dataDesc} ({bookmarksCount} / {foldersCount} / {historyCount})
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onExportBundle();
                        showStatus('ok', t.exportDone);
                      }}
                      className="ecs-btn-anim pixel-btn-sm flex items-center gap-1.5 bg-[#F4ECDC] px-3 py-1.5 font-mono text-[11px] font-bold text-[#070606] hover:bg-[rgb(106,21,38)] hover:text-[#F4ECDC]"
                    >
                      <Download className="h-3.5 w-3.5" />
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
                      className="ecs-btn-anim pixel-btn-sm flex items-center gap-1.5 border border-[#2A2522] bg-[#1A1715] px-3 py-1.5 font-mono text-[11px] font-bold text-[#F4ECDC] hover:border-[#B00203]"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      {t.importJson}
                    </button>
                    <button
                      type="button"
                      disabled={historyCount === 0}
                      onClick={onClearHistory}
                      className="ecs-btn-anim flex items-center gap-1.5 border border-[#2A2522] bg-[#070606] px-3 py-1.5 font-mono text-[11px] text-[#CFC6B4] hover:border-[#B00203] hover:text-[#F4ECDC] disabled:opacity-40"
                    >
                      <Trash2 className="h-3 w-3" />
                      {t.clearHistory} ({historyCount})
                    </button>
                    <button
                      type="button"
                      disabled={downloadsCount === 0}
                      onClick={onClearDownloads}
                      className="ecs-btn-anim flex items-center gap-1.5 border border-[#2A2522] bg-[#070606] px-3 py-1.5 font-mono text-[11px] text-[#CFC6B4] hover:border-[#B00203] hover:text-[#F4ECDC] disabled:opacity-40"
                    >
                      <Trash2 className="h-3 w-3" />
                      {t.clearDownloads} ({downloadsCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onResetSettings();
                        showStatus('ok', t.reset);
                      }}
                      className="ecs-btn-anim flex items-center gap-1.5 border border-[#B00203] bg-[#070606] px-3 py-1.5 font-mono text-[11px] font-bold text-[#FF3B2F] hover:bg-[#B00203] hover:text-[#F4ECDC]"
                    >
                      <RotateCcw className="h-3 w-3" />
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
                  <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-[200px] flex-1">
                      <h2 className="font-mono text-[13px] font-bold uppercase tracking-[0.08em] text-[#FF3B2F]">
                        {t.sectionKeybindings}
                      </h2>
                      <p className="mt-0.5 font-mono text-[11px] leading-snug text-[#8C8478]">
                        {t.keybindingsDesc}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="keybindings-reset-all"
                      disabled={!hasAnyChange}
                      onClick={handleResetAllKeybindings}
                      className="ecs-btn-anim flex shrink-0 items-center gap-1.5 border border-[#2A2522] bg-[#070606] px-2.5 py-1.5 font-mono text-[11px] font-bold text-[#CFC6B4] hover:border-[#B00203] hover:text-[#F4ECDC] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <RotateCcw className="h-3 w-3" />
                      {t.keybindingsResetAll}
                    </button>
                  </div>

                  {/* Search & category filters */}
                  <div className="mb-3 flex flex-col gap-2.5 border-b border-[rgba(244,236,220,0.08)] pb-3">
                    <div className="flex items-center gap-2 border border-[#2A2522] bg-[#070606] px-2.5 py-1.5 focus-within:border-[#B00203]">
                      <Search className="h-3.5 w-3.5 shrink-0 text-[#8C8478]" />
                      <input
                        type="text"
                        value={kbQuery}
                        onChange={(e) => setKbQuery(e.target.value)}
                        placeholder={t.keybindingsSearchPlaceholder}
                        aria-label={t.keybindingsSearchPlaceholder}
                        data-testid="keybindings-search-input"
                        className="ecs-bare-input min-w-0 flex-1 bg-transparent font-mono text-[12px] text-[#F4ECDC] outline-none placeholder:text-[#8C8478]"
                      />
                      {kbQuery && (
                        <button
                          type="button"
                          onClick={() => setKbQuery('')}
                          aria-label={t.clear}
                          className="text-[#8C8478] hover:text-[#F4ECDC]"
                        >
                          <X className="h-3.5 w-3.5" />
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

                    <p className="font-mono text-[10.5px] leading-snug text-[#8C8478]">
                      {t.keybindingsWheelHint}
                    </p>
                  </div>

                  {/* Grouped shortcut rows */}
                  {visibleGroups.length === 0 ? (
                    <div className="py-8 text-center font-mono text-[12px] text-[#8C8478]">
                      {t.keybindingsNoMatches}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {visibleGroups.map(({ group, defs }) => (
                        <div key={group}>
                          <h3 className="mb-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#8C8478]">
                            {t.keybindingsGroups[group]}
                          </h3>
                          <div className="border border-[#2A2522] bg-[#070606]">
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
                                  className={`flex flex-wrap items-center justify-between gap-2.5 border-b border-[rgba(244,236,220,0.08)] px-3 py-2.5 last:border-b-0 ${
                                    !entry.enabled ? 'opacity-60' : ''
                                  }`}
                                >
                                  <div className="min-w-[180px] flex-1">
                                    <div className="font-mono text-[12px] font-bold text-[#F4ECDC]">
                                      {meta.title}
                                    </div>
                                    <div className="mt-0.5 font-mono text-[10.5px] leading-snug text-[#8C8478]">
                                      {meta.desc}
                                    </div>
                                    {isRecording && (
                                      <div className="mt-1 font-mono text-[10.5px] text-[#FF3B2F]">
                                        {recordingHint ?? t.keybindingsCancelHint}
                                      </div>
                                    )}
                                    {!isRecording && conflicts.length > 0 && (
                                      <div
                                        role="alert"
                                        data-testid={`keybinding-conflict-${def.id}`}
                                        className="mt-1 flex items-center gap-1.5 font-mono text-[10.5px] text-[#FF3B2F]"
                                      >
                                        <AlertTriangle className="h-3 w-3 shrink-0" />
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
                                      className={`ecs-btn-anim min-w-[116px] border px-2.5 py-1 text-center font-mono text-[11px] font-bold ${
                                        isRecording
                                          ? 'border-[#FF3B2F] bg-[#B00203] text-[#F4ECDC]'
                                          : entry.combo
                                            ? 'border-[#2A2522] bg-[#0D0708] text-[#F4ECDC] hover:border-[#B00203]'
                                            : 'border-[#2A2522] bg-[#0D0708] text-[#8C8478] hover:border-[#B00203] hover:text-[#F4ECDC]'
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
                                        className="ecs-btn-anim flex h-[26px] w-[26px] items-center justify-center border border-[#2A2522] bg-[#0D0708] text-[#8C8478] hover:border-[#B00203] hover:text-[#F4ECDC]"
                                      >
                                        <X className="h-3 w-3" />
                                      </button>
                                    )}

                                    {isModified && (
                                      <button
                                        type="button"
                                        data-testid={`keybinding-reset-${def.id}`}
                                        onClick={() => resetOneKeybinding(def.id)}
                                        aria-label={`${t.reset} ${meta.title}`}
                                        title={t.reset}
                                        className="ecs-btn-anim flex h-[26px] w-[26px] items-center justify-center border border-[#2A2522] bg-[#0D0708] text-[#CFC6B4] hover:border-[#B00203] hover:text-[#F4ECDC]"
                                      >
                                        <RotateCcw className="h-3 w-3" />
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
                  <h2 className="mb-3 font-mono text-[13px] font-bold uppercase tracking-[0.08em] text-[#FF3B2F]">
                    {t.sectionUpdates}
                  </h2>

                  {/* Status + progress card */}
                  <div className="mb-4 border border-[#2A2522] bg-[#070606] p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-[220px] flex-1 items-start gap-2.5">
                        {updateState.status === 'error' ? (
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF3B2F]" />
                        ) : updateState.status === 'downloaded' ||
                          updateState.status === 'up-to-date' ? (
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#FF3B2F]" />
                        ) : (
                          <RefreshCw
                            className={`mt-0.5 h-4 w-4 shrink-0 text-[#FF3B2F] ${
                              updateState.status === 'checking' ? 'animate-spin' : ''
                            }`}
                          />
                        )}
                        <div className="min-w-0">
                          <div
                            data-testid="update-status-text"
                            className="font-mono text-[12.5px] font-bold text-[#F4ECDC]"
                          >
                            {statusText}
                          </div>
                          {updateState.status === 'unavailable' && (
                            <p className="mt-1 font-mono text-[11px] leading-snug text-[#8C8478]">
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
                            className="ecs-btn-anim pixel-btn-sm flex items-center gap-1.5 bg-[#B00203] px-3 py-1.5 font-mono text-[11px] font-bold text-[#F4ECDC] hover:bg-[#F4ECDC] hover:text-[#070606]"
                          >
                            <Download className="h-3.5 w-3.5" />
                            {t.updateDownloadAndInstall(updateState.availableVersion)}
                          </button>
                        )}
                        {updateState.status === 'downloaded' && (
                          <button
                            type="button"
                            data-testid="update-install-btn"
                            onClick={onInstallUpdate}
                            className="ecs-btn-anim pixel-btn-sm flex items-center gap-1.5 bg-[#F4ECDC] px-3 py-1.5 font-mono text-[11px] font-bold text-[#070606] hover:bg-[#B00203] hover:text-[#F4ECDC]"
                          >
                            <RotateCw className="h-3.5 w-3.5" />
                            {t.updateRestartAndInstall}
                          </button>
                        )}
                        <button
                          type="button"
                          data-testid="update-check-btn"
                          disabled={!updateState.supported || isBusy}
                          onClick={onCheckUpdates}
                          className="ecs-btn-anim pixel-btn-sm flex items-center gap-1.5 border border-[#2A2522] bg-[#1A1715] px-3 py-1.5 font-mono text-[11px] font-bold text-[#F4ECDC] hover:border-[#B00203] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <RefreshCw
                            className={`h-3 w-3 ${
                              updateState.status === 'checking' ? 'animate-spin' : ''
                            }`}
                          />
                          {t.updateCheckNow}
                        </button>
                      </div>
                    </div>

                    {showProgress && (
                      <div className="mt-4">
                        <div className="mb-1.5 flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
                          <span className="font-bold text-[#F4ECDC]">{updateState.progress}%</span>
                          <span className="text-[#8C8478]">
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
                          className="h-[14px] w-full overflow-hidden border border-[#2A2522] bg-[#0D0708] p-[2px]"
                        >
                          <div
                            className="h-full bg-[#B00203] transition-[width] duration-200"
                            style={{ width: `${Math.max(0, Math.min(100, updateState.progress))}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Version & cadence rows */}
                  <SettingRow title={t.updateCurrentVersion}>
                    <span className="font-mono text-[12px] font-bold tabular-nums text-[#F4ECDC]">
                      {updateState.currentVersion ? `v${updateState.currentVersion}` : '—'}
                    </span>
                  </SettingRow>

                  {updateState.availableVersion && (
                    <SettingRow title={t.updateAvailableVersion}>
                      <span className="font-mono text-[12px] font-bold tabular-nums text-[#FF3B2F]">
                        v{updateState.availableVersion}
                      </span>
                    </SettingRow>
                  )}

                  <SettingRow title={t.updateIntervalLabel}>
                    <span className="font-mono text-[11.5px] text-[#CFC6B4]">
                      {t.updateIntervalValue}
                    </span>
                  </SettingRow>

                  <SettingRow title={t.updateLastChecked}>
                    <span className="font-mono text-[11.5px] tabular-nums text-[#CFC6B4]">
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
                    <div className="mt-4 border border-[#2A2522] bg-[#070606] p-3.5">
                      <div className="mb-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#8C8478]">
                        {t.updateReleaseNotes}
                      </div>
                      <pre className="whitespace-pre-wrap break-words font-mono text-[11.5px] leading-relaxed text-[#CFC6B4]">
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
