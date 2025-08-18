# Q‑Lottery AT Spec (v1)

This document describes the CIYAM AT data layout and deploy conventions used by Q‑Lottery. It matches historical `LOTTERY` ATs on Qortal and the `Lottery.java` logic.

## Data Segment (u64 words, big‑endian)

Index | Field | Size | Notes
---|---|---|---
0 | `sleepMinutes` | u64 | Entry window length in minutes (10..43200)
1 | `minimumAmountAtoms` | u64 | Min entry in QORT atoms (8dp)
2 | `sleepUntilTimestamp` | u64 | (init 0)
3 | `sleepUntilHeight` | u64 | (init 0)
4..7 | `winningValue` | 4×u64 | (init 0)
8..11 | `currentAddress` | 4×u64 | 32‑byte buffer (init 0)
12 | `currentAddressByteLength` | u64 | `(12 * 8) = 96` bytes
13 | `lastTxnTimestamp` | u64 | (init 0)
14 | `result` | u64 | 0=pending, 1=paid, 2=fatal
15 | `txnType` | u64 | (init 0)
16 | `paymentTxnType` | u64 | **2** (PAYMENT)
17 | `paymentAmount` | u64 | (init 0)
18 | `numberOfEntries` | u64 | (init 0)
19..22 | `currentDistance` | 4×u64 | (init 0)
23..26 | `bestDistance` | 4×u64 | **all 0xFFFFFFFFFFFFFFFF**
27..30 | `bestAddress` | 4×u64 | 32‑byte buffer (init 0)
31 | `zero` | u64 | constant 0
32 | `dataSegmentByteLength` | u64 | total bytes of data segment

All integers are **big‑endian**. Historical code expects `paymentTxnType=2` and `bestDistance` seeded to all F’s.

## Code Bytes

The AT `codeBytes` used by historical LOTTERY deployments are bundled in `src/lib/lottery/code.ts` (Base64). SHA‑256 is provided in a comment for auditing. You may also set an env var:

- `VITE_LOTTERY_CODE_BYTES_BASE64` (preferred for production override)

## Create → Deploy

1. Build data bytes using `buildLotteryDataBytes({ sleepMinutes, minimumQort })`.
2. Call `/at/create` with:
   - `ciyamAtVersion: 2`
   - `codeBytesBase64` (from above)
   - `dataBytesBase64`
   - `numCallStackPages: 0`
   - `numUserStackPages: 0`
   - `minActivationAmount: 0`
3. Use Hub bridge (`qortalRequest`) to `DEPLOY_AT` with sensible defaults:
   - `type: "LOTTERY"`, `assetId: 0`, `amount: 0.20 QORT`
   - `name` and `tags` are freeform; common convention is `tags: "lottery,<min>"`

## Runtime Signals

`/at/{address}` returns flags that drive status:

- `isFinished: true` → AT ended (either paid or fatal).
- `hadFatalError: true` → AT failed; treat as **failed** in UI, not a normal end.
- `isSleeping: true` during window sleep, if used by the code.

## Entries

Entrants send **exactly** `minimumQort` QORT to the AT address during the window. Over‑paying or multiple payments **do not** increase odds. The AT will select a winner based on distance‑to‑hash after cutoff and pay the pot.
