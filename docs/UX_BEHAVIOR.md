# UX Behavior (Lists)

## Rendering

- Build card list **first**, then enrich **sequentially** (one card at a time).
- Show placeholders `—` until data arrives.
- Sort **newest-first**:
  - History: by `endsAt` desc.
  - Active: by `(endsAt || startedAt)` desc.

## Labels

- Active card shows:
  - Creator (name if available), Min entry, Entries, Pot, Ends, Status (unknown → "Open"), and "You’re in" badge.
- History card shows:
  - Creator, Min entry, Entries, Winner, Payout, Ended, Status (Failed/Closed).

## Counts

- Top of lists display counts:
  - Active: `Active: N`
  - History: `Historical: N`, `Failed: M` (+ checkbox to toggle failed).

## Names

- Resolve via `GET_ACCOUNT_NAMES` once per address; cache for session.
- Prefer primary name (index 0). Fallback to the raw address.
