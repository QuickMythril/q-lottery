# Q-Lottery — Env Cleanup & Code Hash

- Removed the VITE_LOTTERY_CODE_BYTES_BASE64 env override and all UI surfacing.
- Now we **always** use the audited history-derived bytes from `src/lib/lottery/code.ts`.
- Canonical **code hash** for the bundled LOTTERY v1.0.0 bytes is:

```
8xyGZxdGLo7EhHv1aLSVGbXBuCg4F7Xst6iW27yNK2SQ
```

Use `GET /at/byfunction/8xyGZxdGLo7EhHv1aLSVGbXBuCg4F7Xst6iW27yNK2SQ` for discovery on nodes that support it; otherwise fall back to the existing `/transactions/search` path.

Test added: `code_hash_from_code.test.ts` asserts the above hash from `code.ts`.
