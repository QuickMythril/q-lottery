import { describe, expect, it } from 'vitest';
import { formatQort, shortAddress, minutesToDuration } from '../format';

describe('utils/format', () => {
  it('formats QORT with decimals', () => {
    expect(formatQort(1.2345)).toBe('1.23 QORT');
    expect(formatQort(1, { decimals: 0 })).toBe('1 QORT');
  });

  it('shortens addresses', () => {
    expect(shortAddress('ABCDE', 2)).toBe('ABCDE');
    expect(shortAddress('ABC', 2)).toBe('ABC');
  });

  it('formats minutes to duration', () => {
    expect(minutesToDuration(90)).toBe('1h 30m');
    expect(minutesToDuration(30)).toBe('30m');
    expect(minutesToDuration(NaN as any)).toBe('');
  });
});
