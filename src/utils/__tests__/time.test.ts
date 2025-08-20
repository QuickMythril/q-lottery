import { describe, it, expect } from 'vitest';
import { isActive, progress } from '../time';

describe('time utils', () => {
  it('isActive determines status', () => {
    const start = 1000,
      end = 2000;
    expect(isActive(500, start, end)).toBe('unknown');
    expect(isActive(1500, start, end)).toBe('active');
    expect(isActive(2500, start, end)).toBe('ended');
  });
  it('progress computes 0..1', () => {
    const start = 1000,
      end = 2000;
    expect(progress(500, start, end)).toBe(0);
    expect(progress(1000, start, end)).toBe(0);
    expect(progress(1500, start, end)).toBeCloseTo(0.5);
    expect(progress(2000, start, end)).toBe(1);
    expect(progress(2500, start, end)).toBe(1);
  });
});
