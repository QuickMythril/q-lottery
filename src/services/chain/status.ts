// src/services/chain/status.ts
export type AtFlags = {
  isSleeping: boolean;
  isFinished: boolean;
  hadFatalError: boolean;
  isFrozen?: boolean;
};
export type LotteryStatus = 'Open' | 'Paying' | 'Closed' | 'Failed';

export function mapLotteryStatus(f: AtFlags): LotteryStatus {
  if (f.hadFatalError) return 'Failed';
  if (f.isFinished) return 'Closed';
  if (f.isSleeping) return 'Open';
  return 'Paying';
}
