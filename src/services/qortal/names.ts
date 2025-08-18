// src/services/qortal/names.ts
/** Resolve primary Qortal name for an address via qortalRequest GET_ACCOUNT_NAMES. */
export async function getPrimaryName(address: string): Promise<string | undefined> {
  try {
    const qr = (globalThis as any).qortalRequest
    if (!qr) return undefined
    const res = await qr({
      action: 'GET_ACCOUNT_NAMES',
      address,
      limit: 20,
      offset: 0,
      reverse: false,
    })
    // Accept either an array or { names: [...] }
    const arr: any[] = Array.isArray(res) ? res : (Array.isArray(res?.names) ? res.names : [])
    if (!arr || arr.length === 0) return undefined
    const first = arr[0]
    if (typeof first === 'string') return first
    return first?.name || first?.qortalName || first?.value || first?.nameData?.name
  } catch {
    return undefined
  }
}
