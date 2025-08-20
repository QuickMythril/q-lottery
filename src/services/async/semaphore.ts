// Tiny concurrency helper without external deps
export async function runWithConcurrency<T>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<void>
): Promise<void> {
  if (limit <= 1) {
    for (let i = 0; i < items.length; i++) await worker(items[i], i);
    return;
  }
  let i = 0;
  const next = async () => {
    const idx = i++;
    if (idx >= items.length) return;
    try {
      await worker(items[idx], idx);
    } finally {
      await next();
    }
  };
  const starters = Math.min(limit, items.length);
  await Promise.all(new Array(starters).fill(0).map(() => next()));
}

