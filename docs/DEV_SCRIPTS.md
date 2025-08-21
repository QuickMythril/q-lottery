# Dev Scripts

```
node scripts/compute_codehash.mjs
node scripts/b58_sha256.mjs <base58-string>
node scripts/decode_creation.mjs "<creationBytes>"
node scripts/decode_creation_strict.mjs "<creationBytes>"
node scripts/extract_code_from_at.mjs <ATAddress>
node scripts/scan_byfunction.mjs
```

All scripts are ESM; ensure a recent Node (>=18) and correct CORS/base URL if querying a node.
