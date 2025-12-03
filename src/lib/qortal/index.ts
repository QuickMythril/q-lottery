// src/lib/qortal/index.ts
// Use the global qortalRequest symbol injected by Qortal Hub (no window.* access).
export type QortalRequestFn = (payload: any) => Promise<any>;

export function qortal(): QortalRequestFn {
  // @ts-ignore - global injected at runtime
  const fn = qortalRequest as any;
  if (typeof fn !== 'function')
    throw new Error(
      'qortalRequest not available. Open inside Qortal Hub Dev Mode.'
    );
  return fn;
}

export function hasQortalRequest(): boolean {
  try {
    // @ts-ignore
    return typeof qortalRequest === 'function';
  } catch {
    return false;
  }
}

export async function waitForQortal(
  timeoutMs = 15000,
  intervalMs = 100
): Promise<QortalRequestFn> {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tick = () => {
      try {
        // @ts-ignore
        if (typeof qortalRequest === 'function') return resolve(qortal());
      } catch {}
      if (Date.now() - start >= timeoutMs)
        return reject(new Error('qortalRequest not available (timeout).'));
      setTimeout(tick, intervalMs);
    };
    tick();
  });
}

export async function getUserAccount() {
  return qortal()({ action: 'GET_USER_ACCOUNT' });
}
export async function getNodeInfo() {
  return qortal()({ action: 'GET_NODE_INFO' });
}

export type DeployAtRequest = {
  name: string;
  description: string;
  tags: string;
  creationBytes: string;
  amount: number;
  assetId: number;
  type: string;
};

export async function deployAT(params: DeployAtRequest) {
  return qortal()({ action: 'DEPLOY_AT', ...params });
}
