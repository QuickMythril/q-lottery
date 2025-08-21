import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { formatAbsolute, formatRelative, tzHint } from '../time';

describe('format/time', () => {
  const fixedNow = new Date('2025-08-20T12:00:00.000Z').getTime();
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(fixedNow);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('formatAbsolute returns YYYY-MM-DD HH:mm', () => {
    const ts = new Date('2025-08-21T03:04:00.000Z').getTime();
    const s = formatAbsolute(ts);
    expect(s).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
  });

  it('formatRelative shows in/ago with coarse units', () => {
    const later = fixedNow + 90 * 60 * 1000; // +1h30m
    const earlier = fixedNow - 2 * 60 * 60 * 1000; // -2h
    expect(formatRelative(later)).toContain('in');
    expect(formatRelative(earlier)).toContain('ago');
  });

  it('tzHint returns IANA zone or UTC offset', () => {
    const hint = tzHint();
    expect(typeof hint).toBe('string');
    expect(hint.length).toBeGreaterThan(0);
  });
});
