# Implementation Plan v1.2 (Session wrap 2025-08-18)

## Shipped this session

- **Chain discovery & enrichment**
  - Creator, winner, pot/payout, entry counts derived from Core endpoints.
  - Window-aware entry counting (unique senders with amount ≥ min within the open window).
  - Winner/payout derived from the **last `AT`** transaction’s `recipient` and `amount`.
  - Creator derived from the **`DEPLOY_AT`** transaction `creatorAddress`.
  - Pot derived from **address balance** (`GET_BALANCE`) for active; payout from last AT for ended.
- **Min-entry inference (fallbacks)**
  1. **Decode data segment** (u64 index 1 = `minimumAmountAtoms`) when available.
  2. Parse the deploy **tags/description** (first number found).
  3. Heuristic from **incoming payments**: most common in-window amount.
- **UI/UX**
  - New cards for **Active** and **History** render immediately, then enrich **sequentially** to avoid “stuck loading”.
  - **Newest-first** sorting (History by `endsAt`; Active by `endsAt || startedAt`).
  - Show **counts**: Active / Historical / Failed.
  - Show **“You’re in”** badge when current user qualifies (≥ min within window).
  - Resolve **Qortal names** for creator & winner via `GET_ACCOUNT_NAMES` (primary = index 0).
- **Payments / Enter**
  - `SEND_COIN` selected as the canonical way to enter (we will send the **exact min** from the UI).
  - Entries computed as “unique senders with amount **≥ min** within window”, per latest decision.

## Next up (v1.3)

- **Enter button**
  - Implement `Enter` in Active cards: one-click `SEND_COIN` with exact min; disable when `userEntered`.
  - Post-send: refresh a single card (recompute pot, entries, badge).
- **Name caching**
  - Simple in-memory + optional `localStorage` cache to reduce repeated `GET_ACCOUNT_NAMES`.
- **Pagination & perf**
  - History pagination (e.g., 50 per page) with “Load more”, to avoid long initial lists.
  - Optional lazy enrichment on scroll (IntersectionObserver).
- **Edge-cases**
  - Very old lotteries with unusual `dataBytes` encodings.
  - Nodes that only support a subset of `/transactions/search` params; retain multi-shape fallback.
- **QA**
  - Manual test script for 3 test lotteries; confirm pot & entries tick up post entry.
  - Add unit tests for name resolver & enrichment edge-cases (no AT payout, no DEPLOY_AT, etc.).

## Guardrails

- Never handle private keys; **all** actions use `qortalRequest`.
- Keep **fetch bindings stable** (avoid re-creating functions in hooks → no flicker/loops).
- Only use **global `qortalRequest`** bridge (no `window.parent/top`).
- Keep code-bytes SHA-256 comment intact for auditability.
