function pad(n: number) {
  return n < 10 ? `0${n}` : String(n);
}

export function formatAbsolute(tsMs: number): string {
  const d = new Date(tsMs);
  if (!Number.isFinite(d.getTime())) return '—';
  const y = d.getFullYear();
  const mo = pad(d.getMonth() + 1);
  const da = pad(d.getDate());
  const h = pad(d.getHours());
  const mi = pad(d.getMinutes());
  return `${y}-${mo}-${da} ${h}:${mi}`;
}

export function formatRelative(tsMs: number): string {
  if (!Number.isFinite(new Date(tsMs).getTime())) return '—';
  const now = Date.now();
  const delta = Math.round((tsMs - now) / 1000); // seconds
  const past = delta < 0;
  const abs = Math.abs(delta);
  const mins = Math.floor(abs / 60) % 60;
  const hrs = Math.floor(abs / 3600) % 24;
  const days = Math.floor(abs / 86400);
  const parts: string[] = [];
  if (days) parts.push(`${days}d`);
  if (hrs) parts.push(`${hrs}h`);
  if (!days && mins) parts.push(`${mins}m`);
  const body = parts.length ? parts.join(' ') : '0m';
  return past ? `${body} ago` : `in ${body}`;
}

export function tzHint(): string {
  try {
    // e.g., America/New_York
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (zone) return zone;
  } catch {}
  const d = new Date();
  const offsetMin = -d.getTimezoneOffset();
  const sign = offsetMin >= 0 ? '+' : '-';
  const hh = pad(Math.floor(Math.abs(offsetMin) / 60));
  const mm = pad(Math.abs(offsetMin) % 60);
  return `UTC${sign}${hh}:${mm}`;
}
