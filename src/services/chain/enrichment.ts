import { decodeLotteryDataSegment, atomsToQort } from '../lottery/decoder';

export interface PaymentTx {
  type: 'PAYMENT';
  sender: string;
  recipient: string;
  amount: number | string;
  timestamp: number; // ms
}

export interface WinnerInfo {
  winnerAddress?: string;
  payoutQort?: number;
}

export function deriveEntriesAndMinQort(
  dataSegment: ArrayBuffer | Uint8Array
): { entries: number; minQort: number } {
  const d = decodeLotteryDataSegment(dataSegment);
  return {
    entries: d.numberOfEntries,
    minQort: atomsToQort(d.minimumAmountAtoms),
  };
}

/** User is considered entered if they sent >= minQort before cutoff (inclusive). */
export function hasUserEntered(args: {
  userAddress: string;
  incomingPayments: PaymentTx[];
  minQort: number;
  cutoffTimestampMs: number;
  atAddress: string;
}): boolean {
  const {
    userAddress,
    incomingPayments,
    minQort,
    cutoffTimestampMs,
    atAddress,
  } = args;
  const lower = userAddress.toUpperCase();
  const at = atAddress.toUpperCase();
  return incomingPayments.some((tx) => {
    if (tx.type !== 'PAYMENT') return false;
    const isToAt = tx.recipient.toUpperCase() === at;
    const isFromUser = tx.sender.toUpperCase() === lower;
    if (!isToAt || !isFromUser) return false;
    if (tx.timestamp > cutoffTimestampMs) return false;
    const amt = typeof tx.amount === 'string' ? Number(tx.amount) : tx.amount;
    return amt >= minQort;
  });
}

/** Winner is inferred as the last outgoing PAYMENT from AT to a user around/after finish. */
export function selectWinnerFromPayouts(args: {
  atAddress: string;
  outgoingPayments: PaymentTx[];
}): WinnerInfo {
  const { atAddress, outgoingPayments } = args;
  const at = atAddress.toUpperCase();
  const payouts = outgoingPayments
    .filter((tx) => tx.type === 'PAYMENT' && tx.sender.toUpperCase() === at)
    .sort((a, b) => a.timestamp - b.timestamp);
  const last = payouts[payouts.length - 1];
  if (!last) return {};
  const amount =
    typeof last.amount === 'string' ? Number(last.amount) : last.amount;
  return { winnerAddress: last.recipient, payoutQort: amount };
}
