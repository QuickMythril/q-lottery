// src/services/qortal/names.ts
/** Resolve primary Qortal name for an address via node API (/names/address/{addr}). */
export async function getPrimaryName(
  address: string
): Promise<string | undefined> {
  const addr = String(address || '').trim();
  if (!addr) return undefined;

  // Prefer node API (works outside Hub).
  try {
    const qs = new URLSearchParams({
      limit: '1',
      offset: '0',
      reverse: 'false',
    });
    const res = await fetch(`/names/address/${encodeURIComponent(addr)}?${qs.toString()}`);
    if (res.ok) {
      const json = await res.json();
      const candidates: any[] = Array.isArray(json)
        ? json
        : Array.isArray((json as any)?.names)
          ? (json as any).names
          : Array.isArray((json as any)?.data)
            ? (json as any).data
            : Array.isArray((json as any)?.result)
              ? (json as any).result
              : [];
      const first = candidates[0];
      if (typeof first === 'string') return first;
      const n =
        first?.name ||
        first?.qortalName ||
        first?.value ||
        first?.nameData?.name;
      if (typeof n === 'string' && n) return n;
      return undefined;
    }
  } catch {}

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
