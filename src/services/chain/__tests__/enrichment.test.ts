import { describe, it, expect } from 'vitest';
import {
  deriveEntriesAndMinQort,
  hasUserEntered,
  selectWinnerFromPayouts,
  PaymentTx,
} from '../enrichment';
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

describe('deriveEntriesAndMinQort', () => {
  it('decodes entries and min', () => {
    const data = makeDataSegment(7, 2.5);
    const d = deriveEntriesAndMinQort(data);
    expect(d.entries).toBe(7);
    expect(d.minQort).toBeCloseTo(2.5, 8);
  });
});

describe('hasUserEntered', () => {
  const at = 'QATADDR';
  const user = 'QUSER1';
  const base: PaymentTx[] = [
    {
      type: 'PAYMENT',
      sender: user,
      recipient: at,
      amount: 1.0,
      timestamp: 1000,
    },
    {
      type: 'PAYMENT',
      sender: 'QOTHER',
      recipient: at,
      amount: 5.0,
      timestamp: 1000,
    },
    {
      type: 'PAYMENT',
      sender: user,
      recipient: 'QELSE',
      amount: 5.0,
      timestamp: 1000,
    },
  ];
  it('true when qualifying payment before cutoff', () => {
    const ok = hasUserEntered({
      userAddress: user,
      incomingPayments: base,
      minQort: 1,
      cutoffTimestampMs: 2000,
      atAddress: at,
    });
    expect(ok).toBe(true);
  });
  it('false if amount below min', () => {
    const ok = hasUserEntered({
      userAddress: user,
      incomingPayments: base,
      minQort: 1.5,
      cutoffTimestampMs: 2000,
      atAddress: at,
    });
    expect(ok).toBe(false);
  });
  it('false if after cutoff', () => {
    const late: PaymentTx[] = [
      {
        type: 'PAYMENT',
        sender: user,
        recipient: at,
        amount: 10,
        timestamp: 3000,
      },
    ];
    const ok = hasUserEntered({
      userAddress: user,
      incomingPayments: late,
      minQort: 1,
      cutoffTimestampMs: 2000,
      atAddress: at,
    });
    expect(ok).toBe(false);
  });
});

describe('selectWinnerFromPayouts', () => {
  it('picks the last outgoing PAYMENT from AT', () => {
    const at = 'QAT';
    const txs: PaymentTx[] = [
      {
        type: 'PAYMENT',
        sender: at,
        recipient: 'QA',
        amount: 2,
        timestamp: 2000,
      },
      {
        type: 'PAYMENT',
        sender: at,
        recipient: 'QB',
        amount: 3,
        timestamp: 3000,
      },
    ];
    const w = selectWinnerFromPayouts({ atAddress: at, outgoingPayments: txs });
    expect(w.winnerAddress).toBe('QB');
    expect(w.payoutQort).toBe(3);
  });
  it('returns empty when no payouts', () => {
    const w = selectWinnerFromPayouts({
      atAddress: 'QAT',
      outgoingPayments: [],
    });
    expect(w).toEqual({});
  });
});
