# Lottery Code Hash — How We Compute It

**Definition:** `codehash = Base58( SHA-256( raw_code_bytes ) )`

Where `raw_code_bytes` are from `src/lib/lottery/code.ts`’s `LOTTERY_CODE_BYTES_BASE64`.

## Run

```bash
node scripts/compute_codehash.mjs
# Expected:
# Base58(SHA-256(code)) = 8xyGZxdGLo7EhHv1aLSVGbXBuCg4F7Xst6iW27yNK2SQ
```

Notes:
- Only the **code** bytes are hashed (not the data segment).
- Uses the Bitcoin Base58 alphabet, no checksum.
