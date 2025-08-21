# Project Status — 2025-08-18

**Scope:** Q‑Lottery MVP driven by GA2 canonical LOTTERY code; Hub-only Create→Deploy; byfunction discovery.

## Current state

- **Create→Deploy:** ✅ Works in Hub Dev with canonical GA2 bytes. Bridges ensure compatibility:
  - `dataBytesBridge.ts` (spec-accurate u64 big‑endian builder).
  - `apiBridge.ts` (POST /at/create, tolerant to text/plain or JSON).
  - `metaBridge.ts` (type=LOTTERY, assetId=0, default funding=0.20).
- **Code bytes:** Using **historical GA2** canon from chain; tests verify **Base58(SHA‑256(code))** matches.
- **Discovery:** **byfunction‑only** using GA2 hash. UI exposes Active & History; “Show Failed (#)” toggle.
- **Status mapping:** internal utility in `services/chain/status.ts`; UI still says “unknown” for “sleeping/open” window.
- **UI:** Minimal Tailwind layout; lists restored to Deploy page. (MUI look parked for now.)
- **Scripts:** `compute_codehash.mjs`, `b58_sha256.mjs`, `decode_creation.mjs` (+strict), `extract_code_from_at.mjs`, `scan_byfunction.mjs`.
- **Tests:** All green; GA2 single‑hash path enforced.

## Latest on‑chain test

- **AT:** `ANMewBe1Hbh5sTCysmxx43pWKzN3fb5K4B` — `isSleeping: true`, `isFinished: false`, `hadFatalError: false`, `codeHash: GA2…`.
- Two older **failed** test ATs (non‑GA2) present in history; kept as “failed” fixtures only.

## What’s left for MVP polish

- Entry UX: **Enter button** (Hub payment) for each active AT; enforces “send exactly X QORT”.
- Discover UI:
  - Show **min entry** with correct decimals.
  - Show **duration** (window mins) and **ends at** (human time) derived from AT sleep logic + block time.
  - Status labels: **Open**, **Paying**, **Closed**, **Failed** (map node flags to these). Default hide **Failed**.
- Deploy UX:
  - Auto‑rebuild creation bytes on param change.
  - Hide creation bytes behind disclosure by default.
  - Keep defaults: name/tags autofill; enforce type=LOTTERY, assetId=0, funding=0.20.
- Docs/QDN: publish spec + discovery + testing tooling.
