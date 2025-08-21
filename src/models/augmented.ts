// v1.1 derived/augmented types for Q-Lottery
// Keep this file free of runtime imports to avoid circular deps.
import type { LotteryDetails } from './lottery';

/** Fields we derive/enrich at runtime and surface in UI. */
export interface LotteryDerived {
  endsAt: any;
  name: string | undefined;
  description: string | undefined;
  tags: string[] | undefined;
  startedAt: any;
  minQort: any;
  /** Deployer/creator address of the AT (from DEPLOY_AT tx). */
  creatorAddress?: string;
  /** Number of qualifying entries (>= minimum) observed by the AT. */
  entries?: number;
  /** Final winner after finish, or current best candidate while open. */
  winnerAddress?: string;
  /** Current pot; while open prefer GET_BALANCE(address), else sum qualifying txs. */
  potQort?: number;
  /** Final payout once ended (from final AT -> user PAYMENT). */
  payoutQort?: number;
  /** Whether the authenticated user has already entered (qualifying payment). */
  userEntered?: boolean;
}

/** Convenience type for consumers targeting the v1.1 surface. */
export type LotteryDetailsV11 = LotteryDetails & LotteryDerived;
