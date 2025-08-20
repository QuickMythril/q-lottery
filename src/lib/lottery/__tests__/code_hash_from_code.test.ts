// src/lib/lottery/__tests__/code_hash_from_code.test.ts
import { describe, it, expect } from 'vitest';
import { LOTTERY_CODE_BYTES_BASE64 } from '../code';
import { computeCodeHashBase58 } from './helpers';

describe('code hash from bundled code', () => {
  it('matches GA2 canonical', () => {
    const code = Buffer.from(LOTTERY_CODE_BYTES_BASE64, 'base64');
    const hash = computeCodeHashBase58(code);
    expect(hash).toBe('GA2GF79hfJeTy1TezS4sUZWS4vxJKs4qqwJ49h3NN8H9');
  });
});
