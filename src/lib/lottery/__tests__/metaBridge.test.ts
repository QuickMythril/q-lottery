import { describe, expect, it, vi } from 'vitest';

describe('metaBridge', () => {
  it('uses module exports when available', async () => {
    vi.doMock('../meta', () => ({
      LOTTERY_AT_TYPE: 'lottery',
      DEFAULT_FUNDING_QORT: 1.5,
      ASSET_ID: 7,
    }), { virtual: true });
    const { getLotteryMeta } = await import('../metaBridge');
    const meta = await getLotteryMeta();
    expect(meta.type).toBe('lottery');
    expect(meta.defaultFundingQort).toBe(1.5);
    expect(meta.assetId).toBe(7);
    vi.doUnmock('../meta');
  });

  it('falls back when module load fails', async () => {
    vi.doMock('../meta', () => {
      throw new Error('fail');
    }, { virtual: true });
    const { getLotteryMeta } = await import('../metaBridge');
    const meta = await getLotteryMeta();
    expect(meta.type).toBe('lottery');
    expect(meta.defaultFundingQort).toBe(0.2);
    expect(meta.assetId).toBe(0);
    vi.doUnmock('../meta');
  });
});
