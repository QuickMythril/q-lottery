# Discovery (byfunction only)

We now discover LOTTERY ATs **exclusively** via:

```
GET /at/byfunction/GA2GF79hfJeTy1TezS4sUZWS4vxJKs4qqwJ49h3NN8H9
```

- This endpoint returns ATs whose **code bytes** match Lottery v1.0.0 (see LOTTERY_CODE_HASH.md).
- No fallback to DEPLOY_AT scanning is used, to avoid noise from trade ATs.
- Adapter hydrates each AT via `/at/{address}` to infer min entry and status.
