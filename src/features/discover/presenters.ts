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
