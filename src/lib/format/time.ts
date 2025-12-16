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
  const deltaSec = Math.round((tsMs - now) / 1000);
  const past = deltaSec < 0;
  let remaining = Math.abs(deltaSec);

  const SEC = 1;
  const MIN = 60 * SEC;
  const HOUR = 60 * MIN;
  const DAY = 24 * HOUR;
  const MONTH = 30 * DAY;
  const YEAR = 365 * DAY;

  const years = Math.floor(remaining / YEAR);
  remaining -= years * YEAR;
  const months = Math.floor(remaining / MONTH);
  remaining -= months * MONTH;
  const days = Math.floor(remaining / DAY);
  remaining -= days * DAY;
  const hours = Math.floor(remaining / HOUR);
  remaining -= hours * HOUR;
  const minutes = Math.floor(remaining / MIN);
  remaining -= minutes * MIN;
  const seconds = Math.floor(remaining / SEC);

  const parts: string[] = [];
  if (years) parts.push(`${years}y`);
  if (months) parts.push(`${months}m`);
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (minutes) parts.push(`${minutes}m`);
  if (parts.length === 0 && seconds) parts.push(`${seconds}s`);
  const body = (parts.length ? parts : ['0m']).slice(0, 2).join(' ');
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
