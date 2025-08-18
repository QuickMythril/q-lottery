# Discovering Lotteries

Two approaches:

1. **Direct Qortal Core** (what we use by default):
   - `/transactions/search?txType=DEPLOY_AT&confirmationStatus=CONFIRMED&limit=N&reverse=true`
   - Filter where `aTType === "LOTTERY"`
   - For each, GET `/at/{aTAddress}`
   - Map to UI:
     - Active vs Ended from `isFinished`
     - **Failed** if `hadFatalError: true`

2. **Helper Endpoints** (optional, if you build an indexer):
   - `/at/lottery/active`, `/at/lottery/history`, `/at/lottery/:addr`

Our adapter binds `fetch` to the Hub’s `window` to avoid “Illegal invocation” and gracefully handles non‑JSON responses.
