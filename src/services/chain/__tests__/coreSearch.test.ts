import { describe, it, expect } from 'vitest';
import { createCoreSearch } from '../coreSearch';

const fakeFetch =
  (db: Record<string, any>) => async (path: string, params?: any) => {
    const key = path + (params ? JSON.stringify(params) : '');
    return db[key];
  };

describe('createCoreSearch', () => {
  it('maps incoming payments', async () => {
    const db: any = {};
    db[
      '/transactions/search' +
        JSON.stringify({
          txType: 'PAYMENT',
          limit: 1000,
          reverse: true,
          confirmationStatus: 'CONFIRMED',
          address: 'QAT',
        })
    ] = [
      { sender: 'QA', recipient: 'QAT', amount: 2.5, timestamp: 1000 },
      { sender: 'QB', recipient: 'QAT', amount: '3.0', timestamp: 2000 },
    ];
    const search = createCoreSearch(fakeFetch(db) as any);
    const res = await search.listIncomingPayments('QAT');
    expect(res.length).toBe(2);
    expect(res[1].amount).toBe('3.0');
  });

  it('maps outgoing payments', async () => {
    const db: any = {};
    db[
      '/transactions/search' +
        JSON.stringify({
          txType: 'PAYMENT',
          limit: 1000,
          reverse: true,
          confirmationStatus: 'CONFIRMED',
          address: 'QAT',
        })
    ] = [{ sender: 'QAT', recipient: 'QW', amount: 5.0, timestamp: 3000 }];
    const search = createCoreSearch(fakeFetch(db) as any);
    const res = await search.listOutgoingPayments('QAT');
    expect(res[0].recipient).toBe('QW');
    expect(res[0].amount).toBe(5.0);
  });

  it('falls back when address filter is ignored', async () => {
    const db: any = {};
    // Address query returns payments not involving QAT, simulating a node that ignores `address`
    db[
      '/transactions/search' +
        JSON.stringify({
          txType: 'PAYMENT',
          limit: 1000,
          reverse: true,
          confirmationStatus: 'CONFIRMED',
          address: 'QAT',
        })
    ] = [{ sender: 'QA', recipient: 'QB', amount: 1, timestamp: 1 }];
    // Recipient query works
    db[
      '/transactions/search' +
        JSON.stringify({
          txType: 'PAYMENT',
          limit: 1000,
          reverse: true,
          confirmationStatus: 'CONFIRMED',
          recipient: 'QAT',
        })
    ] = [{ sender: 'QA', recipient: 'QAT', amount: 2, timestamp: 2 }];
    // Sender query returns empty (no outgoing)
    db[
      '/transactions/search' +
        JSON.stringify({
          txType: 'PAYMENT',
          limit: 1000,
          reverse: true,
          confirmationStatus: 'CONFIRMED',
          sender: 'QAT',
        })
    ] = [];

    const search = createCoreSearch(fakeFetch(db) as any);
    const incoming = await search.listIncomingPayments('QAT');
    expect(incoming.length).toBe(1);
    expect(incoming[0].recipient).toBe('QAT');
  });

  it('reads creator from /at/{addr}', async () => {
    const db: any = {};
    // No params => key is just the path
    db['/at/QAT'] = { creator: 'QCREATOR' };
    const search = createCoreSearch(fakeFetch(db) as any);
    const c = await search.getCreator('QAT');
    expect(c).toBe('QCREATOR');
  });
});
