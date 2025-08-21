# LOTTERY_CODE_HASH (canonical)

We now bundle the **historical GA2** lottery code bytes as canonical:

- SHA-256 (hex): `e12ef583fcba5e100015d028d2704cf61984fee315625f7a474570ad944b457c`
- Base58(SHA-256): `GA2GF79hfJeTy1TezS4sUZWS4vxJKs4qqwJ49h3NN8H9`

Notes:

- Some nodes also reference another hash (previously 8xy…) from a different compiled build with equivalent behavior. The app queries multiple hashes for discovery, but **new deployments use GA2** for alignment with historical lots.
- Scripts:
  - `node scripts/b58_sha256.mjs <base58>` → Base58(SHA-256(decoded))
  - `node scripts/extract_code_from_at.mjs http://localhost:12391 <ATAddress>` → dump hash + base64
  - `node scripts/decode_creation_strict.mjs "<creationBytes>"` → locate bundled code blob inside creation and parse first data words.
