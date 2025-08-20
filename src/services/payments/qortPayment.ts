// Thin wrapper for initiating QORT payments via the Hub bridge (qortalRequest)
// Aligned to SEND_COIN API (destinationAddress + coin: "QORT").
declare const qortalRequest: (payload: any) => Promise<any>;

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
    amount: amountQort,
    memo,
  };
  return qortalRequest(payload);
}
