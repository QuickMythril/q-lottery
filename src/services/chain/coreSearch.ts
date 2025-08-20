import type { PaymentTx } from './enrichment';

export interface FetchJson {
  (path: string, params?: Record<string, any>): Promise<any>;
}

export function createCoreSearch(fetchJson: FetchJson) {
  return {
    /** Returns the AT info JSON (expects creator, dataBytes, etc. depending on node version). */
    async getAtInfo(atAddress: string): Promise<any> {
      return fetchJson(`/at/${atAddress}`);
    },
    /** Payments sent to the AT. */
    async listIncomingPayments(atAddress: string): Promise<PaymentTx[]> {
      const res = await fetchJson('/transactions/search', {
        txType: 'PAYMENT',
        recipient: atAddress,
        limit: 1000,
        reverse: true,
        confirmationStatus: 'CONFIRMED',
      });
      const items = Array.isArray(res?.transactions) ? res.transactions : res;
      return items.map((t: any) => ({
        type: 'PAYMENT',
        sender: t.sender || t.creatorAddress || t.address || t.senderAddress,
        recipient: t.recipient || t.recipientAddress || atAddress,
        amount:
          typeof t.amount === 'string'
            ? t.amount
            : (t.amount ?? t.amountQort ?? t.amountQORT ?? 0),
        timestamp: t.timestamp ?? t.time ?? t.created,
      }));
    },
    /** Payments sent from the AT (payouts). */
    async listOutgoingPayments(atAddress: string): Promise<PaymentTx[]> {
      const res = await fetchJson('/transactions/search', {
        txType: 'PAYMENT',
        sender: atAddress,
        limit: 1000,
        reverse: true,
        confirmationStatus: 'CONFIRMED',
      });
      const items = Array.isArray(res?.transactions) ? res.transactions : res;
      return items.map((t: any) => ({
        type: 'PAYMENT',
        sender: t.sender || t.creatorAddress || atAddress,
        recipient: t.recipient || t.recipientAddress,
        amount:
          typeof t.amount === 'string'
            ? t.amount
            : (t.amount ?? t.amountQort ?? t.amountQORT ?? 0),
        timestamp: t.timestamp ?? t.time ?? t.created,
      }));
    },
    /** Creator address for the AT, via /at/{addr}. */
    async getCreator(atAddress: string): Promise<string | undefined> {
      const info = await fetchJson(`/at/${atAddress}`);
      return (
        info?.creator || info?.creatorAddress || info?.creatorPublicKeyAddress
      );
    },
  };
}

/** Single-call address search that returns mixed tx types (DEPLOY_AT, PAYMENT, AT, etc.) */
export function createAddressSearch(fetchJson: FetchJson) {
  return {
    async listAddressTransactions(address: string): Promise<any[]> {
      const res = await fetchJson('/transactions/search', {
        address,
        confirmationStatus: 'CONFIRMED',
        limit: 0,
      });
      return Array.isArray(res?.transactions)
        ? res.transactions
        : Array.isArray(res)
          ? res
          : [];
    },
  };
}
