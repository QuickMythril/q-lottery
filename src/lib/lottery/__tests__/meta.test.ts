import { describe, it, expect } from 'vitest';
import {
  minutesToLabel,
  generateDefaultName,
  generateTags,
  generateDescription,
} from '../meta';

describe('meta helpers', () => {
  it('formats minutes into labels', () => {
    expect(minutesToLabel(30)).toBe('30m');
    expect(minutesToLabel(60)).toBe('1h');
    expect(minutesToLabel(90)).toBe('1h 30m');
    expect(minutesToLabel(24 * 60)).toBe('1d');
    expect(minutesToLabel(25 * 60)).toBe('1d 1h');
  });

  it('generates default name', () => {
    expect(generateDefaultName(24 * 60)).toContain('Qortal Lottery – 1d');
  });

  it('generates tags from min QORT', () => {
    expect(generateTags(2.5)[1]).toBe('2.5');
    expect(generateTags(5)[1]).toBe('5');
  });

  it('description includes exact amount guidance', () => {
    expect(generateDescription(3.14)).toContain('Send exactly 3.14 QORT');
    expect(generateDescription(3.14)).toContain('Multiple payments');
  });
});
