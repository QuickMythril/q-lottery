import { describe, it, expect } from 'vitest';
import { createLotteryEnricher } from '../enrichFromNode';

const fakeFetch =
  (db: Record<string, any>) => async (path: string, params?: any) => {
    const key = path + (params ? JSON.stringify(params) : '');
    return db[key];
  };

function hex(bytes: number[]): string {
  return bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
}

function makeAtInfoWithData(entries: number, minQort: number) {
  // Build 33 u64 words (zeros), set entries and min
  const WORDS = 33;
  const buf = new ArrayBuffer(WORDS * 8);
  const view = new DataView(buf);
  const set = (idx: number, val: bigint) => {
    const hi = Number((val >> 32n) & 0xffffffffn);
    const lo = Number(val & 0xffffffffn);
    view.setUint32(idx * 8 + 0, hi, false);
    view.setUint32(idx * 8 + 4, lo, false);
  };
  // indices from dataLayout
  const U64 = { numberOfEntries: 18, minimumAmount: 1 };
  set(U64.numberOfEntries, BigInt(entries));
  set(U64.minimumAmount, BigInt(Math.round(minQort * 1e8)));
  const arr = Array.from(new Uint8Array(buf));
  return { dataBytesHex: hex(arr) };
}

function makeAtInfoWithEndsSanity(args: {
  sleepMinutes: number;
  minQort: number;
  entries: number;
  sleepUntilTimestampWord2: bigint;
  sleepUntilHeightWord3: bigint;
}) {
  const WORDS = 33;
  const buf = new ArrayBuffer(WORDS * 8);
  const view = new DataView(buf);
  const set = (idx: number, val: bigint) => {
    const hi = Number((val >> 32n) & 0xffffffffn);
    const lo = Number(val & 0xffffffffn);
    view.setUint32(idx * 8 + 0, hi, false);
    view.setUint32(idx * 8 + 4, lo, false);
  };
  // indices from dataLayout
  const U64 = {
    sleepMinutes: 0,
    minimumAmount: 1,
    sleepUntilTimestamp: 2,
    sleepUntilHeight: 3,
    numberOfEntries: 18,
  };
  set(U64.sleepMinutes, BigInt(args.sleepMinutes));
  set(U64.minimumAmount, BigInt(Math.round(args.minQort * 1e8)));
  set(U64.sleepUntilTimestamp, args.sleepUntilTimestampWord2);
  set(U64.sleepUntilHeight, args.sleepUntilHeightWord3);
  set(U64.numberOfEntries, BigInt(args.entries));
  const arr = Array.from(new Uint8Array(buf));
  return { dataBytesHex: hex(arr) };
}

describe('createLotteryEnricher', () => {
  it('enriches using Core endpoints + balance', async () => {
    const at = 'QAT';
    const user = 'QUSER';
    const cutoff = 2000;
    const info = makeAtInfoWithData(4, 2.5);

    const db: any = {};
    db['/at/' + at] = info;
    db[
      '/transactions/search' +
        JSON.stringify({
          address: at,
          confirmationStatus: 'CONFIRMED',
          limit: 0,
        })
    ] = [
      { type: 'PAYMENT', sender: user, recipient: at, amount: 2.5, timestamp: 1000 },
      { type: 'PAYMENT', sender: at, recipient: 'QWIN', amount: 7.5, timestamp: 5000 },
    ];

    const enrich = createLotteryEnricher({
      fetchJson: fakeFetch(db) as any,
      getBalance: async () => 7.5,
    });

    const res = await enrich({
      atAddress: at,
      cutoffTimestampMs: cutoff,
      userAddress: user,
    });
    expect(res.creatorAddress).toBeUndefined(); // not set in our fake; fine
    expect(res.entries).toBe(4);
    expect(res.potQort).toBe(7.5);
    expect(res.winnerAddress).toBe('QWIN');
    expect(res.payoutQort).toBe(7.5);
    expect(res.userEntered).toBe(true);
  });

  it('ignores implausible sleepUntilTimestamp and uses start+sleepMinutes', async () => {
    const at = 'QBADSLEEP';
    const creation = 1_700_000_000_000; // ms
    const sleepMinutes = 60;
    // A value that is a valid JS Date but wildly far from expected end (e.g. height<<32 pattern)
    const fakeWord2 = 2_000_000n << 32n;
    const info = makeAtInfoWithEndsSanity({
      sleepMinutes,
      minQort: 0.1,
      entries: 0,
      sleepUntilTimestampWord2: fakeWord2,
      sleepUntilHeightWord3: 2_000_000n,
    });

    const db: any = {};
    db['/at/' + at] = { ...info, creation };
    db[
      '/transactions/search' +
        JSON.stringify({
          address: at,
          confirmationStatus: 'CONFIRMED',
          limit: 0,
        })
    ] = { transactions: [] };
    db[
      '/transactions/search' +
        JSON.stringify({
          txType: 'PAYMENT',
          limit: 1000,
          reverse: true,
          confirmationStatus: 'CONFIRMED',
          address: at,
        })
    ] = [];

    const enrich = createLotteryEnricher({
      fetchJson: fakeFetch(db) as any,
      getBalance: async () => 0,
    });

    const res = await enrich({ atAddress: at });
    expect(res.endsAt).toBe(creation + sleepMinutes * 60_000);
  });

  it('falls back to /data when /at info lacks data bytes', async () => {
    const at = 'QDATA';
    const data = makeAtInfoWithData(3, 1.5);
    const db: any = {};
    db['/at/' + at] = { creation: 1000 }; // missing data bytes
    db['/at/' + at + '/data'] = { dataBytesHex: data.dataBytesHex };
    db[
      '/transactions/search' +
        JSON.stringify({
          address: at,
          confirmationStatus: 'CONFIRMED',
          limit: 0,
        })
    ] = { transactions: [{ type: 'DEPLOY_AT', tags: 'lottery,1.5' }] };

    const enrich = createLotteryEnricher({
      fetchJson: fakeFetch(db) as any,
      getBalance: async () => 3.3,
    });

    const res = await enrich({
      atAddress: at,
      allowFetchData: true,
    });
    expect(res.minQort).toBeCloseTo(1.5);
    expect(res.entries).toBe(3); // from data segment
    expect(res.potQort).toBeCloseTo(3.3);
    expect(res.winnerAddress).toBeUndefined();
    expect(res.payoutQort).toBeUndefined();
  });

  it('infers min from deploy tags when data bytes are missing and still derives entries', async () => {
    const at = 'QNODE';
    const db: any = {};
    db['/at/' + at] = { creation: 1000 }; // no data bytes
    db[
      '/transactions/search' +
        JSON.stringify({
          address: at,
          confirmationStatus: 'CONFIRMED',
          limit: 0,
        })
    ] = {
      transactions: [
        {
          type: 'DEPLOY_AT',
          tags: 'lottery,2.5',
          description: 'Send exactly 2.5 QORT',
          name: 'Q Lottery',
        },
        { type: 'PAYMENT', sender: 'QA', recipient: at, amount: 2.5, timestamp: 1000 },
        { type: 'PAYMENT', sender: 'QB', recipient: at, amount: 1.0, timestamp: 900 },
      ],
    };

    const enrich = createLotteryEnricher({
      fetchJson: fakeFetch(db) as any,
      getBalance: async () => 0.75,
    });

    const res = await enrich({
      atAddress: at,
      userAddress: 'QA',
    });
    expect(res.minQort).toBeCloseTo(2.5);
    expect(res.entries).toBe(1); // only payments >= min
    expect(res.userEntered).toBe(true);
    expect(res.winnerAddress).toBeUndefined();
    expect(res.payoutQort).toBeUndefined();
  });
});
