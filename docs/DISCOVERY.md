# Discovery (byfunction only)

We use the node endpoint:
```
GET /at/byfunction/{codeHash}?limit=...&offset=...
```
- Canonical code hash (GA2): Base58(SHA‑256(code)).
- We page forward until exhausted.
- We **do not** backfill via /transactions/search (trade ATs flood results).

If we later include alt‑hash historical ATs, add those hashes to a read‑only list and fetch in parallel.
