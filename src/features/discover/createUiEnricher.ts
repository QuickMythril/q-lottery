// src/features/discover/createUiEnricher.ts
import type { FetchJson } from '../../services/chain/coreSearch';
import type { LotteryDerived } from '../../models/augmented';
import { createLotteryEnricher } from '../../services/chain/enrichFromNode';

export function createUiEnricher(deps: {
  fetchJson: FetchJson;
  getBalance: (addr: string) => Promise<number>;
}) {
  const enrich = createLotteryEnricher({
    fetchJson: deps.fetchJson,
    getBalance: deps.getBalance,
  });
  return async function enrichForUi(args: {
    atAddress: string;
    cutoffTimestampMs?: number;
    windowStartMs?: number;
    windowEndMs?: number;
    userAddress?: string;
    fallbackMinQort?: number;
    allowFetchData?: boolean;
    dataSegment?: ArrayBuffer | Uint8Array;
  }): Promise<LotteryDerived> {
    return enrich(args as any);
  };
}
