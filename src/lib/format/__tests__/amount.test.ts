import { describe, it, expect } from 'vitest';
import { formatQortList, formatQortFull } from '../amount';

describe('format/amount', () => {
  it('formatQortFull shows 8 dp', () => {
    expect(formatQortFull(1)).toBe('1.00000000');
    expect(formatQortFull(0.123456789)).toBe('0.12345679');
  });
  it('formatQortList trims and caps decimals', () => {
    expect(formatQortList(1)).toBe('1');
    expect(formatQortList(1.1)).toBe('1.1');
    expect(formatQortList(1.12345678)).toBe('1.1234');
  });
  it('handles invalid values', () => {
    expect(formatQortList(undefined)).toBe('—');
    expect(formatQortFull(undefined)).toBe('—');
  });
});
