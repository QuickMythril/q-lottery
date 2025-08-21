# Project Instructions for AT‑based Apps (compact)

## Mission

Ship AT‑powered Q‑Apps with a **Create → Deploy → Interact** flow that’s safe, reproducible, and chain‑compatible. Favor canonical, history‑derived binaries. Never handle private keys; use Hub (`qortalRequest`) for signing, deploys, and payments.

## Architecture

- **Hub bridge only:** call global `qortalRequest`. Don’t touch `window.parent/top`.
- **Networking:** bind all fetches to Hub frame fetch to avoid iframe “Illegal invocation” errors.
- **AT code:** bundle the real **chain‑derived bytes** and pin their **Base58(SHA‑256(code))**. Avoid env overrides unless needed for R&D.
- **Create → Deploy:**
  - Build **data bytes** from user input (spec u64 big‑endian). Include any fixed constants and total data length.
  - POST `/at/create` with `{ciyamAtVersion, codeBytesBase64, dataBytesBase64, numCallStackPages:0, numUserStackPages:0, minActivationAmount:0}`.
  - Deploy via Hub with `{creationBytes, name, description, tags, amount, assetId:0, type:'<ATTYPE>'}`.
- **Discovery:** prefer `/at/byfunction/{codeHash}` over transactions search; paginate; hydrate status from `/at/{address}`.
- **Status:** surface a user‑friendly summary (e.g., Open/Paying/Closed/Failed) mapped from `isSleeping/isFinished/hadFatalError`.
- **Safety:** validate ranges; ensure exact‑amount semantics where required; never increase odds with multiple same‑sender payments.

## Data bytes (u64 big‑endian tips)

- Validate inputs before encoding; clamp ranges.
- Use helpers that write **unsigned 64‑bit** big‑endian; avoid JS number overflow (use BigInt).
- Keep a comment table of field indices and constants. Include a self‑length field if required by the spec.
- Write tests that assert: offsets, endianness, constant seeds, total length.

## Code hash discipline

- Compute `Base58(SHA‑256(codeBytes))` and **document it**. Provide a script to recompute.
- Add tests that fail if code bytes change (prevents accidental replacement).

## UI/UX

- Minimal, responsive layout. Clear labels; helper text with ranges. Hide low‑level blobs (creation bytes) behind a disclosure.
- For lotteries: show **minimum entry** with correct decimals, **window minutes**, and **Ends at** timestamp. Hide **Failed** by default; provide toggle with count.
- Provide a one‑click **Interact** action (e.g., “Enter” → exact payment) via Hub.

## Testing & Tooling

- Unit tests for: data bytes encoding, create API parsing (text/plain & JSON), adapter discovery, status mapping, and code hash.
- Scripts: compute code hash; decode a creation string; extract code from an AT; list byfunction.
- Smoke test: deploy a known‑good config; confirm it appears via `/at/byfunction/{hash}` and transitions to finished.

## Docs & provenance

- Keep short spec notes (fields, constants, behaviors). Store the canonical code hash and how it was derived.
- Maintain **CHANGELOG**, **ROADMAP**, **DEPLOY_LOG**, and a **handoff** doc.

## Common pitfalls

- Using `/transactions/search` for discovery (AT trades flood results).
- Assuming `/at/create` JSON only (often returns `text/plain`).
- Missing u64 big‑endian, constant seeds, or data length fields.
- Styling regressions while debugging; treat later unless it blocks flow.

## Definition of Done (for each AT app)

- Verified chain‑derived code bytes + documented hash.
- Create → Deploy works in Hub Dev; Interact path implemented.
- Discovery shows active/history with clear statuses.
- Tests green; docs updated; scripts reproducible.
