# Decision Record — Canonical data layout indices (2025‑08‑18)

Derived from `LotteryAT-v1.0.0.java`. u64 big-endian word indices:

- 0: sleepMinutes
- 1: minimumAmountAtoms
- 2: sleepUntilTimestamp
- 3: sleepUntilHeight
- 4..7: winningValue (4 words)
- 8..11: currentAddress (4)
- 12: currentAddressByteLength
- 13: lastTxnTimestamp
- 14: result
- 15: txnType
- 16: paymentTxnType
- 17: paymentAmount
- 18: numberOfEntries
- 19..22: currentDistance (4)
- 23..26: bestDistance (4)
- 27..30: bestAddress (4)
- 31: zero
- 32: dataSegmentByteLength

Notes:

- We **do not** surface a "current best" in UI while open, to keep winner unknowable before cutoff (design goal).
- Winner shown post-finish should be derived from payout tx; `bestAddress` is used only as a cross-check.
