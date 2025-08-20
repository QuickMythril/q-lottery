// src/lib/lottery/api.ts
// Functions to talk to the node/helper endpoint for AT creation bytes
export type CreateATBody = {
  ciyamAtVersion: number;
  codeBytesBase64: string;
  dataBytesBase64: string;
  numCallStackPages: number;
  numUserStackPages: number;
  minActivationAmount: number; // atoms
};

const DEFAULT_CREATE_URL =
  (import.meta as any).env?.VITE_AT_CREATE_URL || '/at/create';

export async function createCreationBytes(body: CreateATBody): Promise<string> {
  const res = await fetch(DEFAULT_CREATE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/plain, application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(
      `AT create failed: ${res.status} ${res.statusText} ${text}`
    );
  }

  // Prefer text/plain as per API docs; fallback to JSON
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('text/plain')) {
    const plain = await res.text();
    if (!plain) throw new Error('Empty response from /at/create');
    return plain.trim();
  }

  // Try JSON with { creationBytes } or a raw string
  try {
    const json = await res.json();
    const creationBytes = (json && (json.creationBytes ?? json)) as string;
    if (creationBytes && typeof creationBytes === 'string')
      return creationBytes;
  } catch {}

  // Last resort: try text
  const fallback = await res.text().catch(() => '');
  if (fallback) return fallback.trim();

  throw new Error('Invalid response from /at/create: missing creationBytes');
}
