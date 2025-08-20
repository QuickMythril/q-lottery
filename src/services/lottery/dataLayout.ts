// Canonical Lottery AT data layout (u64 big-endian indices)
// Derived from LotteryAT-v1.0.0.java
export const U64 = {
  sleepMinutes: 0,
  minimumAmount: 1,
  sleepUntilTimestamp: 2,
  sleepUntilHeight: 3,
  winningValue0: 4, // ..7
  currentAddress0: 8, // ..11
  currentAddressByteLength: 12,
  lastTxnTimestamp: 13,
  result: 14,
  txnType: 15,
  paymentTxnType: 16,
  paymentAmount: 17,
  numberOfEntries: 18,
  currentDistance0: 19, // ..22
  bestDistance0: 23, // ..26
  bestAddress0: 27, // ..30
  zero: 31,
  dataSegmentByteLength: 32,
} as const;

export const WORDS = {
  addressWords: 4,
  hashWords: 4,
} as const;
