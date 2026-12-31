import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import {
  UPDATE_CHECK_INTERVAL_MS,
  createDefaultUpdateState,
  formatBytesCompact,
  formatLastChecked,
  formatTransferSpeed,
  shouldCheckNow,
  shouldShowUpdateCta,
} from './updater.ts';

describe('auto-updater helpers', () => {
  test('shows New Tab update CTA only for real actionable update states', () => {
    const base = createDefaultUpdateState('1.0.0');
    assert.equal(shouldShowUpdateCta(base), false);
    assert.equal(shouldShowUpdateCta({ ...base, status: 'idle' }), false);
    assert.equal(shouldShowUpdateCta({ ...base, status: 'checking' }), false);
    assert.equal(shouldShowUpdateCta({ ...base, status: 'up-to-date' }), false);
    assert.equal(shouldShowUpdateCta({ ...base, status: 'error' }), false);
    assert.equal(shouldShowUpdateCta({ ...base, status: 'available', availableVersion: '1.1.0' }), true);
    assert.equal(shouldShowUpdateCta({ ...base, status: 'downloading', progress: 42 }), true);
    assert.equal(shouldShowUpdateCta({ ...base, status: 'downloaded', availableVersion: '1.1.0' }), true);
  });

  test('checks cadence respects 5-hour interval', () => {
    const now = 1_700_000_000_000;
    assert.equal(shouldCheckNow(null, now), true);
    assert.equal(shouldCheckNow(now - UPDATE_CHECK_INTERVAL_MS + 1000, now), false);
    assert.equal(shouldCheckNow(now - UPDATE_CHECK_INTERVAL_MS, now), true);
    assert.equal(shouldCheckNow(now - UPDATE_CHECK_INTERVAL_MS - 60_000, now), true);
  });

  test('formats bytes, transfer speed, and last checked timestamps safely', () => {
    assert.equal(formatBytesCompact(0), '0 B');
    assert.equal(formatBytesCompact(512), '512 B');
    assert.equal(formatBytesCompact(1536), '1.5 KB');
    assert.equal(formatBytesCompact(5 * 1024 * 1024), '5.0 MB');
    assert.equal(formatTransferSpeed(0), '');
    assert.equal(formatTransferSpeed(2 * 1024 * 1024), '2.0 MB/s');
    assert.equal(formatLastChecked(null, 'ru'), null);
    assert.ok(formatLastChecked(1_700_000_000_000, 'en'));
  });
});
