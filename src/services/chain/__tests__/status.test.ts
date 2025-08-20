// src/services/chain/__tests__/status.test.ts
import { describe, it, expect } from 'vitest';
import { mapLotteryStatus } from '../status';

describe('mapLotteryStatus', () => {
  it('maps states as expected', () => {
    expect(
      mapLotteryStatus({
        isSleeping: true,
        isFinished: false,
        hadFatalError: false,
      })
    ).toBe('Open');
    expect(
      mapLotteryStatus({
        isSleeping: false,
        isFinished: false,
        hadFatalError: false,
      })
    ).toBe('Paying');
    expect(
      mapLotteryStatus({
        isSleeping: false,
        isFinished: true,
        hadFatalError: false,
      })
    ).toBe('Closed');
    expect(
      mapLotteryStatus({
        isSleeping: false,
        isFinished: false,
        hadFatalError: true,
      })
    ).toBe('Failed');
  });
});
