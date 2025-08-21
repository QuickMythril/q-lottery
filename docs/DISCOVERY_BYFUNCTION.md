# Discovery via /at/byfunction/{codehash}

Primary path:

```
GET /at/byfunction/GA2GF79hfJeTy1TezS4sUZWS4vxJKs4qqwJ49h3NN8H9?limit=500&reverse=true
```

- Hash = Base58(SHA-256(codeBytes)) for Lottery v1.0.0 (see LOTTERY_CODE_HASH.md).
- We paginate with a large limit; if empty/unavailable, we **fallback** to the DEPLOY_AT scan.

Dev check:

```bash
node scripts/scan_byfunction.mjs
# Set QORTAL_NODE for remote nodes, e.g.:
# QORTAL_NODE=http://your-node:12391 node scripts/scan_byfunction.mjs
```
