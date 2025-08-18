# Create & Deploy Flow

1. **Parameters** — user enters:
   - `sleepMinutes` (10..43200)
   - `minimumQort` (0.01..1000)
2. **Build data** — `buildLotteryDataBytes()` → Base64.
3. **Create** — POST `/at/create` (accepts `text/plain` or `{creationBytes}` JSON).
4. **Deploy** — `qortalRequest({ action: "DEPLOY_AT", ... })` with:
   - `creationBytes` from step 3
   - `amount` funding (default 0.20 QORT)
   - `type: "LOTTERY"`, `assetId: 0`
5. **Post‑deploy** — show returned `aTAddress` and capture to clipboard.

The Hub injects `qortalRequest`; no `window.parent`/`window.top` assumptions.
