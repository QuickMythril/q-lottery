# Supplying real Lottery AT code bytes

Preferred (no rebuild): set env var in `.env.local`:
VITE_LOTTERY_CODE_BYTES_BASE64=<your base64>

Fallback: edit `src/lib/lottery/code.ts` and replace the placeholder constant.

The app reads from env first, then the constant — see `src/lib/lottery/codeSource.ts`.
