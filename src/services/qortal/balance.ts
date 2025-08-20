// Wrapper to fetch AT/account balance via Hub bridge
declare const qortalRequest: (payload: any) => Promise<any>;

export async function getQortBalance(address: string): Promise<number> {
  const res = await qortalRequest({ action: 'GET_BALANCE', address });
  // Hub typically returns a number (QORT), but tolerate string
  const n =
    typeof res === 'number'
      ? res
      : typeof res === 'string'
        ? Number(res)
        : (res?.balance ?? res);
  if (typeof n !== 'number' || Number.isNaN(n))
    throw new Error('Invalid GET_BALANCE response');
  return n;
}
