import { describe, it, expect } from 'vitest';
import { enrichLottery } from '../enrichedAdapter';
import type { PaymentTx } from '../enrichment';
import { U64 } from '../../lottery/dataLayout';

function makeDataSegment(entries: number, minQort: number) {
  const WORDS = 33;
  const buf = new ArrayBuffer(WORDS * 8);
  const view = new DataView(buf);
  const set = (idx: number, val: bigint) => {
    const hi = Number((val >> 32n) & 0xffffffffn);
    const lo = Number(val & 0xffffffffn);
    view.setUint32(idx * 8 + 0, hi, false);
    view.setUint32(idx * 8 + 4, lo, false);
  };
  set(U64.numberOfEntries, BigInt(entries));
  set(U64.minimumAmount, BigInt(Math.round(minQort * 1e8)));
  return new Uint8Array(buf);
}

describe('enrichLottery', () => {
  it('derives creator, entries, pot, winner/payout, and userEntered', async () => {
    const at = 'QAT';
    const user = 'QUSER';
    const data = makeDataSegment(5, 2.5);
    const incoming: PaymentTx[] = [
      {
        type: 'PAYMENT',
        sender: user,
        recipient: at,
        amount: 2.5,
        timestamp: 1000,
      },
      {
        type: 'PAYMENT',
        sender: 'QOTHER',
        recipient: at,
        amount: 3.0,
        timestamp: 1000,
      },
    ];
    const outgoing: PaymentTx[] = [
      {
        type: 'PAYMENT',
        sender: at,
        recipient: 'QWIN1',
        amount: 1.0,
        timestamp: 5000,
      },
      {
        type: 'PAYMENT',
        sender: at,
        recipient: 'QWIN2',
        amount: 5.0,
        timestamp: 6000,
      },
    ];

    const res = await enrichLottery({
      atAddress: at,
      dataSegment: data,
      cutoffTimestampMs: 2000,
      userAddress: user,
      deps: {
        getBalance: async () => 7.11,
        getCreator: async () => 'QCREATOR',
        getIncomingPayments: async () => incoming,
        getOutgoingPayments: async () => outgoing,
      },
    });

    expect(res.creatorAddress).toBe('QCREATOR');
    expect(res.entries).toBe(5);
    expect(res.potQort).toBe(7.11);
    expect(res.winnerAddress).toBe('QWIN2');
    expect(res.payoutQort).toBe(5.0);
    expect(res.userEntered).toBe(true);
  });

  it('uses qualifying payment count when data entries are 0', async () => {
    const at = 'QAT';
    const data = makeDataSegment(0, 1.0);
    const incoming: PaymentTx[] = [
      { type: 'PAYMENT', sender: 'QA', recipient: at, amount: 1.0, timestamp: 1000 },
      { type: 'PAYMENT', sender: 'QB', recipient: at, amount: 2.5, timestamp: 1100 },
      { type: 'PAYMENT', sender: 'QC', recipient: at, amount: 0.5, timestamp: 1200 },
    ];

    const res = await enrichLottery({
      atAddress: at,
      dataSegment: data,
      deps: {
        getBalance: async () => 0,
        getCreator: async () => undefined,
        getIncomingPayments: async () => incoming,
        getOutgoingPayments: async () => [],
      },
    });

    expect(res.entries).toBe(2);
  });

  it('handles missing winner gracefully', async () => {
    const at = 'QAT';
    const data = makeDataSegment(0, 1.0);
    const res = await enrichLottery({
      atAddress: at,
      dataSegment: data,
      cutoffTimestampMs: 0,
      deps: {
        getBalance: async () => 0,
        getCreator: async () => undefined,
        getIncomingPayments: async () => [],
        getOutgoingPayments: async () => [],
      },
    });
    expect(res.winnerAddress).toBeUndefined();
    expect(res.payoutQort).toBeUndefined();
  });
});
