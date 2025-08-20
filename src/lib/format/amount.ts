export function formatQortList(v?: number): string {
  if (typeof v !== 'number' || !Number.isFinite(v)) return '—';
  // Keep list display tidy: up to 4 decimals, trim trailing zeros
  return v
    .toFixed(8)
    .replace(/0+$/, '')
    .replace(/\.$/, '')
    .replace(/^(\d+)(\.\d{0,4}).*$/, (_, i: string, d: string) =>
      d ? i + d : i
    );
}

export function formatQortFull(v?: number): string {
  if (typeof v !== 'number' || !Number.isFinite(v)) return '—';
  return v.toFixed(8);
}

