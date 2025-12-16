import {
  createCoreSearch,
  createAddressSearch,
  type FetchJson,
} from './coreSearch';
import { enrichLottery } from './enrichedAdapter';
import type { LotteryDerived } from '../../models/augmented';
import { decodeLotteryDataSegment, atomsToQort } from '../lottery/decoder';
import type { PaymentTx } from './enrichment';

/** Decode base64 to bytes */
function fromBase64(b64: string): Uint8Array {
  if (!b64) return new Uint8Array();
  // @ts-ignore Buffer in browsers may be undefined
  if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(b64, 'base64'));
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Decode hex to bytes */
function fromHex(hex: string): Uint8Array {
  const clean = hex.startsWith('0x') ? hex.slice(2) : hex;
  const len = Math.floor(clean.length / 2);
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}

/** Extract raw data segment bytes from /at/{addr} info. */
export function extractDataSegmentBytes(info: any): Uint8Array {
  if (!info) throw new Error('AT info missing');
  const pick = (o: any, ...keys: string[]) => {
    for (const k of keys) {
      if (o && o[k] != null) return o[k];
    }
    return undefined;
  };
  // common base64 fields seen across nodes
  const b64 =
    pick(info, 'dataBytesBase64', 'dataBase64', 'bytesBase64', 'base64', 'dataB64', 'data') ??
    (typeof info.dataBytes === 'string' ? info.dataBytes : undefined);
  if (typeof b64 === 'string') {
    try { return fromBase64(b64); } catch {}
  }
  // hex variants
  const hex =
    pick(info, 'dataBytesHex', 'dataHex', 'bytesHex', 'hex') ??
    (typeof info.dataBytes === 'string' ? info.dataBytes : undefined);
  if (typeof hex === 'string') {
    try { return fromHex(hex); } catch {}
  }
  // typed array / array
  if (info.dataBytes instanceof Uint8Array) return info.dataBytes;
  if (Array.isArray(info.dataBytes)) return new Uint8Array(info.dataBytes);
  // nested structures sometimes embed under 'data' object
  if (info.data && (info.data.base64 || info.data.bytesBase64 || info.data.hex || info.data.bytesHex)) {
    const nested = extractDataSegmentBytes(info.data);
    if (nested && nested.length) return nested;
  }
  throw new Error('AT info does not include data bytes');
}

export interface CreateEnricherDeps {
  fetchJson: FetchJson;
  getBalance: (address: string) => Promise<number>;
}

function parseFirstNumber(text?: string | null): number | undefined {
  if (!text) return undefined;
  const m = text.replace(/,/g, '').match(/\d+(?:\.\d+)?/);
  if (!m) return undefined;
  const n = Number(m[0]);
  if (!Number.isFinite(n)) return undefined;
  return n;
}

function normalizeTxTimestampMs(ts: any): number {
  const n = typeof ts === 'string' ? Number(ts) : ts;
  if (typeof n !== 'number' || !Number.isFinite(n)) return 0;
  return n > 1e9 && n < 1e12 ? n * 1000 : n;
}

function isValidDateMs(tsMs: number): boolean {
  if (typeof tsMs !== 'number' || !Number.isFinite(tsMs) || tsMs <= 0)
    return false;
  const t = new Date(tsMs).getTime();
  return Number.isFinite(t);
}

function toPaymentTx(raw: any): PaymentTx | null {
  if (!raw || raw.type !== 'PAYMENT') return null;
  const sender =
    raw.sender || raw.creatorAddress || raw.address || raw.senderAddress;
  const recipient = raw.recipient || raw.recipientAddress || raw.toAddress;
  if (typeof sender !== 'string' || !sender) return null;
  if (typeof recipient !== 'string' || !recipient) return null;
  const amount =
    typeof raw.amount === 'string'
      ? raw.amount
      : (raw.amount ?? raw.amountQort ?? raw.amountQORT ?? 0);
  return {
    type: 'PAYMENT',
    sender,
    recipient,
    amount,
    timestamp: normalizeTxTimestampMs(raw.timestamp ?? raw.time ?? raw.created),
  };
}

/** Fallback min entry inference from DEPLOY_AT tags/description. */
function inferMinQortFromDeployTxs(txs: any[]): number | undefined {
  const deploys = (txs || []).filter((t: any) => t?.type === 'DEPLOY_AT');
  for (const d of deploys) {
    // tags can be string or array
    const tags = Array.isArray(d.tags) ? d.tags.join(',') : (typeof d.tags === 'string' ? d.tags : '');
    const tagNum = parseFirstNumber(tags || d.tagline || '');
    if (typeof tagNum === 'number' && tagNum > 0) return tagNum;
    const descNum = parseFirstNumber(d.description || '');
    if (typeof descNum === 'number' && descNum > 0) return descNum;
  }
  return undefined;
}

export function createLotteryEnricher(deps: CreateEnricherDeps) {
  return async function enrichFromAt(args: {
    atAddress: string;
    cutoffTimestampMs?: number;
    windowStartMs?: number;
    windowEndMs?: number;
    userAddress?: string;
    /** Use if caller already derived a min and wants to avoid extra parsing. */
    fallbackMinQort?: number;
    /** If true, tries /at/{addr}/data when info lacks data bytes. */
    allowFetchData?: boolean;
  }): Promise<LotteryDerived> {
    const {
      atAddress,
      cutoffTimestampMs = Number.MAX_SAFE_INTEGER,
      windowStartMs,
      windowEndMs,
      userAddress,
      fallbackMinQort,
      allowFetchData,
    } = args;

    // Core lookups
    const core = createCoreSearch(deps.fetchJson);
    const addrSearch = createAddressSearch(deps.fetchJson);

    const [info, txs] = await Promise.all([
      core.getAtInfo(atAddress),
      addrSearch.listAddressTransactions(atAddress),
    ]);

    // Data segment (prefer info; optionally fall back to /at/{addr}/data)
    let dataSegment: Uint8Array | undefined;
    try { dataSegment = extractDataSegmentBytes(info); } catch {}
    if (!dataSegment && allowFetchData) {
      try { dataSegment = await core.getAtDataSegment(atAddress); } catch {}
    }

    // Decode what we can from data segment
    let decoded: any | undefined;
    try { decoded = dataSegment ? decodeLotteryDataSegment(dataSegment) : undefined; } catch {}

    const sleepMinutes: number | undefined = decoded?.sleepMinutes;
    const explicitUntil: number | undefined = decoded?.sleepUntilTimestamp;

    // Min entry from data or DEPLOY_AT or provided fallback
    const minFromData: number | undefined =
      decoded?.minimumAmountAtoms != null ? atomsToQort(decoded.minimumAmountAtoms as any) : undefined;
    const minFromTxs: number | undefined =
      typeof fallbackMinQort === 'number' && fallbackMinQort > 0
        ? fallbackMinQort
        : inferMinQortFromDeployTxs(txs);
    const effectiveMin = (typeof minFromData === 'number' && minFromData > 0) ? minFromData : minFromTxs;

    // Deploy metadata
    const depTx = (txs || []).find((t: any) => t?.type === 'DEPLOY_AT');
    const metaName: string | undefined = depTx?.name ? String(depTx.name) : undefined;
    const metaDesc: string | undefined = depTx?.description ? String(depTx.description) : undefined;
    let metaTags: string[] | undefined;
    if (Array.isArray(depTx?.tags)) metaTags = depTx!.tags as string[];
    else if (typeof depTx?.tags === 'string') {
      metaTags = String(depTx!.tags).split(',').map((s) => s.trim()).filter(Boolean);
    }

    // Start timestamp (normalize to ms)
    const rawStart =
      typeof windowStartMs === 'number' && Number.isFinite(windowStartMs)
        ? windowStartMs
        : (info as any)?.creation;
    const startTs: number | undefined =
      typeof rawStart === 'number'
        ? (rawStart > 1e9 && rawStart < 1e12 ? rawStart * 1000 : rawStart)
        : undefined;

    const fromStart: number | undefined =
      typeof startTs === 'number' &&
      Number.isFinite(startTs) &&
      typeof sleepMinutes === 'number' &&
      Number.isFinite(sleepMinutes) &&
      sleepMinutes > 0
        ? startTs + sleepMinutes * 60_000
        : undefined;

    const explicitPlausible =
      typeof explicitUntil === 'number' &&
      Number.isFinite(explicitUntil) &&
      isValidDateMs(explicitUntil) &&
      (typeof startTs !== 'number' || explicitUntil >= startTs) &&
      (typeof fromStart !== 'number' ||
        Math.abs(explicitUntil - fromStart) <= 48 * 60 * 60 * 1000);

    // End time: prefer explicit absolute timestamp when plausible, else start + sleepMinutes
    let endsAtDerived: number | undefined;
    if (explicitPlausible) {
      endsAtDerived = explicitUntil;
    } else if (typeof fromStart === 'number' && isValidDateMs(fromStart)) {
      endsAtDerived = fromStart;
    }

    // Prefer reusing the address-scoped tx list (DEPLOY_AT + PAYMENT + AT) to avoid
    // extra /transactions/search calls that some nodes don't filter correctly.
    const atUpper = atAddress.toUpperCase();
    const allPayments = (txs || [])
      .map(toPaymentTx)
      .filter(Boolean) as PaymentTx[];
    const incomingPayments = allPayments.filter(
      (t) => t.recipient.toUpperCase() === atUpper
    );
    const outgoingPayments = allPayments.filter(
      (t) => t.sender.toUpperCase() === atUpper
    );
    const atPayouts = (txs || [])
      .filter(
        (t: any) =>
          t?.type === 'AT' && String(t.atAddress || '').toUpperCase() === atUpper
      )
      .map((t: any) => ({
        type: 'AT' as const,
        atAddress,
        recipient: t.recipient,
        amount: t.amount,
        timestamp: normalizeTxTimestampMs(t.timestamp ?? t.time ?? t.created),
      }));

    const effectiveWindowStartMs =
      typeof startTs === 'number' ? startTs : windowStartMs;
    const effectiveWindowEndMs =
      typeof endsAtDerived === 'number' ? endsAtDerived : windowEndMs;

    // Enrich via core providers and supplement payouts via address search
    const base = await enrichLottery({
      atAddress,
      dataSegment,
      cutoffTimestampMs,
      windowStartMs: effectiveWindowStartMs,
      windowEndMs: effectiveWindowEndMs,
      userAddress,
      fallbackMinQort: effectiveMin,
      deps: {
        getBalance: deps.getBalance,
        getCreator: async () => {
          const fromAddr = depTx?.creatorAddress;
          if (fromAddr) return fromAddr;
          return (
            info?.creator ||
            info?.creatorAddress ||
            info?.creatorPublicKeyAddress ||
            undefined
          );
        },
        getIncomingPayments: async () => incomingPayments,
        getOutgoingPayments: async () => [...outgoingPayments, ...atPayouts],
      },
    });

    return {
      ...base,
      minQort: typeof effectiveMin === 'number' ? effectiveMin : base.minQort,
      endsAt: typeof endsAtDerived === 'number' ? endsAtDerived : base.endsAt,
      name: metaName ?? base.name,
      description: metaDesc ?? base.description,
      tags: metaTags ?? base.tags,
      startedAt: typeof startTs === 'number' ? startTs : base.startedAt,
    } as LotteryDerived;
  };
}
