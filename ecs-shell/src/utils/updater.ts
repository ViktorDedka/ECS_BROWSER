import type { LocaleCode, UpdateState } from '../types/browser';

export const UPDATE_CHECK_INTERVAL_HOURS = 5;
export const UPDATE_CHECK_INTERVAL_MS = UPDATE_CHECK_INTERVAL_HOURS * 60 * 60 * 1000;

export function createDefaultUpdateState(currentVersion = ''): UpdateState {
  return {
    supported: false,
    status: 'unavailable',
    currentVersion,
    availableVersion: null,
    releaseDate: null,
    releaseNotes: null,
    progress: 0,
    transferredBytes: 0,
    totalBytes: 0,
    bytesPerSecond: 0,
    lastCheckedAt: null,
    autoCheck: true,
    error: null,
  };
}

export function shouldShowUpdateCta(state: UpdateState): boolean {
  return (
    state.status === 'available' ||
    state.status === 'downloading' ||
    state.status === 'downloaded'
  );
}

export function shouldCheckNow(
  lastCheckedAt: number | null,
  now = Date.now(),
  intervalMs = UPDATE_CHECK_INTERVAL_MS,
): boolean {
  if (lastCheckedAt === null || !Number.isFinite(lastCheckedAt)) return true;
  return now - lastCheckedAt >= intervalMs;
}

export function formatBytesCompact(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(mb >= 100 ? 0 : 1)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

export function formatTransferSpeed(bytesPerSecond: number): string {
  if (!Number.isFinite(bytesPerSecond) || bytesPerSecond <= 0) return '';
  return `${formatBytesCompact(bytesPerSecond)}/s`;
}

export function formatLastChecked(ts: number | null, locale: LocaleCode): string | null {
  if (ts === null || !Number.isFinite(ts) || ts <= 0) return null;
  try {
    return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'ru-RU', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toLocaleString();
  }
}
