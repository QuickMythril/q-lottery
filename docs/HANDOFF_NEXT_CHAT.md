# Handoff — Next Chat Instance

## Quick recap

- Canonical LOTTERY **GA2** code is bundled; env override removed.
- Creation uses spec‑accurate data bytes (big‑endian u64 layout) via `dataBytesBridge`.
- Discovery uses **/at/byfunction/GA2…** only.
- Active AT: `ANMewBe1Hbh5sTCysmxx43pWKzN3fb5K4B` is sleeping/open.
- UI lists restored on Deploy page; Failed toggle exists.

## Open threads

1. Implement **Enter** action; ensure exact QORT amount, single ticket guarantee.
2. Map node flags → **Open/Paying/Closed/Failed** and surface **Ends at**.
3. Decimal formatting for min entry; responsive polish.
4. Publish docs; decide if we include **alt‑hash historical** read‑only view.

## Useful commands

```bash
# Verify code hash (Base58(SHA‑256(code)))
node scripts/compute_codehash.mjs

# Decode a creation string (fields + header offsets)
node scripts/decode_creation.mjs "<creationBytes>"

# Strict decoder
node scripts/decode_creation_strict.mjs "<creationBytes>"

# Extract code from an AT address
node scripts/extract_code_from_at.mjs <ATAddress>

# List byfunction (GA2)
node scripts/scan_byfunction.mjs
```

## Definition of Done (MVP)

- Users can **Create → Deploy → Enter**, see Active/History with clear statuses and times.
- GA2 discovery reliable; tests green; docs published.
