import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { TtlCache } from '../ttlCache';

describe('TtlCache', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('stores and expires entries by TTL', async () => {
    const cache = new TtlCache<string, number>(1000);
    expect(cache.get('a')).toBeUndefined();
    cache.set('a', 42);
    expect(cache.get('a')).toBe(42);
    // advance just under TTL
    vi.advanceTimersByTime(999);
    expect(cache.get('a')).toBe(42);
    // advance past TTL
    vi.advanceTimersByTime(2);
    expect(cache.get('a')).toBeUndefined();
  });

  it('getOrFetch respects TTL and caches values', async () => {
    const cache = new TtlCache<string, number>(1000);
    let calls = 0;
    const fetcher = async () => {
      calls++;
      return 7;
    };
    const v1 = await cache.getOrFetch('k', fetcher);
    const v2 = await cache.getOrFetch('k', fetcher);
    expect(v1).toBe(7);
    expect(v2).toBe(7);
    expect(calls).toBe(1);
    vi.advanceTimersByTime(1001);
    const v3 = await cache.getOrFetch('k', fetcher);
    expect(v3).toBe(7);
    expect(calls).toBe(2);
  });

  it('getOrFetch caches undefined results within TTL', async () => {
    const cache = new TtlCache<string, string | undefined>(1000);
    let calls = 0;
    const fetcher = async () => {
      calls++;
      return undefined;
    };
    const v1 = await cache.getOrFetch('k', fetcher);
    const v2 = await cache.getOrFetch('k', fetcher);
    expect(v1).toBeUndefined();
    expect(v2).toBeUndefined();
    expect(calls).toBe(1);
  });
});
