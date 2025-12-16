# Data Sources & Derivations

## Core endpoints we rely on

- `/transactions/search` — primary source for:
  - `DEPLOY_AT` → `creatorAddress`, metadata (name/description/tags).
  - `AT` payouts → winner (`recipient`) and payout amount (`amount`).
  - `PAYMENT` → incoming entries (filter to AT address).
- `/at/{address}` — read `dataBytes*` when available to decode min-entry (u64 index 1).
- `GET_BALANCE` (qortalRequest) — live pot for active ATs.
- `/names/address/{address}` — resolve human-readable names; use first entry as primary (fallback: `GET_ACCOUNT_NAMES` via Hub).

## Derivation rules

- **Creator**: First/only `DEPLOY_AT.creatorAddress` for the AT.
- **Winner**: `recipient` of the **last** `AT` payout (if any).
- **Payout**: `amount` of that last `AT` payout.
- **Pot (active)**: Current address balance (`GET_BALANCE`).
- **Entries**: Unique senders of `PAYMENT` txns to the AT **within the window**, where `amount ≥ min`.
- **Min entry (fallback order)**:
  1. Decode from `dataBytes` (u64 idx 1: `minimumAmountAtoms` / 1e8).
  2. First number in `tags` or `description` of `DEPLOY_AT`.
  3. Most common incoming PAYMENT amount during the window.

## Window filtering

- We use `startedAt` / `endsAt` from the adapter.
- Filter all PAYMENTs to `windowStart ≤ tx.timestamp ≤ windowEnd` (or `cutoffTimestampMs` when enriching closed lots).
- Note: nothing prevents users sending funds outside the window; these are **ignored** for entry counts.

## Endpoint compatibility

Some Core nodes accept different parameter shapes. We query and merge results from:

- `txType=PAYMENT & recipient=<AT>`
- `txType=PAYMENT & recipientAddress=<AT>`
- `txType=PAYMENT & address=<AT>`
  Results are de-duped by signature.
