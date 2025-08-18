# Decoder & Deploy build fixes

- **scripts/decode_creation.mjs**: now scans header offsets (BE/LE) and validates the code segment by comparing its Base58(SHA-256) against known hashes. Then it parses big-endian u64 data. This avoids bogus `sleepMinutes`/`minQort` when header layouts differ.
- **DeployLottery.tsx**: refactored to avoid fragile imports; uses `buildDataBytes`, `getBoundFetch` and `deployAT` directly; sets `assetId: 0`, `type: 'LOTTERY'`, `amount: 0.2`. Creation bytes are marked stale on input change; bytes are hidden behind a `<details>` toggle.
