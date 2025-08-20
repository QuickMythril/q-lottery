import { hasUserEntered, type PaymentTx } from '../chain/enrichment';
import { sendQortExactAmount } from '../payments/qortPayment';

export interface CanEnterArgs {
  userAddress: string;
  atAddress: string;
  minQort: number;
  cutoffTimestampMs: number;
  /** Provider that returns PAYMENT txs into the AT. */
  listIncomingPayments: (atAddress: string) => Promise<PaymentTx[]>;
}

export interface CanEnterResult {
  ok: boolean;
  reason?: string;
}

export async function canEnterLottery(
  args: CanEnterArgs
): Promise<CanEnterResult> {
  const {
    userAddress,
    atAddress,
    minQort,
    cutoffTimestampMs,
    listIncomingPayments,
  } = args;
  const incoming = await listIncomingPayments(atAddress);
  const already = hasUserEntered({
    userAddress,
    incomingPayments: incoming,
    minQort,
    cutoffTimestampMs,
    atAddress,
  });
  if (already) {
    return {
      ok: false,
      reason: 'You’ve already entered. Multiple payments don’t increase odds.',
    };
  }
  return { ok: true };
}

export interface EnterArgs {
  atAddress: string;
  minQort: number;
  /** Optional memo for wallet UI. */
  memo?: string;
  /** Injection point for sending, defaults to Hub sendQortExactAmount */
  sendFn?: (p: {
    to: string;
    amountQort: number;
    memo?: string;
  }) => Promise<any>;
}

export async function enterLottery(args: EnterArgs): Promise<any> {
  const { atAddress, minQort, memo, sendFn = sendQortExactAmount } = args;
  return sendFn({ to: atAddress, amountQort: minQort, memo });
}
