// src/services/qortal/names.ts
/** Resolve primary Qortal name for an address via qortalRequest GET_ACCOUNT_NAMES. */
export async function getPrimaryName(
  address: string
): Promise<string | undefined> {
  try {
    const qr = (globalThis as any).qortalRequest;
    if (!qr) return undefined;
    const res = await qr({
      action: 'GET_ACCOUNT_NAMES',
      address,
      limit: 20,
      offset: 0,
      reverse: false,
    });
    // Normalize possible response shapes
    const candidates: any[] = Array.isArray(res)
      ? res
      : Array.isArray((res as any)?.names)
        ? (res as any).names
        : Array.isArray((res as any)?.data)
          ? (res as any).data
          : Array.isArray((res as any)?.result)
            ? (res as any).result
            : [];
    if (!candidates.length) return undefined;
    const first = candidates[0];
    if (typeof first === 'string') return first;
    return (
      first?.name || first?.qortalName || first?.value || first?.nameData?.name
    );
  } catch {
    return undefined;
  }
}
