# Lottery AT v1.0.0 — Notes (impl-focused)

## Data segment (u64 big‑endian indices)

- 0: `sleepMinutes`
- 1: `minimumAmountAtoms` (QORT × 1e8)
- 12: `currentAddressByteLength = 96`
- 16: `paymentTxnType` (historical deployments leave this as 0; do not pre-seed)
- 23..26: `bestDistance` seed = 0xFFFF_FFFF_FFFF_FFFF across 4 u64
- 32: `dataSegmentByteLength` (total)

## Behavior (observed)

- Accepts entries of **exact min QORT** during the window.
- Ignores multiples from same address (no increased odds).
- After sleep: scans entries, picks winner by best distance, pays out; refunds invalids.
- Marks: `hadFatalError` on runtime fault; `isFinished` after completion; sleeps while open.

## Status mapping (UI target)

- **Open:** sleeping and not finished.
- **Paying:** awake, not finished, no fatal.
- **Closed:** finished, no fatal.
- **Failed:** fatal.
