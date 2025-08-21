import { describe, it, expect } from 'vitest';
import { getBoundFetch, type FetchLike } from '../../http/fetcher';

describe('getBoundFetch dedup', () => {
  it('collapses in-flight identical GET requests', async () => {
    let calls = 0;
    const base: FetchLike = async () => {
      calls++;
      // minimal Response-like
      return {
        ok: true,
        status: 200,
        statusText: 'OK',
        headers: new Map() as any,
        json: async () => ({ ok: true }),
        text: async () => JSON.stringify({ ok: true }),
      } as any;
    };
    const f = getBoundFetch(base, { dedup: true });
    // Fire two requests with the same URL before the first resolves
    const p1 = f('/test');
    const p2 = f('/test');
    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1).toBe(r2); // same promise result due to dedup collapsing
    expect(calls).toBe(1);
  });
});
