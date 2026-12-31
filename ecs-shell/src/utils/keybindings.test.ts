import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_KEYBINDINGS,
  eventToKeyCombo,
  eventToWheelCombo,
  findActionForCombo,
  findConflictingBindings,
  formatComboDisplay,
  isSingleUnmodifiedKeyCombo,
  matchesKeybinding,
  normalizeCombo,
  sanitizeKeybindings,
} from './keybindings.ts';

describe('keybindings helpers', () => {
  it('normalizes modifier ordering and aliases canonically', () => {
    assert.equal(normalizeCombo('shift+alt+ctrl+t'), 'Ctrl+Alt+Shift+T');
    assert.equal(normalizeCombo('cmd+k'), 'Ctrl+K');
    assert.equal(normalizeCombo('ctrl++'), 'Ctrl+=');
    assert.equal(normalizeCombo('alt + mousewheel'), 'Alt+Wheel');
    assert.equal(normalizeCombo('   '), '');
    assert.equal(normalizeCombo('Ctrl+Alt'), '');
  });

  it('maps Cyrillic keyboard events safely via e.code', () => {
    assert.equal(
      eventToKeyCombo({ key: 'е', code: 'KeyT', ctrlKey: true, metaKey: false, altKey: false, shiftKey: false }),
      'Ctrl+T',
    );
    assert.equal(
      eventToKeyCombo({ key: 'б', code: 'Comma', ctrlKey: true, metaKey: false, altKey: false, shiftKey: false }),
      'Ctrl+,',
    );
    assert.equal(
      eventToKeyCombo({ key: 'Control', code: 'ControlLeft', ctrlKey: true, metaKey: false, altKey: false, shiftKey: false }),
      '',
    );
    assert.equal(
      eventToKeyCombo({ key: 'Tab', code: 'Tab', ctrlKey: true, metaKey: false, altKey: false, shiftKey: true }),
      'Ctrl+Shift+Tab',
    );
  });

  it('extracts wheel combos only when a modifier key is held', () => {
    assert.equal(
      eventToWheelCombo({ ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, deltaY: 120 }),
      '',
    );
    assert.equal(
      eventToWheelCombo({ ctrlKey: false, metaKey: false, altKey: true, shiftKey: false, deltaY: 120 }),
      'Alt+Wheel',
    );
    assert.equal(
      eventToWheelCombo({ ctrlKey: true, metaKey: false, altKey: false, shiftKey: false, deltaY: -100 }),
      'Ctrl+Wheel',
    );
    assert.equal(
      eventToWheelCombo({ ctrlKey: false, metaKey: false, altKey: true, shiftKey: true, deltaY: 80 }),
      'Alt+Shift+Wheel',
    );
    assert.equal(
      eventToWheelCombo({ ctrlKey: false, metaKey: false, altKey: true, shiftKey: false, deltaY: 0 }),
      '',
    );
  });

  it('formats combos cleanly for RU and EN locales', () => {
    assert.equal(formatComboDisplay('Alt+Wheel', 'ru'), 'Alt + Колесо');
    assert.equal(formatComboDisplay('Alt+Wheel', 'en'), 'Alt + Wheel');
    assert.equal(formatComboDisplay('Alt+ArrowLeft', 'ru'), 'Alt + ←');
    assert.equal(formatComboDisplay('Ctrl+Space', 'ru'), 'Ctrl + Пробел');
    assert.equal(formatComboDisplay('Ctrl+Space', 'en'), 'Ctrl + Space');
  });

  it('sanitizes persisted keybindings and migrates untouched v1 wheel defaults to v2', () => {
    const clean = sanitizeKeybindings(
      [
        { id: 'scrollBookmarksWheel', combo: 'shift+alt+wheel', enabled: false },
        { id: 'zoomPageWheel', combo: 'Ctrl+K', enabled: true }, // wrong kind -> fallback default
        { id: 'newTab', combo: 'Alt+Wheel', enabled: true }, // wrong kind -> fallback default
        { id: 'closeTab', combo: '', enabled: true }, // explicitly cleared
        { id: 'unknownAction', combo: 'Ctrl+Q', enabled: true }, // ignored
        { id: 'scrollBookmarksWheel', combo: 'Ctrl+Wheel', enabled: true }, // duplicate ignored
      ],
      2,
    );

    const scrollBm = clean.find((e) => e.id === 'scrollBookmarksWheel');
    assert.deepEqual(scrollBm, { id: 'scrollBookmarksWheel', combo: 'Alt+Shift+Wheel', enabled: false });

    const zoomWheel = clean.find((e) => e.id === 'zoomPageWheel');
    assert.deepEqual(zoomWheel, { id: 'zoomPageWheel', combo: 'Ctrl+Wheel', enabled: true });

    const newTab = clean.find((e) => e.id === 'newTab');
    assert.deepEqual(newTab, { id: 'newTab', combo: 'Ctrl+T', enabled: true });

    const closeTab = clean.find((e) => e.id === 'closeTab');
    assert.deepEqual(closeTab, { id: 'closeTab', combo: '', enabled: true });

    assert.equal(clean.length, DEFAULT_KEYBINDINGS.length);

    // v1 profile with old defaults swaps cleanly so Alt+Wheel cycles tabs
    const migrated = sanitizeKeybindings([
      { id: 'scrollBookmarksWheel', combo: 'Alt+Wheel', enabled: true },
      { id: 'cycleTabsWheel', combo: 'Alt+Shift+Wheel', enabled: true },
    ]);
    assert.equal(migrated.find((e) => e.id === 'cycleTabsWheel')?.combo, 'Alt+Wheel');
    assert.equal(migrated.find((e) => e.id === 'scrollBookmarksWheel')?.combo, 'Alt+Shift+Wheel');

    // v2 profile keeps user's deliberate choice untouched
    const keptV2 = sanitizeKeybindings(
      [
        { id: 'scrollBookmarksWheel', combo: 'Alt+Wheel', enabled: true },
        { id: 'cycleTabsWheel', combo: 'Alt+Shift+Wheel', enabled: true },
      ],
      2,
    );
    assert.equal(keptV2.find((e) => e.id === 'scrollBookmarksWheel')?.combo, 'Alt+Wheel');
    assert.equal(keptV2.find((e) => e.id === 'cycleTabsWheel')?.combo, 'Alt+Shift+Wheel');
  });

  it('detects conflicts only among enabled bindings and matches accurately', () => {
    const list = DEFAULT_KEYBINDINGS.map((b) =>
      b.id === 'openHistory' ? { ...b, combo: 'Ctrl+T' } : b,
    );
    const conflicts = findConflictingBindings(list, 'openHistory', 'Ctrl+T');
    assert.equal(conflicts.length, 1);
    assert.equal(conflicts[0].id, 'newTab');

    const disabledList = list.map((b) => (b.id === 'newTab' ? { ...b, enabled: false } : b));
    assert.equal(findConflictingBindings(disabledList, 'openHistory', 'Ctrl+T').length, 0);

    assert.equal(matchesKeybinding({ id: 'newTab', combo: 'Ctrl+T', enabled: true }, 'ctrl+t'), true);
    assert.equal(matchesKeybinding({ id: 'newTab', combo: 'Ctrl+T', enabled: false }, 'Ctrl+T'), false);
    assert.equal(findActionForCombo(DEFAULT_KEYBINDINGS, 'Alt+Wheel', 'wheel'), 'cycleTabsWheel');
    assert.equal(findActionForCombo(DEFAULT_KEYBINDINGS, 'Alt+Shift+Wheel', 'wheel'), 'scrollBookmarksWheel');
    assert.equal(findActionForCombo(DEFAULT_KEYBINDINGS, 'Alt+Wheel', 'keyboard'), null);
  });

  it('flags unmodified single-key combos safely so typing inside inputs stays protected', () => {
    assert.equal(isSingleUnmodifiedKeyCombo('T'), true);
    assert.equal(isSingleUnmodifiedKeyCombo('Shift+A'), true);
    assert.equal(isSingleUnmodifiedKeyCombo('Ctrl+T'), false);
    assert.equal(isSingleUnmodifiedKeyCombo('Alt+ArrowLeft'), false);
    assert.equal(isSingleUnmodifiedKeyCombo('F5'), false);
  });
});
