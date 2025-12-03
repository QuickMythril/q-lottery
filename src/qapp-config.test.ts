import { describe, expect, it } from 'vitest';
import { publicSalt } from './qapp-config';

describe('qapp-config', () => {
  it('exports a public salt', () => {
    expect(typeof publicSalt).toBe('string');
    expect(publicSalt.length).toBeGreaterThan(0);
  });
});
