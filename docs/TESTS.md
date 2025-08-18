# Tests (Vitest)

- Data bytes encoding: `src/lib/lottery/__tests__/dataBytes.test.ts`
- Create endpoint handling: `src/lib/lottery/__tests__/createApi.test.ts`
- Deploy wrapper (global qortalRequest): `src/lib/lottery/__tests__/deploy.test.ts`

Add to package.json scripts if missing:
{
  "scripts": {
    "test": "vitest",
    "test:ui": "vitest --ui"
  }
}
