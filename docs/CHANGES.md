Q-Lottery – Change Log

Date: 2025-08-20

Summary of changes

- Switched UI enrichment to re-use the tested chain enricher `createLotteryEnricher`.
- Added configurable Qortal node base URL resolution with fallback to `http://localhost:12391`.
- Updated Active and History lists to prefix node requests with the configured base URL.

Motivation

- Some lotteries were not showing creator, min entry, entry count, pot/payout, or end time even though `/transactions/search` returned the data. The custom UI-side parsing was brittle across node versions.

Details

- `src/features/discover/createUiEnricher.ts` now delegates to `src/services/chain/enrichFromNode.ts` which relies on the shared, test-covered enrichment pipeline. This robustly derives:
  - Creator (via DEPLOY_AT or `/at/{addr}`)
  - Min entry (from data bytes, or DEPLOY_AT tags/description)
  - Entries (qualifying incoming payments filtered by time window)
  - Winner and payout (supports both AT-type payouts and PAYMENT sender=AT)
  - Pot (via `GET_BALANCE`)
- `getNodeBaseUrl()` was added to `src/services/http/fetcher.ts`. It reads `VITE_QORTAL_NODE_URL` or `window.QORTAL_NODE_URL`, defaulting to `http://localhost:12391`.
- `ActiveList` and `HistoryList` now call the node using the resolved base URL.

Verification

- Lint: passes (one known warning in `useIframeListener.tsx`).
- Tests: all existing tests pass.
- Build: production build completes successfully.

Notes

- You can adjust the node URL as needed without code changes.
- If you prefer strict TypeScript lint rules, we can re-enable them and patch code accordingly.
