import { describe, it, expect } from 'vitest';
import { enrichLottery } from '../enrichedAdapter';

describe('winner selection from AT payouts', () => {
  it('returns last AT payout as winner', async () => {
    const at = 'QAT';
    const res = await enrichLottery({
      atAddress: at,
      fallbackMinQort: 1.0,
      deps: {
        getBalance: async () => 0,
        getCreator: async () => 'QCREATOR',
        getIncomingPayments: async () => [],
        getOutgoingPayments: async () => [
          {
            type: 'AT' as const,
            atAddress: at,
            recipient: 'QX',
            amount: 1.0,
            timestamp: 1000,
          },
          {
            type: 'AT' as const,
            atAddress: at,
            recipient: 'QWIN',
            amount: 5.0,
            timestamp: 2000,
          },
        ],
      },
    });
    expect(res.winnerAddress).toBe('QWIN');
    expect(res.payoutQort).toBe(5.0);
  });
});
