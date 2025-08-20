import { describe, it, expect } from 'vitest';
import { canEnterLottery, enterLottery } from '../enter';
import type { PaymentTx } from '../../chain/enrichment';

describe('canEnterLottery', () => {
  const at = 'QAT';
  const user = 'QUSER';
  const cutoff = 2000;

  it('blocks when already entered', async () => {
    const incoming: PaymentTx[] = [
      {
        type: 'PAYMENT',
        sender: user,
        recipient: at,
        amount: 2.5,
        timestamp: 1000,
      },
    ];
    const res = await canEnterLottery({
      userAddress: user,
      atAddress: at,
      minQort: 2.5,
      cutoffTimestampMs: cutoff,
      listIncomingPayments: async () => incoming,
    });
    expect(res.ok).toBe(false);
    expect(res.reason?.toLowerCase()).toContain('already entered');
  });

  it('allows when no qualifying prior payment', async () => {
    const incoming: PaymentTx[] = [
      {
        type: 'PAYMENT',
        sender: user,
        recipient: at,
        amount: 1.0,
        timestamp: 3000,
      }, // after cutoff
    ];
    const res = await canEnterLottery({
      userAddress: user,
      atAddress: at,
      minQort: 2.5,
      cutoffTimestampMs: cutoff,
      listIncomingPayments: async () => incoming,
    });
    expect(res.ok).toBe(true);
  });
});

describe('enterLottery', () => {
  it('sends exact min amount to AT', async () => {
    const calls: any[] = [];
    const sendFn = async (p: any) => {
      calls.push(p);
      return { ok: true };
    };
    const res = await enterLottery({
      atAddress: 'QAT',
      minQort: 5.2,
      memo: 'entry',
      sendFn,
    });
    expect(res.ok).toBe(true);
    expect(calls[0]).toEqual({ to: 'QAT', amountQort: 5.2, memo: 'entry' });
  });
});
