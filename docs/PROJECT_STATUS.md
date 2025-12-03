# Project Status — 2025-08-24

**Scope:** Q‑Lottery MVP with GA2 canonical lottery code; Hub-only Create→Deploy/Enter; byfunction discovery.

## Current state
- **Create→Deploy:** Works in Hub with bundled GA2 bytes; MUI-based Deploy UI; bridges handle text/plain or JSON `/at/create` responses.
- **Code bytes:** Bundled-only (GA2); tests assert Base58(SHA-256) hash.
- **Discovery:** Active/History lists via byfunction GA2 hash; MUI cards; history now paginated with bounded enrichment.
- **Type/tags:** Canonical `type=lottery` (lowercase); tags `lottery,<min>`.
- **Tooling:** Scripts for code hash/creation decode (`compute_codehash.mjs`, `b58_sha256.mjs`, `decode_creation.mjs`, `extract_code_from_at.mjs`), fixtures flag `?fixtures=1`.
- **Testing:** Vitest suite covers data bytes, create/deploy bridges, adapters, code hash.

## Gaps / in progress
- Validation bounds (10–43,200 min; 0.01–1000 QORT) now enforced in the UI.
- History hydration paginated with bounded concurrency; further batching optional.
- Node URL follows Hub configuration; no env override is wired (mock `qortalRequest` for local e2e).
- Post-deploy feedback is minimal (toast + cleared “ready”).
- Docs consolidation partially done; remaining plan/changelog/test doc cleanup underway.
