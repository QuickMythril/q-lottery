import type { PaymentTx } from './enrichment';

export interface FetchJson {
  (path: string, params?: Record<string, any>): Promise<any>;
}

function toArray(res: any): any[] {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.transactions)) return res.transactions;
  return [];
}

function upper(v: any): string {
  return typeof v === 'string' ? v.toUpperCase() : '';
}

function pickString(obj: any, keys: string[]): string | undefined {
  for (const k of keys) {
    const v = obj?.[k];
    if (typeof v === 'string' && v) return v;
  }
  return undefined;
}

function normalizeMs(ts: any): number {
  const n = typeof ts === 'string' ? Number(ts) : ts;
  if (typeof n !== 'number' || !Number.isFinite(n)) return 0;
  // seconds → ms heuristic
  if (n > 1e9 && n < 1e12) return n * 1000;
  return n;
}

const SENDER_KEYS = ['sender', 'senderAddress', 'creatorAddress', 'creator', 'address'];
const RECIPIENT_KEYS = ['recipient', 'recipientAddress', 'toAddress', 'to'];

function involvesAddress(t: any, addrUpper: string): boolean {
  const s = upper(pickString(t, SENDER_KEYS));
  const r = upper(pickString(t, RECIPIENT_KEYS));
  return s === addrUpper || r === addrUpper;
}

function txSignature(t: any): string | undefined {
  const sig = t?.signature ?? t?.txSignature ?? t?.hash;
  return typeof sig === 'string' && sig ? sig : undefined;
}

function dedupeBySignature(items: any[]): any[] {
  const out: any[] = [];
  const seen = new Set<string>();
  for (const t of items) {
    const sig = txSignature(t);
    const key =
      sig ??
      `${t?.timestamp ?? t?.time ?? ''}:${t?.creatorAddress ?? t?.sender ?? ''}:${t?.recipient ?? ''}:${t?.amount ?? ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t);
  }
  return out;
}

function mapPaymentTx(t: any): PaymentTx {
  return {
    type: 'PAYMENT',
    sender: pickString(t, SENDER_KEYS) || '',
    recipient: pickString(t, RECIPIENT_KEYS) || '',
    amount:
      typeof t.amount === 'string'
        ? t.amount
        : (t.amount ?? t.amountQort ?? t.amountQORT ?? 0),
    timestamp: normalizeMs(t.timestamp ?? t.time ?? t.created),
  };
}

export function createCoreSearch(fetchJson: FetchJson) {
  const paymentTxCache = new Map<string, Promise<any[]>>();

  const listPaymentTxsForAddress = async (
    atAddress: string,
    limit: number
  ): Promise<any[]> => {
    const addr = String(atAddress || '');
    const addrUpper = addr.toUpperCase();
    const cacheKey = `${addrUpper}:${limit}`;
    const cached = paymentTxCache.get(cacheKey);
    if (cached) return cached;

    const p = (async () => {
      const common = {
        txType: 'PAYMENT',
        limit,
        reverse: true,
        confirmationStatus: 'CONFIRMED',
      };

      // Prefer address-filter query because many nodes ignore sender/recipient params.
      try {
        const res = await fetchJson('/transactions/search', {
          ...common,
          address: addr,
        });
        const items = toArray(res);
        const filtered = items.filter((t) => involvesAddress(t, addrUpper));
        // If the node ignores `address`, we'll get non-empty results that don't involve our address.
        if (items.length === 0 || filtered.length > 0) {
          return dedupeBySignature(filtered);
        }
      } catch {}

      const results: any[] = [];

      // Incoming payments (recipient filter variants)
      const tryIncoming = async (
        key: 'recipient' | 'recipientAddress'
      ): Promise<boolean> => {
        try {
          const res = await fetchJson('/transactions/search', {
            ...common,
            [key]: addr,
          });
          const items = toArray(res);
          const matched = items.filter(
            (t) => upper(pickString(t, RECIPIENT_KEYS)) === addrUpper
          );
          // If filter is ignored, items will be non-empty and matched will be 0.
          const applied = items.length === 0 || matched.length > 0;
          if (applied) results.push(...matched);
          return applied;
        } catch {}
        return false;
      };
      const incomingApplied = await tryIncoming('recipient');
      if (!incomingApplied) await tryIncoming('recipientAddress');

      // Outgoing payments (sender filter variants)
      const tryOutgoing = async (
        key: 'sender' | 'senderAddress'
      ): Promise<boolean> => {
        try {
          const res = await fetchJson('/transactions/search', {
            ...common,
            [key]: addr,
          });
          const items = toArray(res);
          const matched = items.filter(
            (t) => upper(pickString(t, SENDER_KEYS)) === addrUpper
          );
          const applied = items.length === 0 || matched.length > 0;
          if (applied) results.push(...matched);
          return applied;
        } catch {}
        return false;
      };
      const outgoingApplied = await tryOutgoing('sender');
      if (!outgoingApplied) await tryOutgoing('senderAddress');

      return dedupeBySignature(results);
    })();

    paymentTxCache.set(cacheKey, p);
    return p;
  };

  return {
    /** Returns the AT info JSON (expects creator, dataBytes, etc. depending on node version). */
    async getAtInfo(atAddress: string): Promise<any> {
      return fetchJson(`/at/${atAddress}`);
    },
    /** Payments sent to the AT. */
    async listIncomingPayments(
      atAddress: string,
      opts?: { limit?: number }
    ): Promise<PaymentTx[]> {
      const limit = typeof opts?.limit === 'number' ? opts.limit : 1000;
      const addrUpper = String(atAddress || '').toUpperCase();
      const raw = await listPaymentTxsForAddress(atAddress, limit);
      return raw
        .map(mapPaymentTx)
        .filter(
          (t) => t.recipient && t.recipient.toUpperCase() === addrUpper
        );
    },
    /** Payments sent from the AT (payouts). */
    async listOutgoingPayments(
      atAddress: string,
      opts?: { limit?: number }
    ): Promise<PaymentTx[]> {
      const limit = typeof opts?.limit === 'number' ? opts.limit : 1000;
      const addrUpper = String(atAddress || '').toUpperCase();
      const raw = await listPaymentTxsForAddress(atAddress, limit);
      return raw
        .map(mapPaymentTx)
        .filter((t) => t.sender && t.sender.toUpperCase() === addrUpper);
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
