# Testing Guide

- Runner: **Vitest** (coverage: v8).
- Commands:
  - `npm test` — run test suite.
  - `npm run test:coverage` — run with coverage.
  - `npm run test:watch` — watch mode.
  - `npm run typecheck` — TS type check.
  - `npm run lint` — ESLint.

Key coverage areas:
- Data bytes encoding/layout (`dataBytes.test.ts`, `dataBytes.java-compat.test.ts`).
- Create endpoint parsing (`createApi.test.ts`) and deploy wrapper (`deploy.test.ts`).
- Adapter contracts (`adapter.test.ts`, `qortalNodeAdapter.test.ts`) and code hash verification (`lottery_codebytes_from_history.test.ts`).
- Fetch binding/dedup (`fetcher.test.ts`), enrichment edge cases, and decoder tests.

Notes:
- Bundled GA2 code bytes are asserted in tests (Base58(SHA-256) match); env override for code bytes is not used.
- Use scripts like `decode_creation.mjs`, `extract_code_from_at.mjs`, and `b58_sha256.mjs` (in `scripts/`) to sanity-check on-chain artifacts if needed.
- To seed History visually, append `?fixtures=1` when running the app.
