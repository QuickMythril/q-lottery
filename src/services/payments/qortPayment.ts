// Thin wrapper for initiating QORT payments via the Hub bridge
// Uses the shared qortal() accessor to ensure helpful errors if unavailable.
import { qortal } from '../../lib/qortal';

export async function sendQortExactAmount(params: {
  to: string;
  amountQort: number;
  memo?: string;
}) {
  const { to, amountQort, memo } = params;
  const payload = {
    action: 'SEND_COIN',
    coin: 'QORT',
    destinationAddress: to,
    // Use numeric value with typical precision; Hub accepts number for QORT amount
    amount: Number(Number(amountQort).toFixed(8)),
    memo,
  };
  return qortal()(payload);
}
