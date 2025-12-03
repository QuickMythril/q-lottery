import { describe, it, expect } from 'vitest';
import {
  minutesToLabel,
  generateDefaultName,
  generateTags,
  generateDescription,
  LOTTERY_TYPE,
  buildDeployMetadata,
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

  it('builds deploy metadata', () => {
    const meta = buildDeployMetadata(1.23, 60);
    expect(meta.type).toBe(LOTTERY_TYPE);
    expect(meta.tags).toEqual(['lottery', '1.23']);
    expect(meta.name).toContain('Qortal Lottery');
    expect(meta.description).toContain('Send exactly 1.23 QORT');
  });
});
