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
    /** Returns raw data segment bytes via /at/{addr}/data if not present in /at/{addr}. */
    async getAtDataSegment(atAddress: string): Promise<Uint8Array | undefined> {
      try {
        const res = await fetchJson(`/at/${atAddress}/data`);
        const obj = res && typeof res === 'object' ? res : {};
        const b64 =
          obj.dataBytesBase64 || obj.dataBase64 || obj.data || obj.bytesBase64;
        const hex = obj.dataBytesHex || obj.dataHex || obj.bytesHex;
        if (typeof b64 === 'string') {
          // @ts-ignore
          const bin =
            typeof Buffer !== 'undefined'
              ? Buffer.from(b64, 'base64')
              : Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
          return bin instanceof Uint8Array ? bin : new Uint8Array(bin);
        }
        if (typeof hex === 'string') {
          const clean = hex.startsWith('0x') ? hex.slice(2) : hex;
          const len = Math.floor(clean.length / 2);
          const out = new Uint8Array(len);
          for (let i = 0; i < len; i++)
            out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
          return out;
        }
        if (Array.isArray(obj.dataBytes)) return new Uint8Array(obj.dataBytes);
      } catch {}
      return undefined;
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
