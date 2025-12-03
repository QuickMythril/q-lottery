# Project Status — 2025-08-24

**Scope:** Q‑Lottery MVP with GA2 canonical lottery code; Hub-only Create→Deploy/Enter; byfunction discovery.

## Current state
- **Create→Deploy:** Works in Hub with bundled GA2 bytes; MUI-based Deploy UI; bridges handle text/plain or JSON `/at/create` responses.
- **Code bytes:** Bundled-only (GA2); tests assert Base58(SHA-256) hash.
- **Discovery:** Active/History lists via byfunction GA2 hash; MUI cards; basic enrichers with concurrency cap for Active. History hydration still unthrottled.
- **Type/tags:** Canonical `type=lottery` (lowercase); tags `lottery,<min>`.
- **Tooling:** Scripts for code hash/creation decode (`compute_codehash.mjs`, `b58_sha256.mjs`, `decode_creation.mjs`, `extract_code_from_at.mjs`), fixtures flag `?fixtures=1`.
- **Testing:** Vitest suite covers data bytes, create/deploy bridges, adapters, code hash.

## Gaps / in progress
- Validation bounds (10–43,200 min; 0.01–1000 QORT) not enforced in UI yet.
- History hydration unthrottled; pagination/throttling pending.
- Node URL override env exists but is not auto-wired into adapters.
- Post-deploy feedback is minimal (toast + cleared “ready”).
- Docs consolidation partially done; remaining plan/changelog/test doc cleanup underway.
