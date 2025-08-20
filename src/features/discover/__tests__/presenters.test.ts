import { describe, it, expect } from 'vitest';
import { formatMinEntryQort, formatEndsAt } from '../presenters';

describe('formatMinEntryQort', () => {
  it('keeps at least one decimal', () => {
    expect(formatMinEntryQort(5)).toBe('5.0');
  });
  it('trims trailing zeros but preserves precision', () => {
    expect(formatMinEntryQort(5.2)).toBe('5.2');
    expect(formatMinEntryQort(5.20000001)).toMatch(/^5\.20000001$/);
  });
});

describe('formatEndsAt', () => {
  it('handles undefined', () => {
    expect(formatEndsAt(undefined)).toBe('—');
  });
  it('formats date', () => {
    const ts = Date.UTC(2025, 0, 2, 3, 4, 5); // 2025-01-02 03:04:05Z
    const out = formatEndsAt(ts);
    expect(typeof out).toBe('string');
    expect(out.length).toBeGreaterThan(3);
  });
});
