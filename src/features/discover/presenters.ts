export function formatMinEntryQort(min: number): string {
  // show one extra decimal minimum; keep up to 8 dp
  const s = min.toFixed(8).replace(/0+$/, '').replace(/\.$/, ''); // trim trailing zeros
  // ensure at least one decimal
  return s.includes('.') ? s : s + '.0';
}

export function formatEndsAt(tsMs: number | undefined): string {
  if (!tsMs || !Number.isFinite(tsMs)) return '—';
  const d = new Date(tsMs);
  return d.toLocaleString(undefined, {
    year: '2-digit',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

import { formatAbsolute, formatRelative, tzHint } from '../../lib/format/time';

export function formatEndsLong(tsMs: number | undefined): string {
  if (!tsMs || !Number.isFinite(tsMs)) return '—';
  const abs = formatAbsolute(tsMs);
  const rel = formatRelative(tsMs);
  const tz = tzHint();
  return `${abs} (${rel}) ${tz}`;
}

export function formatStatus(status?: string, failed?: boolean): string {
  if (failed) return 'Failed';
  const s = (status || '').toLowerCase();
  if (s === 'active') return 'Active';
  if (s === 'ended' || s === 'closed') return 'Ended';
  if (s === 'open' || s === 'unknown' || !s) return 'Open';
  return s.charAt(0).toUpperCase() + s.slice(1);
}
