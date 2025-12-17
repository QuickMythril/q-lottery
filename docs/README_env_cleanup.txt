# Q-Lottery — Env Cleanup & Code Hash

- Removed the VITE_LOTTERY_CODE_BYTES_BASE64 env override and all UI surfacing.
- Removed the VITE_AT_CREATE_URL override; the app always posts to `/at/create`.
- Now we **always** use the audited history-derived bytes from `src/lib/lottery/code.ts`.
- Canonical **code hash** for the bundled LOTTERY v1.0.0 bytes is:

```
GA2GF79hfJeTy1TezS4sUZWS4vxJKs4qqwJ49h3NN8H9
```

Use `GET /at/byfunction/GA2GF79hfJeTy1TezS4sUZWS4vxJKs4qqwJ49h3NN8H9` for discovery on nodes that support it; otherwise fall back to the existing `/transactions/search` path.

Test added: `code_hash_from_code.test.ts` asserts the above hash from `code.ts`.
