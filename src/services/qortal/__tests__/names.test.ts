import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { getPrimaryName } from '../names';

describe('getPrimaryName', () => {
  beforeEach(() => {
    (globalThis as any).qortalRequest = undefined;
    vi.stubGlobal('fetch', vi.fn());
  });
  afterEach(() => {
    (globalThis as any).qortalRequest = undefined;
    vi.unstubAllGlobals();
  });

  it('returns first name when available', async () => {
    (globalThis.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => [{ name: 'alice' }, { name: 'alice2' }],
    });
    const n = await getPrimaryName('QAAA');
    expect(n).toBe('alice');
  });
  it('returns undefined when no names', async () => {
    (globalThis.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => [],
    });
    const n = await getPrimaryName('QAAA');
    expect(n).toBeUndefined();
  });

  it('falls back to Hub qortalRequest when node API fails', async () => {
    (globalThis.fetch as any).mockResolvedValue({
      ok: false,
      status: 500,
      statusText: 'fail',
      json: async () => ({}),
    });
    (globalThis as any).qortalRequest = async (_req: any) => [
      { name: 'bob' },
      { name: 'bob2' },
    ];
    const n = await getPrimaryName('QAAA');
    expect(n).toBe('bob');
  });
});
