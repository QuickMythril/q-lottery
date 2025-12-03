import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TYPE,
  DEFAULT_TAGS,
  DEFAULT_NAME,
  DESCRIPTION_TEMPLATE,
  DEFAULT_ASSET_ID,
  DEFAULT_FUND_QORT,
} from '../conventions';

describe('conventions', () => {
  it('exports canonical defaults', () => {
    expect(DEFAULT_TYPE.toLowerCase()).toBe('lottery');
    expect(DEFAULT_TAGS(1)).toContain('lottery');
    expect(DEFAULT_ASSET_ID).toBe(0);
    expect(DEFAULT_FUND_QORT).toBeGreaterThan(0);
    expect(DEFAULT_NAME(60)).toContain('Q-Lottery');
    expect(DESCRIPTION_TEMPLATE(1, 'pot')).toContain('Send exactly');
  });
});
