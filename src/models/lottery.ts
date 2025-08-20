// Domain models for Q-Lottery v1.0
export interface LotteryListItem {
  atAddress: string;
  name: string;
  type: 'LOTTERY';
  minQort: number;
  windowMinutes: number;
  startedAt?: number; // unix ms
  endsAt?: number; // unix ms
  status: 'active' | 'ended' | 'unknown';
  tags?: string[];
}

export interface LotteryDetails extends LotteryListItem {
  description?: string;
  creationBytesHash?: string;
  bestDistanceHex?: string;
  seedPotQort?: number;
  rulesSummary?: string;
}

export interface EnterAction {
  atAddress: string;
  amountQort: number;
  canEnter: boolean;
  reasonIfBlocked?: string;
}

export interface ErrorModel {
  code: string;
  message: string;
  hint?: string;
  cause?: unknown;
}
