# Supplying real Lottery AT code bytes

The app ships with the canonical historical LOTTERY v1.0.0 code bytes bundled in
`src/lib/lottery/code.ts`. No environment-variable override is used.

If you ever need to update the bundled bytes, edit `src/lib/lottery/code.ts` and
update `LOTTERY_CODE_BYTES_BASE64` (and its SHA-256 comment).
