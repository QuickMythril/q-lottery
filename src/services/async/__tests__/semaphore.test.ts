import { describe, it, expect } from 'vitest';
import { runWithConcurrency } from '../semaphore';

function delay(ms: number) {
  return new Promise((res) => setTimeout(res, ms));
}

describe('runWithConcurrency', () => {
  it('limits concurrent workers to cap', async () => {
    const items = Array.from({ length: 10 }, (_, i) => i);
    let concurrent = 0;
    let maxConcurrent = 0;
    let done = 0;
    await runWithConcurrency(items, 3, async () => {
      concurrent++;
      maxConcurrent = Math.max(maxConcurrent, concurrent);
      await delay(5);
      concurrent--;
      done++;
    });
    expect(done).toBe(items.length);
    expect(maxConcurrent).toBeLessThanOrEqual(3);
  });
});
