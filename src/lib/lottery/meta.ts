// Helpers to generate default name, tags, and description for LOTTERY ATs
export const LOTTERY_TYPE = 'lottery';

export function minutesToLabel(mins: number) {
  if (!Number.isFinite(mins) || mins <= 0) return 'Loading...';
  const d = Math.floor(mins / (60 * 24));
  const h = Math.floor((mins % (60 * 24)) / 60);
  const m = Math.floor(mins % 60);
  if (d > 0 && h === 0 && m === 0) return `${d}d`;
  if (d > 0 && m === 0) return `${d}d ${h}h`;
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0 && m === 0) return `${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function generateDefaultName(windowMinutes: number) {
  return `Qortal Lottery – ${minutesToLabel(windowMinutes)}`;
}

export function normalizeMinQort(minQort: number) {
  // Clamp to 2–8 decimals typical display
  const v = Math.max(0, minQort);
  return Number(v.toFixed(8));
}

export function generateTags(minQort: number) {
  const n = normalizeMinQort(minQort);
  // keep string compact, no trailing zeros beyond 4 decimals for tags
  const tagAmount = n
    .toFixed(
      Math.min(4, Math.max(0, (n.toString().split('.')[1] || '').length))
    )
    .replace(/\.0+$/, '');
  return ['lottery', tagAmount];
}

export function generateDescription(minQort: number) {
  const n = normalizeMinQort(minQort);
  return [
    `Send exactly ${n} QORT to enter during the window.`,
    `Multiple payments don’t increase odds.`,
  ].join(' ');
}

export function buildDeployMetadata(minQort: number, windowMinutes: number) {
  return {
    type: LOTTERY_TYPE,
    name: generateDefaultName(windowMinutes),
    tags: generateTags(minQort),
    description: generateDescription(minQort),
  };
}
