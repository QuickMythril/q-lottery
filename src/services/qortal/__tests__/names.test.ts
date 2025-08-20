import { describe, it, expect, beforeEach } from 'vitest';
import { getPrimaryName } from '../names';

describe('getPrimaryName', () => {
  beforeEach(() => {
    (globalThis as any).qortalRequest = undefined;
  });
  it('returns first name when available', async () => {
    (globalThis as any).qortalRequest = async (_req: any) => [
      { name: 'alice' },
      { name: 'alice2' },
    ];
    const n = await getPrimaryName('QAAA');
    expect(n).toBe('alice');
  });
  it('returns undefined when no names', async () => {
    (globalThis as any).qortalRequest = async (_req: any) => [];
    const n = await getPrimaryName('QAAA');
    expect(n).toBeUndefined();
  });
});
