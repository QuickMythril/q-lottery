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
          txType: 'PAYMENT',
          recipient: at,
          limit: 1000,
          reverse: true,
          confirmationStatus: 'CONFIRMED',
        })
    ] = [{ sender: user, recipient: at, amount: 2.5, timestamp: 1000 }];
    db[
      '/transactions/search' +
        JSON.stringify({
          txType: 'PAYMENT',
          sender: at,
          limit: 1000,
          reverse: true,
          confirmationStatus: 'CONFIRMED',
        })
    ] = [{ sender: at, recipient: 'QWIN', amount: 7.5, timestamp: 5000 }];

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

  it('falls back to /data when /at info lacks data bytes', async () => {
    const at = 'QDATA';
    const data = makeAtInfoWithData(3, 1.5);
    const db: any = {};
    db['/at/' + at] = { creation: 1000 }; // missing data bytes
    db['/at/' + at + '/data'] = { dataBytesHex: data.dataBytesHex };
    db[
      '/transactions/search' +
        JSON.stringify({
          txType: 'PAYMENT',
          recipient: at,
          limit: 1000,
          reverse: true,
          confirmationStatus: 'CONFIRMED',
        })
    ] = { transactions: [{ sender: 'QA', recipient: at, amount: 1.5, timestamp: 1100 }] };
    db[
      '/transactions/search' +
        JSON.stringify({
          txType: 'PAYMENT',
          sender: at,
          limit: 1000,
          reverse: true,
          confirmationStatus: 'CONFIRMED',
        })
    ] = { transactions: [] };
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
      ],
    };
    db[
      '/transactions/search' +
        JSON.stringify({
          txType: 'PAYMENT',
          recipient: at,
          limit: 1000,
          reverse: true,
          confirmationStatus: 'CONFIRMED',
        })
    ] = {
      transactions: [
        { sender: 'QA', recipient: at, amount: 2.5, timestamp: 1000 },
        { sender: 'QB', recipient: at, amount: 1.0, timestamp: 900 },
      ],
    };
    db[
      '/transactions/search' +
        JSON.stringify({
          txType: 'PAYMENT',
          sender: at,
          limit: 1000,
          reverse: true,
          confirmationStatus: 'CONFIRMED',
        })
    ] = { transactions: [] };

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
