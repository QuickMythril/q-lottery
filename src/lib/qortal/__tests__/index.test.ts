import { describe, expect, it, vi } from 'vitest';
import { qortal, waitForQortal } from '../index';

describe('qortal index', () => {
  it('throws when qortalRequest is missing', () => {
    vi.unstubAllGlobals();
    // @ts-ignore
    globalThis.qortalRequest = undefined;
    expect(() => qortal()).toThrow();
  });

  it('returns qortalRequest when present and waitForQortal resolves', async () => {
    const fn = vi.fn().mockResolvedValue({});
    // @ts-ignore
    globalThis.qortalRequest = fn;
    expect(qortal()).toBe(fn);
    const res = await waitForQortal(10, 1);
    expect(res).toBe(fn);
  });
});
