import { describe, it, expect } from 'vitest';
import { createAddressSearch } from '../coreSearch';

const fakeFetch =
  (db: Record<string, any>) => async (path: string, params?: any) => {
    const key = path + (params ? JSON.stringify(params) : '');
    return db[key];
  };

describe('createAddressSearch', () => {
  it('returns mixed txs for an address', async () => {
    const db: any = {};
    const addr = 'QAT';
    db[
      '/transactions/search' +
        JSON.stringify({
          address: addr,
          confirmationStatus: 'CONFIRMED',
          limit: 0,
        })
    ] = [
      { type: 'DEPLOY_AT', creatorAddress: 'QCREATOR' },
      {
        type: 'PAYMENT',
        recipient: addr,
        sender: 'QA',
        amount: 1.0,
        timestamp: 1,
      },
      {
        type: 'AT',
        atAddress: addr,
        recipient: 'QWIN',
        amount: 2.0,
        timestamp: 2,
      },
    ];
    const search = createAddressSearch(fakeFetch(db) as any);
    const res = await search.listAddressTransactions(addr);
    expect(res.length).toBe(3);
    expect(res[0].type).toBe('DEPLOY_AT');
  });
});
