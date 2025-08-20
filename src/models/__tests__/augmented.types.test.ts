import { describe, it, expectTypeOf } from 'vitest';
import type { LotteryDetails } from '../lottery';
import type { LotteryDerived, LotteryDetailsV11 } from '../augmented';

describe('types: LotteryDerived & LotteryDetailsV11', () => {
  it('LotteryDerived shape is as expected', () => {
    expectTypeOf<LotteryDerived>()
      .toHaveProperty('creatorAddress')
      .toEqualTypeOf<string | undefined>();
    expectTypeOf<LotteryDerived>()
      .toHaveProperty('entries')
      .toEqualTypeOf<number | undefined>();
    expectTypeOf<LotteryDerived>()
      .toHaveProperty('winnerAddress')
      .toEqualTypeOf<string | undefined>();
    expectTypeOf<LotteryDerived>()
      .toHaveProperty('potQort')
      .toEqualTypeOf<number | undefined>();
    expectTypeOf<LotteryDerived>()
      .toHaveProperty('payoutQort')
      .toEqualTypeOf<number | undefined>();
    expectTypeOf<LotteryDerived>()
      .toHaveProperty('userEntered')
      .toEqualTypeOf<boolean | undefined>();
  });
  it('LotteryDetailsV11 extends LotteryDetails', () => {
    expectTypeOf<LotteryDetailsV11>().toMatchTypeOf<LotteryDetails>();
  });
});
