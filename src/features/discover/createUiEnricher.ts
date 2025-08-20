// src/features/discover/createUiEnricher.ts
import type { FetchJson } from '../../services/chain/coreSearch';
import type { LotteryDerived } from '../../models/augmented';

function parseFirstNumber(text?: string | null): number | undefined {
  if (!text) return undefined;
  const m = text.replace(/,/g, '').match(/\d+(?:\.\d+)?/);
  if (!m) return undefined;
  const n = Number(m[0]);
  return Number.isFinite(n) ? n : undefined;
}

function inferMinFromDeploy(txs: any[]): number | undefined {
  const ds = txs
    .filter((t: any) => t?.type === 'DEPLOY_AT')
    .sort((a: any, b: any) => (b.timestamp || 0) - (a.timestamp || 0));
  for (const d of ds) {
    const tagNum = parseFirstNumber(d.tags || (d.tagline as any) || '');
    if (typeof tagNum === 'number' && tagNum > 0) return tagNum;
    const descNum = parseFirstNumber(d.description || '');
    if (typeof descNum === 'number' && descNum > 0) return descNum;
  }
  return undefined;
}

function inferMinFromIncoming(
  txs: any[],
  at: string,
  start?: number,
  end?: number
): number | undefined {
  const inc = txs.filter(
    (t: any) =>
      t?.type === 'PAYMENT' && (t.recipient === at || t.recipientAddress === at)
  );
  const counts = new Map<number, number>();
  for (const t of inc) {
    const ts = t.timestamp ?? 0;
    if (typeof start === 'number' && Number.isFinite(start) && ts < start)
      continue;
    if (typeof end === 'number' && Number.isFinite(end) && ts > end) continue;
    const amt = Number(t.amount);
    if (!Number.isFinite(amt) || amt <= 0) continue;
    counts.set(amt, (counts.get(amt) || 0) + 1);
  }
  let bestAmt: number | undefined;
  let bestCount = -1;
  for (const [amt, c] of counts) {
    if (c > bestCount) {
      bestCount = c;
      bestAmt = amt;
    }
  }
  return bestAmt && bestAmt > 0 ? bestAmt : undefined;
}

// Byte helpers
function fromBase64(b64: string): Uint8Array {
  if (!b64) return new Uint8Array();
  // @ts-ignore
  if (typeof Buffer !== 'undefined')
    return new Uint8Array(Buffer.from(b64, 'base64'));
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function fromHex(hex: string): Uint8Array {
  const clean = hex.startsWith('0x') ? hex.slice(2) : hex;
  const len = Math.floor(clean.length / 2);
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++)
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}
function extractDataSegmentBytes(info: any): Uint8Array | undefined {
  if (!info) return undefined;
  if (info.dataBytesBase64) return fromBase64(info.dataBytesBase64);
  if (info.dataBytesHex) return fromHex(info.dataBytesHex);
  if (typeof info.dataBytes === 'string') {
    try {
      return fromBase64(info.dataBytes);
    } catch {}
    try {
      return fromHex(info.dataBytes);
    } catch {}
  }
  if (info.dataBytes instanceof Uint8Array) return info.dataBytes;
  if (Array.isArray(info.dataBytes)) return new Uint8Array(info.dataBytes);
  return undefined;
}
function readU64BE(bytes: Uint8Array, offset: number): number {
  let x = 0n;
  for (let i = 0; i < 8; i++) {
    x = (x << 8n) | BigInt(bytes[offset + i] ?? 0);
  }
  return Number(x);
}

const QORT_ATOMS = 1e8;

export function createUiEnricher(deps: {
  fetchJson: FetchJson;
  getBalance: (addr: string) => Promise<number>;
}) {
  return async function enrichForUi(args: {
    atAddress: string;
    cutoffTimestampMs?: number;
    windowStartMs?: number;
    windowEndMs?: number;
    userAddress?: string;
    fallbackMinQort?: number;
  }): Promise<LotteryDerived> {
    const {
      atAddress,
      windowStartMs,
      windowEndMs,
      cutoffTimestampMs,
      userAddress,
    } = args;

    // All txs for the AT (any type) — used for DEPLOY_AT & AT payouts
    const res = await deps.fetchJson('/transactions/search', {
      address: atAddress,
      confirmationStatus: 'CONFIRMED',
      limit: 0,
    });
    const txs: any[] = Array.isArray((res as any)?.transactions)
      ? (res as any).transactions
      : Array.isArray(res)
        ? (res as any)
        : [];

    // Also fetch incoming payments with several parameter shapes, merge uniques
    async function fetchPaymentsTo(at: string): Promise<any[]> {
      const attempts = [
        {
          txType: 'PAYMENT',
          recipient: at,
          confirmationStatus: 'CONFIRMED',
          limit: 0,
        },
        {
          txType: 'PAYMENT',
          recipientAddress: at,
          confirmationStatus: 'CONFIRMED',
          limit: 0,
        },
        {
          txType: 'PAYMENT',
          address: at,
          confirmationStatus: 'CONFIRMED',
          limit: 0,
        },
      ];
      const seen = new Map<string, any>();
      for (const p of attempts) {
        try {
          const r = await deps.fetchJson('/transactions/search', p as any);
          const arr: any[] = Array.isArray((r as any)?.transactions)
            ? (r as any).transactions
            : Array.isArray(r)
              ? (r as any)
              : [];
          for (const t of arr) {
            const key =
              t.signature ||
              `${t.type}:${t.timestamp}:${t.creatorAddress || ''}:${t.amount || ''}`;
            if (!seen.has(key)) seen.set(key, t);
          }
        } catch {}
      }
      return Array.from(seen.values()).filter((t) => t?.type === 'PAYMENT');
    }
    const payments = await fetchPaymentsTo(atAddress);

    // Creator
    const creatorAddress: string | undefined = txs.find(
      (t) => t.type === 'DEPLOY_AT'
    )?.creatorAddress;

    // Winner & payout: last AT payout to someone (recipient is winner)
    const atPayouts = txs
      .filter((t: any) => t.type === 'AT' && t.atAddress === atAddress)
      .sort((a: any, b: any) => (a.timestamp || 0) - (b.timestamp || 0));
    const last = atPayouts[atPayouts.length - 1];
    const winnerAddress: string | undefined = last?.recipient;
    const payoutQort: number | undefined = last
      ? Number(last.amount)
      : undefined;

    // Min entry
    let minQort: number | undefined = undefined;
    if (typeof args.fallbackMinQort === 'number' && args.fallbackMinQort > 0) {
      minQort = args.fallbackMinQort;
    } else {
      minQort =
        inferMinFromDeploy(txs) ??
        inferMinFromIncoming(
          payments.length ? payments : txs,
          atAddress,
          windowStartMs,
          windowEndMs
        );
      if (!(typeof minQort === 'number' && minQort > 0)) {
        try {
          const atInfo = await deps.fetchJson(`/at/${atAddress}`);
          const data = extractDataSegmentBytes(atInfo);
          if (data && data.length >= 16) {
            const minimumAmountAtoms = readU64BE(data, 8); // u64 index 1
            if (Number.isFinite(minimumAmountAtoms) && minimumAmountAtoms > 0) {
              minQort = minimumAmountAtoms / QORT_ATOMS;
            }
          }
        } catch {}
      }
    }

    // Entries: unique senders with amount >= min inside window
    let entries: number | undefined = undefined;
    const eps = 1e-8;
    if (typeof minQort === 'number' && minQort > 0) {
      const inc = (payments.length ? payments : txs).filter(
        (t: any) =>
          t.type === 'PAYMENT' &&
          (t.recipient === atAddress || t.recipientAddress === atAddress)
      );
      const seen = new Set<string>();
      for (const t of inc) {
        const amt = Number(t.amount);
        const ts = t.timestamp ?? 0;
        const end =
          typeof windowEndMs === 'number' ? windowEndMs : cutoffTimestampMs;
        if (
          typeof windowStartMs === 'number' &&
          Number.isFinite(windowStartMs) &&
          ts < windowStartMs
        )
          continue;
        if (typeof end === 'number' && Number.isFinite(end) && ts > end)
          continue;
        if (!(amt + eps >= minQort)) continue;
        const snd = (
          t.sender ||
          t.creatorAddress ||
          t.senderAddress ||
          ''
        ).toUpperCase();
        if (!snd) continue;
        if (!seen.has(snd)) seen.add(snd);
      }
      entries = seen.size;
    }

    // Pot
    const potQort = await deps.getBalance(atAddress);

    // User entered
    let userEntered: boolean | undefined = undefined;
    if (userAddress && typeof minQort === 'number' && minQort > 0) {
      const inc = (payments.length ? payments : txs).filter(
        (t: any) =>
          t.type === 'PAYMENT' &&
          (t.recipient === atAddress || t.recipientAddress === atAddress)
      );
      const userU = userAddress.toUpperCase();
      userEntered = inc.some((t: any) => {
        const amt = Number(t.amount);
        const ts = t.timestamp ?? 0;
        const end =
          typeof windowEndMs === 'number' ? windowEndMs : cutoffTimestampMs;
        const snd = (
          t.sender ||
          t.creatorAddress ||
          t.senderAddress ||
          ''
        ).toUpperCase();
        if (snd !== userU) return false;
        if (
          typeof windowStartMs === 'number' &&
          Number.isFinite(windowStartMs) &&
          ts < windowStartMs
        )
          return false;
        if (typeof end === 'number' && Number.isFinite(end) && ts > end)
          return false;
        if (!(amt + eps >= minQort!)) return false;
        return true;
      });
    }

    const derived: LotteryDerived = {
      creatorAddress,
      entries,
      winnerAddress,
      potQort,
      payoutQort,
      userEntered,
    };
    return derived;
  };
}
