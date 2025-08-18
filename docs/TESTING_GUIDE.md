# Testing Guide

- `npm t` — unit tests (data bytes layout, API parsing, adapter, code hash).
- GA2 hash is asserted in tests; changing code bytes will fail tests.
- Use scripts to sanity check:
  - `decode_creation.mjs` to verify `sleepMinutes` & `minAtoms` embedded in creation bytes.
  - `extract_code_from_at.mjs` + `b58_sha256.mjs` to confirm code hash on-chain.
