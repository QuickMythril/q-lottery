# Changelog (M1)

- Added real historical LOTTERY `codeBytes` (Base64) with SHA‑256.
- Reworked `dataBytes` to mirror Lottery.java (u64 indices; big‑endian; seeded fields).
- Added Base64 env‑first loader + helpers (`readLotteryCodeBytesBase64`, `hasRealCodeBytes`).
- Bound fetcher to Hub `window` to fix “Illegal invocation” errors.
- Discover view: Active/History lists wired against Core; History flags **failed** via AT details.
- Tests: coverage for bytes layout, code extraction from chain, adapters, and fetcher binding.
