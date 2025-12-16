import type { LotteryDerived } from '../../models/augmented';
import {
  deriveEntriesAndMinQort,
  hasUserEntered,
  type PaymentTx,
} from './enrichment';

export interface EnrichDeps {
  getBalance: (address: string) => Promise<number>;
  getCreator: (atAddress: string) => Promise<string | undefined>;
  getIncomingPayments: (atAddress: string) => Promise<PaymentTx[]>;
  // NOTE: we accept AT-type txs here too for payout selection (union typed locally)
  getOutgoingPayments: (atAddress: string) => Promise<
    (
      | PaymentTx
      | {
          type: 'AT';
          atAddress: string;
          recipient: string;
          amount: number | string;
          timestamp: number;
        }
    )[]
  >;
}

export interface EnrichArgs {
  atAddress: string;
  dataSegment?: ArrayBuffer | Uint8Array;
  /** If provided alone, we'll filter entries by <= cutoff.
   * Prefer passing windowStartMs + windowEndMs for inclusive window filtering. */
  cutoffTimestampMs?: number;
  windowStartMs?: number;
  windowEndMs?: number;
  userAddress?: string;
  fallbackMinQort?: number;
  deps: EnrichDeps;
}

function pickWinnerFromOutTxs(
  atAddress: string,
  outTxs: (
    | PaymentTx
    | {
        type: 'AT';
        atAddress: string;
        recipient: string;
        amount: number | string;
        timestamp: number;
      }
  )[]
) {
  const at = atAddress.toUpperCase();
  const norm = outTxs
    .filter((t: any) => {
      if (t.type === 'AT') return t.atAddress?.toUpperCase() === at;
      return t.type === 'PAYMENT' && t.sender?.toUpperCase() === at;
    })
    .sort((a: any, b: any) => a.timestamp - b.timestamp);
  const last: any = norm[norm.length - 1];
  if (!last)
    return {
      winnerAddress: undefined,
      payoutQort: undefined as number | undefined,
    };
  const payoutQort =
    typeof last.amount === 'string' ? Number(last.amount) : last.amount;
  const winnerAddress =
    last.type === 'AT' ? last.recipient : (last as any).recipient;
  return { winnerAddress, payoutQort };
}

/** Produces derived fields; tolerant when data bytes are unavailable. */
export async function enrichLottery(args: EnrichArgs): Promise<LotteryDerived> {
  const {
    atAddress,
    dataSegment,
    cutoffTimestampMs,
    windowStartMs,
    windowEndMs,
    userAddress,
    fallbackMinQort,
    deps,
  } = args;
  let entries: number | undefined;
  let minQort: number | undefined;

  try {
    if (dataSegment) {
      const d = deriveEntriesAndMinQort(dataSegment);
      entries = d.entries;
      minQort = d.minQort;
    }
  } catch {}

  if (typeof minQort !== 'number' && typeof fallbackMinQort === 'number') {
    minQort = fallbackMinQort;
  }

  const [balance, creator, incoming, outgoing] = await Promise.all([
    deps.getBalance(atAddress),
    deps.getCreator(atAddress),
    deps.getIncomingPayments(atAddress),
    deps.getOutgoingPayments(atAddress),
  ]);

  if (typeof minQort === 'number') {
    const at = atAddress.toUpperCase();
    const computedEntries = incoming.filter((tx: any) => {
      if (tx.type !== 'PAYMENT') return false;
      if (tx.recipient?.toUpperCase() !== at) return false;
      const amt = typeof tx.amount === 'string' ? Number(tx.amount) : tx.amount;
      if (!(amt >= minQort)) return false;
      const t = tx.timestamp ?? 0;
      if (
        typeof windowStartMs === 'number' &&
        Number.isFinite(windowStartMs) &&
        t < windowStartMs
      )
        return false;
      if (
        typeof windowEndMs === 'number' &&
        Number.isFinite(windowEndMs) &&
        t > windowEndMs
      )
        return false;
      if (
        typeof cutoffTimestampMs === 'number' &&
        Number.isFinite(cutoffTimestampMs) &&
        t > cutoffTimestampMs
      )
        return false;
      return true;
    }).length;

    if (typeof entries !== 'number' || (entries === 0 && computedEntries > 0)) {
      entries = computedEntries;
    }
  }

  const potQort = balance;
  const { winnerAddress, payoutQort } = pickWinnerFromOutTxs(
    atAddress,
    outgoing as any
  );

  let userEntered: boolean | undefined = undefined;
  if (userAddress && typeof minQort === 'number') {
    userEntered = hasUserEntered({
      userAddress,
      incomingPayments: incoming,
      minQort,
      cutoffTimestampMs:
        typeof windowEndMs === 'number'
          ? windowEndMs
          : typeof cutoffTimestampMs === 'number'
            ? cutoffTimestampMs
            : Number.POSITIVE_INFINITY,
      atAddress,
    });
  }

  return {
    // Fields that may be filled by higher-level adapters; provide defaults to satisfy type
    endsAt: undefined,
    name: undefined,
    description: undefined,
    tags: undefined,
    startedAt: undefined,
    minQort,
    // Derived values computed here
    creatorAddress: creator,
    entries,
    winnerAddress,
    potQort,
    payoutQort,
    userEntered,
  } as LotteryDerived;
}
