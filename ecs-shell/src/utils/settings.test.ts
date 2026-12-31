import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_BROWSER_SETTINGS,
  createExportBundle,
  deriveAccentPalette,
  isSafeHttpUrl,
  isSafeImageUrl,
  isValidHexColor,
  parseImportBundle,
  sanitizeBrowserSettings,
  validateCustomSearchEngine,
} from './settings.ts';
import {
  SETTINGS_URL,
  buildNewTabShortcuts,
  buildSearchUrl,
  isInternalUrl,
  isNewTabUrl,
  isSettingsUrl,
  normalizeNavigationInput,
  parseUrlParts,
} from './browserState.ts';

describe('browser settings & validation', () => {
  it('recognizes ecs://settings as an internal non-newtab route', () => {
    assert.equal(isSettingsUrl(SETTINGS_URL), true);
    assert.equal(isInternalUrl(SETTINGS_URL), true);
    assert.equal(isNewTabUrl(SETTINGS_URL), false);
    assert.deepEqual(parseUrlParts(SETTINGS_URL), {
      protocol: 'ecs://',
      host: 'settings',
      rest: '',
      security: 'internal',
    });
    assert.equal(normalizeNavigationInput('ecs://settings').url, SETTINGS_URL);
  });

  it('sanitizes invalid settings safely back to defaults', () => {
    const clean = sanitizeBrowserSettings({
      theme: 'bogus',
      customAccent: 'javascript:alert(1)',
      autoSleepMinutes: 999,
      defaultZoom: 317,
      newTabCustomUrl: 'javascript:void(0)',
      newTabBackgroundImage: 'http://insecure.example/bg.png',
      locale: 'en',
      reduceMotion: true,
      crtEffects: false,
      density: 'compact',
      toolbarItems: { splitView: false },
    });
    assert.equal(clean.theme, DEFAULT_BROWSER_SETTINGS.theme);
    assert.equal(clean.customAccent, null);
    assert.equal(clean.autoSleepMinutes, 0);
    assert.equal(clean.defaultZoom, 100);
    assert.equal(clean.newTabCustomUrl, '');
    assert.equal(clean.newTabBackgroundImage, '');
    assert.equal(clean.locale, 'en');
    assert.equal(clean.reduceMotion, true);
    assert.equal(clean.crtEffects, false);
    assert.equal(clean.density, 'compact');
    assert.equal(clean.toolbarItems.splitView, false);
    assert.equal(clean.toolbarItems.bookmarks, true);
  });

  it('validates custom search engines and routes queries through them', () => {
    assert.equal(validateCustomSearchEngine('', 'https://a.com/?q={q}').error, 'name_required');
    assert.equal(validateCustomSearchEngine('NoQ', 'https://a.com/?s=').error, 'placeholder_required');
    assert.equal(validateCustomSearchEngine('Bad', 'javascript:{q}').error, 'invalid_url');

    const ok = validateCustomSearchEngine('Habr', 'https://habr.com/ru/search/?q={q}');
    assert.ok(ok.option);
    assert.equal(ok.option.domain, 'habr.com');

    const url = buildSearchUrl('electron tabs', ok.option.id, [ok.option]);
    assert.equal(url, 'https://habr.com/ru/search/?q=electron%20tabs');
  });

  it('filters new tab shortcuts by source', () => {
    const bms = [
      { id: 'b1', title: 'BM', url: 'https://bm.example', favicon: 'globe' as const },
    ];
    const hist = [
      { url: 'https://hist.example', title: 'H', favicon: 'globe' as const, timestamp: 10 },
    ];
    assert.equal(buildNewTabShortcuts(bms, hist, 10, 'bookmarks').length, 1);
    assert.equal(buildNewTabShortcuts(bms, hist, 10, 'bookmarks')[0].kind, 'bookmark');
    assert.equal(buildNewTabShortcuts(bms, hist, 10, 'history').length, 1);
    assert.equal(buildNewTabShortcuts(bms, hist, 10, 'history')[0].kind, 'history');
    assert.equal(buildNewTabShortcuts(bms, hist, 10, 'both').length, 2);
  });

  it('validates hex colors, safe urls, images, and accent derivation', () => {
    assert.equal(isValidHexColor('#00A84F'), true);
    assert.equal(isValidHexColor('red'), false);
    assert.equal(isSafeHttpUrl('https://github.com'), true);
    assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
    assert.equal(isSafeImageUrl('https://example.com/a.png'), true);
    assert.equal(isSafeImageUrl('data:image/svg+xml;base64,abc'), false);
    const pal = deriveAccentPalette('#00A84F');
    assert.ok(pal);
    assert.equal(pal.blood, '#00A84F');
  });

  it('round-trips JSON export/import while filtering unsafe bookmark URLs', () => {
    const bundle = createExportBundle({
      settings: { ...DEFAULT_BROWSER_SETTINGS, theme: 'phosphor', reduceMotion: true },
      tabLayout: 'vertical',
      searchEngineId: 'duckduckgo',
      bookmarkFolders: [{ id: 'f1', title: 'Work' }],
      bookmarks: [
        { id: 'b1', title: 'Good', url: 'https://example.com', favicon: 'globe', folderId: 'f1' },
        { id: 'b2', title: 'Bad', url: 'javascript:alert(1)', favicon: 'globe', folderId: 'f1' },
      ],
    });
    const parsed = parseImportBundle(JSON.stringify(bundle));
    assert.ok(parsed.bundle);
    assert.equal(parsed.bundle.settings.theme, 'phosphor');
    assert.equal(parsed.bundle.settings.reduceMotion, true);
    assert.equal(parsed.bundle.tabLayout, 'vertical');
    assert.equal(parsed.bundle.bookmarks?.length, 1);
    assert.equal(parsed.bundle.bookmarks?.[0].url, 'https://example.com');
  });
});
