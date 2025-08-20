// src/lib/lottery/apiBridge.ts
// A compatibility bridge to call the /at/create client without relying on a specific export name.
// It tries common exports from './api' and falls back to a direct fetch that mirrors Core behavior.

export type CreateAtRequest = {
  ciyamAtVersion: number;
  codeBytesBase64: string;
  dataBytesBase64: string;
  numCallStackPages: number;
  numUserStackPages: number;
  minActivationAmount: number;
};

export async function createAtCompat(
  req: CreateAtRequest
): Promise<{ creationBytes: string }> {
  // 1) Try to use the app's client module if present
  try {
    const mod: any = await import('./api');
    const candidates = ['createAt', 'createAT', 'default'];
    for (const key of candidates) {
      const v = mod?.[key];
      if (typeof v === 'function') {
        const out = await v(req);
        if (out && typeof out.creationBytes === 'string') return out;
      } else if (v && typeof v === 'object') {
        // default export could be an object with a method
        const maybe = v.createAt || v.createAT;
        if (typeof maybe === 'function') {
          const out = await maybe(req);
          if (out && typeof out.creationBytes === 'string') return out;
        }
      }
    }
  } catch (_e) {
    // ignore and fall back to raw fetch
  }

  // 2) Fallback: raw fetch to Core-compatible endpoint
  const url =
    (typeof import.meta !== 'undefined' &&
      (import.meta as any).env?.VITE_AT_CREATE_URL) ||
    '/at/create';
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(req),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`createAt HTTP ${res.status}: ${txt || res.statusText}`);
  }
  // Core can return text/plain or JSON
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    const j = await res.json();
    const creationBytes = j?.creationBytes || j?.data || j;
    if (typeof creationBytes !== 'string')
      throw new Error('Invalid /at/create JSON response');
    return { creationBytes };
  } else {
    const text = await res.text();
    const creationBytes = (text || '').trim();
    if (!creationBytes) throw new Error('Empty /at/create response body');
    return { creationBytes };
  }
}

export default createAtCompat;
