export function nowMs() {
  return Date.now();
}

export function isActive(now: number, startedAt?: number, endsAt?: number) {
  if (startedAt == null || endsAt == null) return 'unknown' as const;
  if (now < startedAt) return 'unknown' as const;
  return now <= endsAt ? ('active' as const) : ('ended' as const);
}

export function progress(now: number, startedAt?: number, endsAt?: number) {
  if (startedAt == null || endsAt == null) return 0;
  if (now <= startedAt) return 0;
  if (now >= endsAt) return 1;
  return (now - startedAt) / (endsAt - startedAt);
}
