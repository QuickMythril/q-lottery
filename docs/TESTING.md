# Testing Notes

- **Vitest** for unit tests; coverage uses v8.
- Key tests:
  - `dataBytes.java-compat.test.ts` — validates layout and constants.
  - `lottery_codebytes_from_history.test.ts` — decodes a historical `creationBytes` and asserts bundled `codeBytes` match chain.
  - `adapter.test.ts` / `qortalNodeAdapter.test.ts` — contract for discovery adapters.
  - `fetcher.test.ts` — ensures bound `fetch` in Hub environment.

Run:

```
npm test
npm run build
```

Tips:

- To seed the History list visually, append `?fixtures=1` to the app URL.
- If you set `VITE_LOTTERY_CODE_BYTES_BASE64`, tests still pass (env‑first loader).
