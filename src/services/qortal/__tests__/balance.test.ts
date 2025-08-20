import { describe, it, expect, beforeEach, vi } from 'vitest';
import { getQortBalance } from '../balance';

// @ts-ignore
declare const global: any;

describe('getQortBalance', () => {
  beforeEach(() => {
    // @ts-ignore
    global.qortalRequest = vi.fn(async (payload) => 7.11);
  });
  it('returns numeric balance', async () => {
    const bal = await getQortBalance('QABC');
    expect(bal).toBe(7.11);
  });
  it('tolerates string response', async () => {
    // @ts-ignore
    global.qortalRequest = vi.fn(async () => '3.5');
    const bal = await getQortBalance('QXYZ');
    expect(bal).toBe(3.5);
  });
});
