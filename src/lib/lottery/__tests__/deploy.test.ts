import { describe, it, expect, vi } from 'vitest';
import { deployAT } from '../../qortal/index';

describe('deployAT', () => {
  it('calls global qortalRequest', async () => {
    // @ts-ignore
    globalThis.qortalRequest = vi.fn(async (p: any) => ({
      ok: true,
      payload: p,
    }));
    const res = await deployAT({
      name: 'n',
      description: 'd',
      tags: 't',
      creationBytes: 'cb',
      amount: 0.2,
      assetId: 0,
      type: 'LOTTERY',
    });
    expect(res.ok).toBe(true);
    expect(res.payload?.action).toBe('DEPLOY_AT');
  });
});
