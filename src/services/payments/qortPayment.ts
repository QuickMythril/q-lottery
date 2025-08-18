// Thin wrapper for initiating QORT payments via the Hub bridge (qortalRequest)
declare const qortalRequest: (payload: any) => Promise<any>

export async function sendQortExactAmount(params: { to: string; amountQort: number; memo?: string }) {
  const { to, amountQort, memo } = params
  const payload = {
    action: 'SEND_QORT',
    destinationAddress: to,
    amount: amountQort,
    assetId: 0,
    memo
  }
  return qortalRequest(payload)
}
