export function formatQort(amount: number, opts: { decimals?: number } = {}) {
  const d = opts.decimals ?? 2;
  return `${amount.toFixed(d)} QORT`;
}

export function shortAddress(addr: string, n = 4) {
  if (!addr) return '';
  return addr.length <= n * 2 + 3
    ? addr
    : `${addr.slice(0, n)}…${addr.slice(-n)}`;
}

export function minutesToDuration(mins: number) {
  if (!Number.isFinite(mins)) return '';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}
