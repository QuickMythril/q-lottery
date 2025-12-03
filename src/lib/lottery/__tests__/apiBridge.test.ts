import { describe, expect, it, vi } from 'vitest';

describe('apiBridge createAtCompat', () => {
  it('throws on non-ok fetch', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      statusText: 'err',
      text: vi.fn().mockResolvedValue('fail'),
      headers: { get: () => '' },
    });
    vi.stubGlobal('fetch', fetchMock as any);
    const { createAtCompat } = await import('../apiBridge');
    await expect(
      createAtCompat({
        ciyamAtVersion: 2,
        codeBytesBase64: 'AAA=',
        dataBytesBase64: 'AAA=',
        numCallStackPages: 0,
        numUserStackPages: 0,
        minActivationAmount: 0,
      })
    ).rejects.toThrow(/createAt HTTP 500/);
    vi.unstubAllGlobals();
  });
});
