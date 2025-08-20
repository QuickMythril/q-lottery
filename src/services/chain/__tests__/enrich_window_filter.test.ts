import { describe, it, expect } from 'vitest';
import { enrichLottery } from '../enrichedAdapter';
import type { PaymentTx } from '../enrichment';

describe('enrichLottery window filtering', () => {
  it('counts only payments inside window', async () => {
    const at = 'QAT';
    const incoming: PaymentTx[] = [
      {
        type: 'PAYMENT',
        sender: 'QA',
        recipient: at,
        amount: 1.0,
        timestamp: 900,
      },
      {
        type: 'PAYMENT',
        sender: 'QB',
        recipient: at,
        amount: 1.0,
        timestamp: 1000,
      },
      {
        type: 'PAYMENT',
        sender: 'QC',
        recipient: at,
        amount: 1.0,
        timestamp: 2000,
      },
      {
        type: 'PAYMENT',
        sender: 'QD',
        recipient: at,
        amount: 1.0,
        timestamp: 2100,
      },
    ];
    const res = await enrichLottery({
      atAddress: at,
      windowStartMs: 1000,
      windowEndMs: 2000,
      fallbackMinQort: 1.0,
      deps: {
        getBalance: async () => 0,
        getCreator: async () => 'QCREATOR',
        getIncomingPayments: async () => incoming,
        getOutgoingPayments: async () => [],
      },
    });
    expect(res.entries).toBe(2); // 1000 and 2000 inclusive
  });
});
