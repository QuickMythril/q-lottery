import {
  createCoreSearch,
  createAddressSearch,
  type FetchJson,
} from './coreSearch';
import { enrichLottery } from './enrichedAdapter';
import type { LotteryDerived } from '../../models/augmented';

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

/** Extract raw data segment bytes from /at/{addr} info. */
export function extractDataSegmentBytes(info: any): Uint8Array {
  if (!info) throw new Error('AT info missing');
  if (info.dataBytesBase64) return fromBase64(info.dataBytesBase64);
  if (info.dataBytesHex) return fromHex(info.dataBytesHex);
  if (typeof info.dataBytes === 'string') {
    try {
      return fromBase64(info.dataBytes);
    } catch {}
    return fromHex(info.dataBytes);
  }
  if (info.dataBytes instanceof Uint8Array) return info.dataBytes;
  if (Array.isArray(info.dataBytes)) return new Uint8Array(info.dataBytes);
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
function inferMinQortFromDeployTxs(txs: any[]): number | undefined {
  const deploys = txs.filter((t) => t?.type === 'DEPLOY_AT');
  deploys.sort((a: any, b: any) => (b.timestamp || 0) - (a.timestamp || 0));
  for (const d of deploys) {
    const tagNum = parseFirstNumber(d.tags || d.tagline || '');
    if (typeof tagNum === 'number' && tagNum > 0) return tagNum;
    const descNum = parseFirstNumber(d.description || '');
    if (typeof descNum === 'number' && descNum > 0) return descNum;
  }
  return undefined;
}

export function createLotteryEnricher(deps: CreateEnricherDeps) {
  const core = createCoreSearch(deps.fetchJson);
  const addrSearch = createAddressSearch(deps.fetchJson);
  return async function enrichFromAt(args: {
    atAddress: string;
    cutoffTimestampMs?: number;
    windowStartMs?: number;
    windowEndMs?: number;
    userAddress?: string;
    /** Optional minQort to use if data bytes are unavailable. */
    fallbackMinQort?: number;
  }): Promise<LotteryDerived> {
    const {
      atAddress,
      cutoffTimestampMs,
      windowStartMs,
      windowEndMs,
      userAddress,
    } = args;
    // Fetch in parallel
    const [info, txs] = await Promise.all([
      core.getAtInfo(atAddress),
      addrSearch.listAddressTransactions(atAddress).catch(() => [] as any[]),
    ]);
    let dataSegment: Uint8Array | undefined = undefined;
    try {
      dataSegment = extractDataSegmentBytes(info);
    } catch {}

    const minFromTxs =
      typeof args.fallbackMinQort === 'number' && args.fallbackMinQort > 0
        ? args.fallbackMinQort
        : inferMinQortFromDeployTxs(txs);

    return enrichLottery({
      atAddress,
      dataSegment,
      cutoffTimestampMs,
      windowStartMs,
      windowEndMs,
      userAddress,
      fallbackMinQort: minFromTxs,
      deps: {
        getBalance: deps.getBalance,
        // Prefer DEPLOY_AT creator from the address search; fall back to /at/{addr}
        getCreator: async () => {
          const fromAddr = txs.find(
            (t: any) => t.type === 'DEPLOY_AT'
          )?.creatorAddress;
          if (fromAddr) return fromAddr;
          return core.getCreator(atAddress);
        },
        // Keep core endpoints (satisfies existing tests). Address search is a supplement.
        getIncomingPayments: (a) => core.listIncomingPayments(a),
        getOutgoingPayments: async (a) => {
          const coreOut = await core.listOutgoingPayments(a);
          // Add AT-type payouts from the address search, if any
          const atPayouts = (txs || [])
            .filter((t: any) => t.type === 'AT' && t.atAddress === a)
            .map((t: any) => ({
              type: 'AT' as const,
              atAddress: a,
              recipient: t.recipient,
              amount: t.amount,
              timestamp: t.timestamp,
            }));
          return [...coreOut, ...atPayouts] as any;
        },
      },
    });
  };
}
