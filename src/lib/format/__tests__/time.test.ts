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
    expect(formatRelative(later)).toBe('in 1h 30m');
    expect(formatRelative(earlier)).toBe('2h ago');
  });

  it('formatRelative uses y/m and shows two largest units', () => {
    const DAY = 24 * 60 * 60 * 1000;
    const HOUR = 60 * 60 * 1000;
    const MIN = 60 * 1000;
    const MONTH = 30 * DAY;
    const YEAR = 365 * DAY;

    expect(formatRelative(fixedNow - (YEAR + 5 * MONTH))).toBe('1y 5m ago');
    expect(formatRelative(fixedNow - (3 * MONTH + 23 * DAY))).toBe('3m 23d ago');
    expect(formatRelative(fixedNow - (13 * DAY + 4 * HOUR))).toBe('13d 4h ago');
    expect(formatRelative(fixedNow - (20 * HOUR + 28 * MIN))).toBe('20h 28m ago');
  });

  it('tzHint returns IANA zone or UTC offset', () => {
    const hint = tzHint();
    expect(typeof hint).toBe('string');
    expect(hint.length).toBeGreaterThan(0);
  });
});
